import { getPool, sql } from '../db/sqlserver.js';

function mapFactura(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    nit: row.nit,
    numero_factura: row.numero_factura,
    razon_social: row.razon_social ?? null,
    fecha_emision: row.fecha_emision,
    fecha_vencimiento: row.fecha_vencimiento ?? null,
    monto_total: row.monto_total,
    moneda: row.moneda,
    estado: row.estado,
    descripcion: row.descripcion ?? null,
    codigo_ramo: row.codigo_ramo ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function listFacturas({ nit, estado, page = 1, pageSize = 200 } = {}) {
  const pool = await getPool();
  const p = Math.max(1, Number(page) || 1);
  const ps = Math.min(1000, Math.max(1, Number(pageSize) || 200));
  const offset = (p - 1) * ps;

  const req = pool.request();
  req.input('nit', sql.VarChar(20), nit ?? null);
  req.input('estado', sql.VarChar(20), estado ?? null);
  req.input('offset', sql.Int, offset);
  req.input('pageSize', sql.Int, ps);

  const q = `
    SELECT *
    FROM dbo.facturas
    WHERE (@nit IS NULL OR nit = @nit)
      AND (@estado IS NULL OR estado = @estado)
    ORDER BY fecha_emision DESC
    OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY;

    SELECT COUNT(1) AS total
    FROM dbo.facturas
    WHERE (@nit IS NULL OR nit = @nit)
      AND (@estado IS NULL OR estado = @estado);
  `;

  const r = await req.query(q);
  const rows = r.recordsets?.[0] || [];
  const total = r.recordsets?.[1]?.[0]?.total ?? 0;
  return { items: rows.map(mapFactura), total, page: p, pageSize: ps };
}

export async function getFacturaById(id) {
  const pool = await getPool();
  const r = await pool
    .request()
    .input('id', sql.UniqueIdentifier, id)
    .query('SELECT * FROM dbo.facturas WHERE id = @id');

  const row = r.recordset?.[0];
  return row ? mapFactura(row) : null;
}

export async function createFactura(payload) {
  const pool = await getPool();

  const {
    user_id = null,
    nit,
    numero_factura,
    razon_social = null,
    fecha_emision,
    fecha_vencimiento = null,
    monto_total,
    moneda = 'BOB',
    estado = 'pendiente',
    descripcion = null,
    codigo_ramo = null,
  } = payload || {};

  const r = await pool
    .request()
    .input('user_id', sql.UniqueIdentifier, user_id)
    .input('nit', sql.VarChar(20), nit)
    .input('numero_factura', sql.VarChar(50), numero_factura)
    .input('razon_social', sql.VarChar(255), razon_social)
    .input('fecha_emision', sql.Date, fecha_emision)
    .input('fecha_vencimiento', sql.Date, fecha_vencimiento)
    .input('monto_total', sql.Decimal(18, 2), monto_total)
    .input('moneda', sql.Char(3), moneda)
    .input('estado', sql.VarChar(20), estado)
    .input('descripcion', sql.NVarChar(500), descripcion)
    .input('codigo_ramo', sql.VarChar(50), codigo_ramo)
    .query(`
      INSERT INTO dbo.facturas
      (user_id, nit, numero_factura, razon_social, fecha_emision, fecha_vencimiento, monto_total, moneda, estado, descripcion, codigo_ramo)
      OUTPUT INSERTED.*
      VALUES
      (@user_id, @nit, @numero_factura, @razon_social, @fecha_emision, @fecha_vencimiento, @monto_total, @moneda, @estado, @descripcion, @codigo_ramo)
    `);

  return mapFactura(r.recordset[0]);
}

export async function updateFactura(id, payload) {
  const pool = await getPool();
  const allowed = new Set([
    'razon_social',
    'fecha_emision',
    'fecha_vencimiento',
    'monto_total',
    'moneda',
    'estado',
    'descripcion',
    'codigo_ramo',
  ]);

  const setParts = [];
  const req = pool.request();
  req.input('id', sql.UniqueIdentifier, id);

  for (const [k, v] of Object.entries(payload || {})) {
    if (!allowed.has(k)) continue;
    const param = k;
    switch (k) {
      case 'razon_social':
        req.input(param, sql.VarChar(255), v ?? null);
        break;
      case 'fecha_emision':
        req.input(param, sql.Date, v);
        break;
      case 'fecha_vencimiento':
        req.input(param, sql.Date, v ?? null);
        break;
      case 'monto_total':
        req.input(param, sql.Decimal(18, 2), v);
        break;
      case 'moneda':
        req.input(param, sql.Char(3), v);
        break;
      case 'estado':
        req.input(param, sql.VarChar(20), v);
        break;
      case 'descripcion':
        req.input(param, sql.NVarChar(500), v ?? null);
        break;
      case 'codigo_ramo':
        req.input(param, sql.VarChar(50), v ?? null);
        break;
      default:
        break;
    }
    setParts.push(`${k} = @${param}`);
  }

  if (setParts.length === 0) return await getFacturaById(id);

  const r = await req.query(`
    UPDATE dbo.facturas
    SET ${setParts.join(', ')},
        updated_at = SYSDATETIME()
    OUTPUT INSERTED.*
    WHERE id = @id
  `);

  const row = r.recordset?.[0];
  return row ? mapFactura(row) : null;
}
