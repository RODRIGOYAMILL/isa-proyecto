// ===============================
// FORZAR CARGA DEL .env CORRECTO (Windows-safe)
// ===============================
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// __dirname para ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Fuerza a leer: D:\isa-proyecto-main\server\.env
dotenv.config({ path: path.resolve(__dirname, '.env') });

// Debug CRÍTICO: confirma que este archivo es el que corre
console.log('🚨 RUNNING SERVER INDEX FROM:', __filename);
console.log('📄 ENV PATH:', path.resolve(__dirname, '.env'));

// Debug variables de entorno
console.log('RESEND_API_KEY loaded:', !!process.env.RESEND_API_KEY);
console.log('RESEND_FROM:', process.env.RESEND_FROM);
console.log('PORT:', process.env.PORT);
console.log('DB_SERVER:', process.env.DB_SERVER);
console.log('DB_NAME:', process.env.DB_NAME);

// ===============================
// IMPORTS
// ===============================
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

// ===============================
// APP SETUP
// ===============================
const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await getPool();
    res.json({ ok: true });
  } catch (err) {
    console.error('HEALTH ERROR:', err);
    res.status(500).json({ ok: false, error: err?.message || 'db_error' });
  }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/resend/webhook', resendWebhookRoutes);

app.use('/api/facturas', facturasRoutes);
app.use('/api/anticipos', anticiposRoutes);
app.use('/api/proveedores', proveedoresRoutes);
app.use('/api/chat-history', chatRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/import', importRoutes);

// Start
const port = process.env.PORT ? Number(process.env.PORT) : 3001;

(async () => {
  try {
    await ensureSchema();
    await getPool();
    console.log('✅ SQL Server conectado');

    app.listen(port, '0.0.0.0', () => {
      console.log(`🚀 Backend running on http://0.0.0.0:${port}`);
    });
  } catch (err) {
    console.error('❌ Server startup error:', err);
    process.exit(1);
  }
})();
