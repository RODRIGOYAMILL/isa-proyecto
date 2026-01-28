import crypto from 'crypto';
import { getPool, sql } from '../db/sqlserver.js';

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest();
}

function randomSalt() {
  return crypto.randomBytes(16);
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function generate6DigitCode() {
  // 000000-999999 (string)
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

export async function createVerificationCode({ email, userId, ttlMinutes = 15 }) {
  const pool = await getPool();
  const normalized = normalizeEmail(email);
  const code = generate6DigitCode();
  const salt = randomSalt();
  const hash = sha256(Buffer.concat([Buffer.from(code, 'utf8'), salt]));

  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

  const result = await pool
    .request()
    .input('email', sql.NVarChar(320), normalized)
    .input('user_id', sql.NVarChar(128), userId ?? null)
    .input('code_hash', sql.VarBinary(32), hash)
    .input('salt', sql.VarBinary(16), salt)
    .input('expires_at', sql.DateTime2, expiresAt)
    .query(`
      INSERT INTO dbo.email_verification_codes (email, user_id, code_hash, salt, expires_at)
      OUTPUT INSERTED.id
      VALUES (@email, @user_id, @code_hash, @salt, @expires_at)
    `);

  return { code, verificationCodeId: result.recordset[0].id, expiresAt };
}

export async function logAttempt({
  action,
  email,
  userId,
  verificationCodeId,
  resendEmailId,
  success,
  ip,
  userAgent,
  errorMessage,
  payload,
}) {
  const pool = await getPool();
  await pool
    .request()
    .input('action', sql.NVarChar(30), action)
    .input('email', sql.NVarChar(320), email ? normalizeEmail(email) : null)
    .input('user_id', sql.NVarChar(128), userId ?? null)
    .input('verification_code_id', sql.BigInt, verificationCodeId ?? null)
    .input('resend_email_id', sql.BigInt, resendEmailId ?? null)
    .input('success', sql.Bit, success ? 1 : 0)
    .input('ip', sql.NVarChar(45), ip ?? null)
    .input('user_agent', sql.NVarChar(300), userAgent ?? null)
    .input('error_message', sql.NVarChar(sql.MAX), errorMessage ?? null)
    .input('payload', sql.NVarChar(sql.MAX), payload ? JSON.stringify(payload) : null)
    .query(`
      INSERT INTO dbo.resend_verification_attempts
      (action, email, user_id, verification_code_id, resend_email_id, success, ip, user_agent, error_message, payload)
      VALUES
      (@action, @email, @user_id, @verification_code_id, @resend_email_id, @success, @ip, @user_agent, @error_message, @payload)
    `);
}

export async function createResendVerificationEmailRow({
  email,
  userId,
  verificationCodeId,
  subject,
}) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('email', sql.NVarChar(320), normalizeEmail(email))
    .input('user_id', sql.NVarChar(128), userId ?? null)
    .input('verification_code_id', sql.BigInt, verificationCodeId)
    .input('subject', sql.NVarChar(200), subject)
    .query(`
      INSERT INTO dbo.resend_verification_emails (email, user_id, verification_code_id, subject)
      OUTPUT INSERTED.id
      VALUES (@email, @user_id, @verification_code_id, @subject)
    `);

  return { resendEmailId: result.recordset[0].id };
}

export async function updateResendEmailStatus({ resendEmailId, status, resendMessageId }) {
  const pool = await getPool();
  await pool
    .request()
    .input('id', sql.BigInt, resendEmailId)
    .input('status', sql.NVarChar(50), status)
    .input('resend_message_id', sql.NVarChar(128), resendMessageId ?? null)
    .query(`
      UPDATE dbo.resend_verification_emails
      SET status = @status,
          resend_message_id = COALESCE(@resend_message_id, resend_message_id)
      WHERE id = @id
    `);
}

export async function sendVerificationEmailViaResend({
  email,
  code,
  subject,
  html,
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || process.env.RESEND_FROM;
  if (!apiKey) throw new Error('Missing RESEND_API_KEY');
  if (!from) throw new Error('Missing EMAIL_FROM (or RESEND_FROM)');

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [normalizeEmail(email)],
      subject,
      html: html ?? `<p>Tu código de verificación es: <b>${code}</b></p>`,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg = data?.message || `Resend API error (${response.status})`;
    throw new Error(msg);
  }
  // Resend returns { id: "..." }
  return { resendMessageId: data?.id ?? null };
}

export async function verifyCode({ email, code }) {
  const pool = await getPool();
  const normalized = normalizeEmail(email);

  // Get latest unconsumed code that hasn't expired
  const result = await pool
    .request()
    .input('email', sql.NVarChar(320), normalized)
    .query(`
      SELECT TOP 1 id, code_hash, salt, expires_at, consumed_at
      FROM dbo.email_verification_codes
      WHERE email = @email
      ORDER BY created_at DESC
    `);

  if (!result.recordset.length) {
    return { ok: false, reason: 'no_code' };
  }

  const row = result.recordset[0];
  const now = new Date();
  if (row.consumed_at) return { ok: false, reason: 'already_used', verificationCodeId: row.id };
  if (new Date(row.expires_at) < now) return { ok: false, reason: 'expired', verificationCodeId: row.id };

  const salt = Buffer.from(row.salt);
  const hash = sha256(Buffer.concat([Buffer.from(String(code), 'utf8'), salt]));
  const matches = Buffer.compare(Buffer.from(row.code_hash), hash) === 0;
  if (!matches) return { ok: false, reason: 'invalid', verificationCodeId: row.id };

  await pool
    .request()
    .input('id', sql.BigInt, row.id)
    .query(`UPDATE dbo.email_verification_codes SET consumed_at = SYSUTCDATETIME() WHERE id = @id`);

  return { ok: true, verificationCodeId: row.id };
}
