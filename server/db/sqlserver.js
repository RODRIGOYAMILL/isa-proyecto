import sql from 'mssql';

// Helpers
const toBool = (v, d) => {
  if (v === undefined || v === null || v === '') return d;
  return String(v).toLowerCase() === 'true' || String(v) === '1';
};

let poolPromise;

export function getDbConfig() {
  const cfg = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER, // <-- obligatorio para tedious
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 1433,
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

  return cfg;
}

export function getPool() {
  if (!poolPromise) {
    const dbConfig = getDbConfig();

    // Debug útil (puedes borrar luego)
    console.log('🧩 SQL CONFIG =>', {
      server: dbConfig.server,
      port: dbConfig.port,
      database: dbConfig.database,
      user: dbConfig.user,
      encrypt: dbConfig.options.encrypt,
      trustServerCertificate: dbConfig.options.trustServerCertificate,
    });

    poolPromise = sql.connect(dbConfig);
  }
  return poolPromise;
}

export { sql };
