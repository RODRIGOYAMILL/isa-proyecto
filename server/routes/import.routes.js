import express from 'express';
import { importExcelRows } from '../services/proveedores.service.js';

export const importRoutes = express.Router();

// Mirrors the old Supabase edge function: accepts { rows: [...] }
importRoutes.post('/excel-data', async (req, res) => {
  try {
    const { rows } = req.body || {};
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ success: false, message: 'rows_required' });
    }

    const result = await importExcelRows(rows);
    res.json(result);
  } catch (e) {
    res.status(400).json({ success: false, error: e?.message || 'error' });
  }
});
