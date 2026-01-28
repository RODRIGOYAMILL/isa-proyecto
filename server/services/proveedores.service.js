import { getPool, sql } from '../db/sqlserver.js';

export async function listProveedores({ nit, estado, codigo_ramo, page = 1, pageSize = 50 }) {
  const pool = await getPool();
  const p = Math.max(1, Number(page) || 1);
  const ps = Math.min(5000, Math.max(1, Number(pageSize) || 50));
  const offset = (p - 1) * ps;

  const req = pool.request();
  req.input('nit', sql.VarChar(20), nit || null);
  req.input('estado', sql.VarChar(20), estado || null);
  req.input('codigo_ramo', sql.VarChar(50), codigo_ramo || null);
  req.input('offset', sql.Int, offset);
  req.input('pageSize', sql.Int, ps);

  const query = `
    SELECT *
    FROM dbo.proveedores_fbl1n
    WHERE (@nit IS NULL OR nit = @nit)
      AND (@estado IS NULL OR estado = @estado)
      AND (@codigo_ramo IS NULL OR codigo_ramo = @codigo_ramo)
    ORDER BY fecha_documento DESC
    OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY;

    SELECT COUNT(1) AS total
    FROM dbo.proveedores_fbl1n
    WHERE (@nit IS NULL OR nit = @nit)
      AND (@estado IS NULL OR estado = @estado)
      AND (@codigo_ramo IS NULL OR codigo_ramo = @codigo_ramo);
  `;

  const result = await req.query(query);
  const items = result.recordsets?.[0] || [];
  const total = result.recordsets?.[1]?.[0]?.total ?? 0;
  return { items, total, page: p, pageSize: ps };
}

export async function getProveedorSummary(nit) {
  const pool = await getPool();
  const req = pool.request();
  req.input('nit', sql.VarChar(20), nit);
  const r = await req.query(`
    SELECT TOP 1 nit, razon_social, email, codigo_ramo
    FROM dbo.proveedores_fbl1n
    WHERE nit = @nit
    ORDER BY fecha_documento DESC;
  `);
  return r.recordset?.[0] || null;
}

export async function searchProveedores({
  nit,
  numero_factura,
  estado,
  fecha_desde,
  fecha_hasta,
  monto_min,
  monto_max,
}) {
  const pool = await getPool();
  const req = pool.request();

  req.input('nit', sql.VarChar(20), nit);
  req.input('numero_factura', sql.VarChar(50), numero_factura || null);
  req.input('estado', sql.VarChar(20), estado || null);
  req.input('fecha_desde', sql.Date, fecha_desde || null);
  req.input('fecha_hasta', sql.Date, fecha_hasta || null);
  req.input('monto_min', sql.Decimal(18, 2), monto_min ?? null);
  req.input('monto_max', sql.Decimal(18, 2), monto_max ?? null);

  const q = `
    ;WITH base AS (
      SELECT *
      FROM dbo.proveedores_fbl1n
      WHERE nit = @nit
        AND (@estado IS NULL OR estado = @estado)
        AND (@fecha_desde IS NULL OR fecha_documento >= @fecha_desde)
        AND (@fecha_hasta IS NULL OR fecha_documento <= @fecha_hasta)
        AND (@monto_min IS NULL OR importe >= @monto_min)
        AND (@monto_max IS NULL OR importe <= @monto_max)
        AND (
          @numero_factura IS NULL
          OR numero_documento LIKE '%' + @numero_factura + '%'
        )
    )
    SELECT TOP 50 *
    FROM base
    ORDER BY fecha_documento DESC;

    SELECT COUNT(1) AS total
    FROM dbo.proveedores_fbl1n
    WHERE nit = @nit
      AND (@estado IS NULL OR estado = @estado)
      AND (@fecha_desde IS NULL OR fecha_documento >= @fecha_desde)
      AND (@fecha_hasta IS NULL OR fecha_documento <= @fecha_hasta)
      AND (@monto_min IS NULL OR importe >= @monto_min)
      AND (@monto_max IS NULL OR importe <= @monto_max)
      AND (
        @numero_factura IS NULL
        OR numero_documento LIKE '%' + @numero_factura + '%'
      );
  `;

  const r = await req.query(q);
  const items = r.recordsets?.[0] || [];
  const total = r.recordsets?.[1]?.[0]?.total ?? 0;
  return { items, total };
}

export async function importExcelRows(rows) {
  const pool = await getPool();
  let inserted = 0;
  const errors = [];

  for (const row of rows) {
    try {
      const nit = String(row.nit || '').trim();
      const numero_documento = String(row.numero_documento || '').trim();
      if (!nit || !numero_documento) continue;

      // Try to reuse existing email for this nit
      const existing = await pool.request()
        .input('nit', sql.VarChar(20), nit)
        .query(`SELECT TOP 1 email FROM dbo.proveedores_fbl1n WHERE nit = @nit ORDER BY fecha_documento DESC`);
      const email = existing.recordset?.[0]?.email || `${nit}@no-email.local`;

      const req = pool.request();
      req.input('nit', sql.VarChar(20), nit);
      req.input('razon_social', sql.VarChar(255), row.razon_social || null);
      req.input('email', sql.VarChar(255), email);
      req.input('numero_documento', sql.VarChar(50), numero_documento);
      req.input('fecha_documento', sql.Date, row.fecha_documento || null);
      req.input('fecha_contabilizacion', sql.Date, row.fecha_contabilizacion || null);
      req.input('fecha_compensacion', sql.Date, row.fecha_compensacion || null);
      req.input('importe', sql.Decimal(18, 2), row.importe ?? 0);
      req.input('moneda', sql.Char(3), (row.moneda_documento || 'BOB').slice(0,3));
      req.input('estado', sql.VarChar(20), row.estado || 'Abierta');
      req.input('texto', sql.VarChar(255), row.texto || null);
      req.input('codigo_ramo', sql.VarChar(50), row.codigo_ramo || null);

      // Use your stored procedure to avoid duplicates (nit + numero_documento)
      await req.execute('dbo.sp_insert_proveedor_fbl1n');
      inserted += 1;
    } catch (e) {
      errors.push({ row, error: e?.message || 'error' });
    }
  }

  return { success: errors.length === 0, count: inserted, errors };
}
