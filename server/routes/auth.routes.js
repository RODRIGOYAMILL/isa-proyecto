import express from 'express';
import {
  createVerificationCode,
  createResendVerificationEmailRow,
  logAttempt,
  sendVerificationEmailViaResend,
  updateResendEmailStatus,
  verifyCode,
} from '../services/resendVerification.service.js';
import { sendPinForNit, validatePinForNit } from '../services/nitEmailVerification.service.js';

export const authRoutes = express.Router();

function getRequestMeta(req) {
  const ip = req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.ip;
  const userAgent = req.headers['user-agent']?.toString();
  return { ip, userAgent };
}

authRoutes.post('/send-verification', async (req, res) => {
  const { email, userId, ttlMinutes } = req.body || {};
  const { ip, userAgent } = getRequestMeta(req);

  if (!email) {
    await logAttempt({ action: 'send', email: null, userId, success: false, ip, userAgent, errorMessage: 'Missing email' });
    return res.status(400).json({ error: 'email is required' });
  }

  let verificationCodeId;
  let resendEmailId;
  try {
    const { code, verificationCodeId: vcId } = await createVerificationCode({ email, userId, ttlMinutes });
    verificationCodeId = vcId;

    const subject = 'Verificación de correo';
    const { resendEmailId: reId } = await createResendVerificationEmailRow({ email, userId, verificationCodeId, subject });
    resendEmailId = reId;

    const { resendMessageId } = await sendVerificationEmailViaResend({ email, code, subject });
    await updateResendEmailStatus({ resendEmailId, status: 'sent', resendMessageId });

    await logAttempt({
      action: 'send',
      email,
      userId,
      verificationCodeId,
      resendEmailId,
      success: true,
      ip,
      userAgent,
      payload: { resendMessageId },
    });

    return res.json({ ok: true });
  } catch (err) {
    const msg = err?.message || 'Unknown error';
    try {
      if (resendEmailId) await updateResendEmailStatus({ resendEmailId, status: 'error' });
    } catch {}
    await logAttempt({
      action: 'send',
      email,
      userId,
      verificationCodeId,
      resendEmailId,
      success: false,
      ip,
      userAgent,
      errorMessage: msg,
    });
    return res.status(500).json({ error: msg });
  }
});

// --- Frontend-compatible endpoints (replace Supabase functions) ---
// POST /api/auth/send-pin { nit }
authRoutes.post('/send-pin', async (req, res) => {
  const { nit } = req.body || {};
  const { ip, userAgent } = getRequestMeta(req);

  if (!nit) {
    return res.status(400).json({ error: 'NIT_REQUIRED' });
  }

  const result = await sendPinForNit({ nit: String(nit).trim(), ip, userAgent });
  if (!result.ok) {
    // Keep the same shape the current UI expects
    if (result.error === 'PIN_ALREADY_SENT') {
      return res.json({ error: 'PIN_ALREADY_SENT', secondsRemaining: result.secondsRemaining || 0 });
    }
    return res.json({ error: result.error || 'SEND_FAILED' });
  }

  return res.json({ success: true, email: result.email });
});

// POST /api/auth/validate-pin { nit, pin }
authRoutes.post('/validate-pin', async (req, res) => {
  const { nit, pin } = req.body || {};
  const { ip, userAgent } = getRequestMeta(req);

  if (!nit || !pin) {
    return res.status(400).json({ success: false, error: 'NIT_AND_PIN_REQUIRED' });
  }

  const result = await validatePinForNit({ nit: String(nit).trim(), pin: String(pin).trim(), ip, userAgent });
  return res.json({ success: !!result.success });
});

authRoutes.post('/verify-email', async (req, res) => {
  const { email, code, userId } = req.body || {};
  const { ip, userAgent } = getRequestMeta(req);

  if (!email || !code) {
    await logAttempt({ action: 'verify', email, userId, success: false, ip, userAgent, errorMessage: 'Missing email or code' });
    return res.status(400).json({ error: 'email and code are required' });
  }

  try {
    const result = await verifyCode({ email, code });
    await logAttempt({
      action: 'verify',
      email,
      userId,
      verificationCodeId: result.verificationCodeId,
      success: result.ok,
      ip,
      userAgent,
      payload: { reason: result.reason ?? null },
    });
    if (!result.ok) return res.status(400).json({ ok: false, reason: result.reason });
    return res.json({ ok: true });
  } catch (err) {
    const msg = err?.message || 'Unknown error';
    await logAttempt({ action: 'verify', email, userId, success: false, ip, userAgent, errorMessage: msg });
    return res.status(500).json({ error: msg });
  }
});
