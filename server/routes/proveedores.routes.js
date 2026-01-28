import express from 'express';
import { listProveedores, getProveedorSummary, searchProveedores } from '../services/proveedores.service.js';

export const proveedoresRoutes = express.Router();

proveedoresRoutes.get('/', async (req, res) => {
  try {
    const { nit, estado, codigo_ramo, page, pageSize } = req.query;
    const data = await listProveedores({
      nit: nit || null,
      estado: estado || null,
      codigo_ramo: codigo_ramo || null,
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 50,
    });
    res.json(data);
  } catch (e) {
    res.status(400).json({ error: e?.message || 'error' });
  }
});

proveedoresRoutes.get('/summary', async (req, res) => {
  try {
    const { nit } = req.query;
    if (!nit) return res.status(400).json({ error: 'nit_required' });
    const data = await getProveedorSummary(String(nit));
    if (!data) return res.status(404).json({ error: 'not_found' });
    res.json(data);
  } catch (e) {
    res.status(400).json({ error: e?.message || 'error' });
  }
});

proveedoresRoutes.post('/search', async (req, res) => {
  try {
    const data = await searchProveedores(req.body || {});
    res.json(data);
  } catch (e) {
    res.status(400).json({ error: e?.message || 'error' });
  }
});
