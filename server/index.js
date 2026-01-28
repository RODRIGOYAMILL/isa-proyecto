import 'dotenv/config'; // 👈 SIEMPRE PRIMERO

import express from 'express';
import cors from 'cors';

import { ensureSchema } from './db/init.js';
import { getPool } from './db/sqlserver.js';
import { authRoutes } from './routes/auth.routes.js';
import { resendWebhookRoutes } from './routes/resendWebhook.routes.js';
import { facturasRoutes } from './routes/facturas.routes.js';
import { anticiposRoutes } from './routes/anticipos.routes.js';
import { proveedoresRoutes } from './routes/proveedores.routes.js';
import { chatRoutes } from './routes/chat.routes.js';
import { adminRoutes } from './routes/admin.routes.js';
import { importRoutes } from './routes/import.routes.js';

const app = express();
app.use(cors());

console.log('DB_SERVER:', process.env.DB_SERVER);

app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await getPool();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err?.message || 'db_error' });
  }
});

app.use('/api/facturas', facturasRoutes);
app.use('/api/anticipos', anticiposRoutes);
app.use('/api/proveedores', proveedoresRoutes);
app.use('/api/chat-history', chatRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/import', importRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/resend/webhook', resendWebhookRoutes);

const port = process.env.PORT ? Number(process.env.PORT) : 3001;

await ensureSchema();
await getPool();
console.log('SQL Server conectado');

app.listen(port, () => {
  console.log(`Backend running on port ${port}`);
});
