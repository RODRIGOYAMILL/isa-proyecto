import sql from 'mssql';

// SQL Server 2022 connection (mssql/tedious)
// Env vars:
//   DB_SERVER, DB_PORT (optional), DB_NAME, DB_USER, DB_PASSWORD
// Optional:
//   DB_ENCRYPT=true|false (default false)
//   DB_TRUST_CERT=true|false (default true)

const toBool = (v, d) => {
  if (v === undefined || v === null || v === '') return d;
  return String(v).toLowerCase() === 'true' || String(v) === '1';
};

export const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined,
  database: process.env.DB_NAME,
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
  options: {
    encrypt: toBool(process.env.DB_ENCRYPT, false),
    trustServerCertificate: toBool(process.env.DB_TRUST_CERT, true),
    enableArithAbort: true,
  },
};

let poolPromise;

export function getPool() {
  if (!poolPromise) {
    poolPromise = sql.connect(dbConfig);
  }
  return poolPromise;
}

export { sql };
