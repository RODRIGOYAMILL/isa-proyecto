import { getPool, sql } from '../db/sqlserver.js';

export async function listAnticipos({ nit, estado, dateFrom, dateTo, page = 1, pageSize = 50 }) {
  const pool = await getPool();

  const p = Math.max(1, Number(page) || 1);
  const ps = Math.min(5000, Math.max(1, Number(pageSize) || 50));
  const offset = (p - 1) * ps;

  const req = pool.request();
  req.input('nit', sql.VarChar(20), nit || null);
  req.input('estado', sql.VarChar(20), estado || null);
  req.input('dateFrom', sql.Date, dateFrom || null);
  req.input('dateTo', sql.Date, dateTo || null);
  req.input('offset', sql.Int, offset);
  req.input('pageSize', sql.Int, ps);

  const query = `
    ;WITH base AS (
      SELECT
        a.*, 
        prov.razon_social
      FROM dbo.anticipos a
      OUTER APPLY (
        SELECT TOP 1 p.razon_social
        FROM dbo.proveedores_fbl1n p
        WHERE p.nit = a.nit
        ORDER BY p.fecha_documento DESC
      ) prov
      WHERE (@nit IS NULL OR a.nit = @nit)
        AND (@estado IS NULL OR a.estado = @estado)
        AND (@dateFrom IS NULL OR a.fecha_anticipo >= @dateFrom)
        AND (@dateTo IS NULL OR a.fecha_anticipo <= @dateTo)
    )
    SELECT *
    FROM base
    ORDER BY fecha_anticipo DESC
    OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY;

    SELECT COUNT(1) AS total FROM dbo.anticipos a
      WHERE (@nit IS NULL OR a.nit = @nit)
        AND (@estado IS NULL OR a.estado = @estado)
        AND (@dateFrom IS NULL OR a.fecha_anticipo >= @dateFrom)
        AND (@dateTo IS NULL OR a.fecha_anticipo <= @dateTo);
  `;

  const result = await req.query(query);
  const items = result.recordsets?.[0] || [];
  const total = result.recordsets?.[1]?.[0]?.total ?? 0;
  return { items, total, page: p, pageSize: ps };
}
