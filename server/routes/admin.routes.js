import express from 'express';

export const adminRoutes = express.Router();

// Simple admin gate: define ADMIN_NITS="123,456" in server .env
adminRoutes.post('/verify', async (req, res) => {
  const nit = String(req.body?.nit || '').trim();
  if (!nit) return res.status(400).json({ error: 'nit_required' });

  const allowed = (process.env.ADMIN_NITS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  const isAdmin = allowed.includes(nit);
  res.json({ isAdmin });
});
