import express from 'express';
import { logAttempt, updateResendEmailStatus } from '../services/resendVerification.service.js';
import { getPool, sql } from '../db/sqlserver.js';
import { logResendWebhook } from '../services/nitEmailVerification.service.js';

export const resendWebhookRoutes = express.Router();

// Resend webhooks can be configured in Resend dashboard.
// We store the raw payload + best-effort link to a resend_verification_emails row.
//
// IMPORTANT: For production you should verify webhook signatures.
// Resend signature verification is not implemented here because it depends on your account setup.

resendWebhookRoutes.post('/', async (req, res) => {
  const payload = req.body || {};
  const ip = req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.ip;
  const userAgent = req.headers['user-agent']?.toString();

  // Resend usually includes: { type, data: { email_id, ... } }
  const type = payload?.type || payload?.event || 'webhook';
  const resendMessageId = payload?.data?.email_id || payload?.data?.id || payload?.email_id || payload?.id || null;

  let resendEmailId = null;
  try {
    if (resendMessageId) {
      // Try to find our row by resend_message_id
      const pool = await getPool();
      const result = await pool
        .request()
        .input('resend_message_id', sql.NVarChar(128), resendMessageId)
        .query(`SELECT TOP 1 id FROM dbo.resend_verification_emails WHERE resend_message_id = @resend_message_id ORDER BY created_at DESC`);
      if (result.recordset.length) resendEmailId = result.recordset[0].id;

      // Update status best-effort
      const normalizedStatus = String(type).toLowerCase();
      if (resendEmailId) {
        await updateResendEmailStatus({ resendEmailId, status: normalizedStatus });
      }
    }

    await logAttempt({
      action: 'webhook',
      email: payload?.data?.to || null,
      userId: null,
      resendEmailId,
      success: true,
      ip,
      userAgent,
      payload,
    });

    // Also log the webhook for the NIT verification table (best-effort).
    try {
      await logResendWebhook({ payload, ip, userAgent });
    } catch {}

    return res.json({ ok: true });
  } catch (err) {
    const msg = err?.message || 'Unknown error';
    await logAttempt({ action: 'webhook', email: null, success: false, ip, userAgent, errorMessage: msg, payload });
    return res.status(500).json({ error: msg });
  }
});
