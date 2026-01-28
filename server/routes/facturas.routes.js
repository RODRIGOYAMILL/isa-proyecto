import express from 'express';
import { createFactura, getFacturaById, listFacturas, updateFactura } from '../services/facturas.service.js';

export const facturasRoutes = express.Router();

facturasRoutes.get('/', async (req, res) => {
  try {
    const { nit, estado, page, pageSize } = req.query;
    const data = await listFacturas({ nit, estado, page, pageSize });
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err?.message || 'query_error' });
  }
});

facturasRoutes.get('/:id', async (req, res) => {
  try {
    const item = await getFacturaById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Factura no encontrada' });
    res.json(item);
  } catch (err) {
    res.status(400).json({ error: err?.message || 'query_error' });
  }
});

facturasRoutes.post('/', async (req, res) => {
  try {
    const item = await createFactura(req.body);
    res.status(201).json(item);
  } catch (err) {
    res.status(400).json({ error: err?.message || 'insert_error' });
  }
});

facturasRoutes.put('/:id', async (req, res) => {
  try {
    const item = await updateFactura(req.params.id, req.body);
    if (!item) return res.status(404).json({ error: 'Factura no encontrada' });
    res.json(item);
  } catch (err) {
    res.status(400).json({ error: err?.message || 'update_error' });
  }
});
