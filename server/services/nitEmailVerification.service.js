import crypto from 'crypto';
import { getPool, sql } from '../db/sqlserver.js';
import { sendVerificationEmailViaResend } from './resendVerification.service.js';

function generate6DigitPin() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

async function logNitAttempt({
  action,
  nit,
  email,
  verificationId,
  resendMessageId,
  success,
  errorMessage,
  ip,
  userAgent,
  payload,
}) {
  const pool = await getPool();
  await pool
    .request()
    .input('verification_id', sql.UniqueIdentifier, verificationId ?? null)
    .input('action', sql.VarChar(30), action)
    .input('nit', sql.VarChar(20), nit ?? null)
    .input('email', sql.VarChar(255), email ?? null)
    .input('success', sql.Bit, success ? 1 : 0)
    .input('error_message', sql.NVarChar(1000), errorMessage ?? null)
    .input('resend_message_id', sql.VarChar(255), resendMessageId ?? null)
    .input('ip', sql.VarChar(80), ip ?? null)
    .input('user_agent', sql.VarChar(300), userAgent ?? null)
    .input('payload', sql.NVarChar(sql.MAX), payload ? JSON.stringify(payload) : null)
    .query(`
      INSERT INTO dbo.nit_email_verification_attempts
      (verification_id, action, nit, email, success, error_message, resend_message_id, ip, user_agent, payload)
      VALUES
      (@verification_id, @action, @nit, @email, @success, @error_message, @resend_message_id, @ip, @user_agent, @payload)
    `);
}

export async function findEmailForNit(nit) {
  const pool = await getPool();
  const r = await pool
    .request()
    .input('nit', sql.VarChar(20), nit)
    .query(`
      SELECT TOP 1 email
      FROM dbo.proveedores_fbl1n
      WHERE nit = @nit AND email IS NOT NULL AND LTRIM(RTRIM(email)) <> ''
      ORDER BY created_at DESC
    `);

  return r.recordset?.[0]?.email ?? null;
}

function extractResendErrorMessage(err) {
  // Intenta sacar el mensaje más útil posible (depende de la librería que uses dentro de resendVerification.service.js)
  const base =
    err?.message ||
    err?.error?.message ||
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.response?.statusText ||
    'RESEND_ERROR';

  // Si hay status code, lo agregamos
  const status = err?.status || err?.response?.status;
  if (status) return `${base} (status=${status})`;
  return String(base);
}

export async function sendPinForNit({ nit, ttlMinutes = 10, ip, userAgent }) {
  const pool = await getPool();

  const email = await findEmailForNit(nit);
  if (!email) {
    await logNitAttempt({
      action: 'send',
      nit,
      email: null,
      success: false,
      errorMessage: 'NO_EMAIL_FOR_NIT',
      ip,
      userAgent,
    });
    return { ok: false, error: 'NO_EMAIL_FOR_NIT' };
  }

  // Si hay un PIN vigente, bloquea reenvío.
  const active = await pool
    .request()
    .input('nit', sql.VarChar(20), nit)
    .input('email', sql.VarChar(255), email)
    .query(`
      SELECT TOP 1 id, expires_at
      FROM dbo.nit_email_verifications
      WHERE nit = @nit
        AND email = @email
        AND verified_at IS NULL
        AND status IN ('pending','sent')
        AND expires_at > SYSDATETIME()
      ORDER BY created_at DESC
    `);

  if (active.recordset?.length) {
    const row = active.recordset[0];
    const secondsRemaining = Math.max(
      0,
      Math.floor((new Date(row.expires_at).getTime() - Date.now()) / 1000)
    );

    await logNitAttempt({
      action: 'send',
      nit,
      email,
      verificationId: row.id,
      success: false,
      errorMessage: 'PIN_ALREADY_SENT',
      ip,
      userAgent,
      payload: { secondsRemaining },
    });

    return { ok: false, error: 'PIN_ALREADY_SENT', secondsRemaining, email };
  }

  const pin = generate6DigitPin();
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

  // Inserta verificación
  const inserted = await pool
    .request()
    .input('nit', sql.VarChar(20), nit)
    .input('email', sql.VarChar(255), email)
    .input('pin', sql.Char(6), pin)
    .input('expires_at', sql.DateTime2(3), expiresAt)
    .input('status', sql.VarChar(20), 'pending')
    .query(`
      INSERT INTO dbo.nit_email_verifications (nit, email, pin, status, expires_at)
      OUTPUT INSERTED.id
      VALUES (@nit, @email, @pin, @status, @expires_at)
    `);

  const verificationId = inserted.recordset[0].id;

  try {
    const subject = 'Código de verificación';
    const html = `<p>Tu PIN de verificación es: <b>${pin}</b></p><p>Este código expira en ${ttlMinutes} minutos.</p>`;

    const { resendMessageId } = await sendVerificationEmailViaResend({
      email,
      code: pin,
      subject,
      html,
    });

    await pool
      .request()
      .input('id', sql.UniqueIdentifier, verificationId)
      .input('resend_message_id', sql.VarChar(255), resendMessageId ?? null)
      .query(`
        UPDATE dbo.nit_email_verifications
        SET resend_message_id = @resend_message_id,
            status = 'sent'
        WHERE id = @id
      `);

    await logNitAttempt({
      action: 'send',
      nit,
      email,
      verificationId,
      resendMessageId,
      success: true,
      ip,
      userAgent,
    });

    return { ok: true, email };
  } catch (err) {
    // ✅ Log completo para ver el motivo real
    console.error('RESEND_SEND_ERROR:', err);

    const msg = extractResendErrorMessage(err);

    // Marca como failed
    await pool
      .request()
      .input('id', sql.UniqueIdentifier, verificationId)
      .query(`UPDATE dbo.nit_email_verifications SET status = 'failed' WHERE id = @id`);

    // Guarda el motivo real en la tabla de intentos
    await logNitAttempt({
      action: 'send',
      nit,
      email,
      verificationId,
      success: false,
      errorMessage: msg,
      ip,
      userAgent,
      payload: {
        // info extra útil para debug
        resendStatus: err?.status || err?.response?.status || null,
      },
    });

    // Devuelve SEND_FAILED + detail (no rompe tu frontend actual)
    return { ok: false, error: 'SEND_FAILED', detail: msg };
  }
}

