import express from 'express';
import { listAnticipos } from '../services/anticipos.service.js';

export const anticiposRoutes = express.Router();

anticiposRoutes.get('/', async (req, res) => {
  try {
    const { nit, estado, dateFrom, dateTo, page, pageSize } = req.query;
    const data = await listAnticipos({
      nit: nit || null,
      estado: estado || null,
      dateFrom: dateFrom || null,
      dateTo: dateTo || null,
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 50,
    });
    res.json(data);
  } catch (e) {
    res.status(400).json({ error: e?.message || 'error' });
  }
});
