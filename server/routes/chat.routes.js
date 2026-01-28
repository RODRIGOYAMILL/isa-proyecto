import express from 'express';
import { getPool, sql } from '../db/sqlserver.js';

export const chatRoutes = express.Router();

chatRoutes.get('/', async (req, res) => {
  try {
    const nit = String(req.query.nit || '').trim();
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    if (!nit) return res.status(400).json({ error: 'nit_required' });

    const pool = await getPool();
    const r = await pool.request()
      .input('nit', sql.VarChar(20), nit)
      .input('limit', sql.Int, limit)
      .query(`
        SELECT TOP (@limit) id, nit, role, content, message_type, created_at
        FROM dbo.chat_history
        WHERE nit = @nit
        ORDER BY created_at ASC;
      `);

    res.json(r.recordset || []);
  } catch (e) {
    res.status(400).json({ error: e?.message || 'error' });
  }
});

chatRoutes.post('/', async (req, res) => {
  try {
    const { nit, role, content, message_type } = req.body || {};
    const nitStr = String(nit || '').trim();
    const roleStr = String(role || '').trim();
    const msgType = String(message_type || 'text').trim();
    const text = String(content || '').trim();

    if (!nitStr) return res.status(400).json({ error: 'nit_required' });
    if (!text) return res.status(400).json({ error: 'content_required' });
    if (roleStr !== 'user' && roleStr !== 'assistant') {
      return res.status(400).json({ error: 'invalid_role' });
    }

    const pool = await getPool();
    await pool.request()
      .input('nit', sql.VarChar(20), nitStr)
      .input('role', sql.VarChar(20), roleStr)
      .input('content', sql.NVarChar(2000), text)
      .input('message_type', sql.VarChar(20), msgType)
      .query(`
        INSERT INTO dbo.chat_history (user_id, nit, role, content, message_type)
        VALUES (NULL, @nit, @role, @content, @message_type);
      `);

    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: e?.message || 'error' });
  }
});

chatRoutes.delete('/', async (req, res) => {
  try {
    const nit = String(req.query.nit || '').trim();
    if (!nit) return res.status(400).json({ error: 'nit_required' });

    const pool = await getPool();
    await pool.request()
      .input('nit', sql.VarChar(20), nit)
      .query(`DELETE FROM dbo.chat_history WHERE nit = @nit;`);

    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: e?.message || 'error' });
  }
});