export async function validatePinForNit({ nit, pin, ip, userAgent }) {
  const pool = await getPool();

  const r = await pool
    .request()
    .input('nit', sql.VarChar(20), nit)
    .input('pin', sql.Char(6), String(pin).padStart(6, '0'))
    .query(`
      SELECT TOP 1 id, email, expires_at, verified_at
      FROM dbo.nit_email_verifications
      WHERE nit = @nit
        AND pin = @pin
      ORDER BY created_at DESC
    `);

  if (!r.recordset?.length) {
    await logNitAttempt({
      action: 'verify',
      nit,
      email: null,
      success: false,
      errorMessage: 'INVALID_PIN',
      ip,
      userAgent,
    });
    return { success: false };
  }

  const row = r.recordset[0];

  if (row.verified_at) {
    await logNitAttempt({
      action: 'verify',
      nit,
      email: row.email,
      verificationId: row.id,
      success: false,
      errorMessage: 'ALREADY_VERIFIED',
      ip,
      userAgent,
    });
    return { success: false };
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    await pool
      .request()
      .input('id', sql.UniqueIdentifier, row.id)
      .query(`UPDATE dbo.nit_email_verifications SET status = 'expired' WHERE id = @id`);

    await logNitAttempt({
      action: 'verify',
      nit,
      email: row.email,
      verificationId: row.id,
      success: false,
      errorMessage: 'EXPIRED',
      ip,
      userAgent,
    });

    return { success: false };
  }

  await pool
    .request()
    .input('id', sql.UniqueIdentifier, row.id)
    .query(`UPDATE dbo.nit_email_verifications SET status = 'verified', verified_at = SYSDATETIME() WHERE id = @id`);

  await logNitAttempt({
    action: 'verify',
    nit,
    email: row.email,
    verificationId: row.id,
    success: true,
    ip,
    userAgent,
  });

  return { success: true };
}

export async function logResendWebhook({ payload, ip, userAgent }) {
  const pool = await getPool();
  const resendMessageId = payload?.data?.email_id || payload?.data?.id || payload?.id || null;
  const eventType = payload?.type || payload?.event || payload?.data?.type || null;

  // Intenta actualizar status si podemos vincular message id
  if (resendMessageId && eventType) {
    await pool
      .request()
      .input('resend_message_id', sql.VarChar(255), resendMessageId)
      .input('status', sql.VarChar(20), String(eventType).slice(0, 20))
      .query(`
        UPDATE dbo.nit_email_verifications
        SET status = @status
        WHERE resend_message_id = @resend_message_id
      `);
  }

  await logNitAttempt({
    action: 'webhook',
    nit: null,
    email: null,
    resendMessageId,
    success: true,
    ip,
    userAgent,
    payload,
  });
}
