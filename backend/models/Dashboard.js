const pool = require('../config/database');

// creado_en es TIMESTAMP sin zona; se interpreta como UTC, tal como en
// el despliegue original con PostgreSQL y Render. Los límites se calculan
// en horario de Ecuador continental y se convierten a UTC.
const CONSULTA_DASHBOARD = `
  WITH fechas AS (
    SELECT make_date($1::int, CASE WHEN $2::int = 0 THEN 1 ELSE $2::int END, 1) AS desde
  ),
  limites AS (
    SELECT ((desde::timestamp AT TIME ZONE 'America/Guayaquil') AT TIME ZONE 'UTC') AS desde,
           (((desde + CASE WHEN $2::int = 0 THEN INTERVAL '1 year' ELSE INTERVAL '1 month' END)
              AT TIME ZONE 'America/Guayaquil') AT TIME ZONE 'UTC') AS hasta
    FROM fechas
  ),
  cotizaciones_periodo AS (
    SELECT c.id, c.estado, COALESCE(c.total, 0) AS total,
      CASE WHEN $2::int = 0
        THEN EXTRACT(MONTH FROM ((c.creado_en AT TIME ZONE 'UTC') AT TIME ZONE 'America/Guayaquil'))::int
        ELSE EXTRACT(DAY FROM ((c.creado_en AT TIME ZONE 'UTC') AT TIME ZONE 'America/Guayaquil'))::int
      END AS indice
    FROM cotizaciones c CROSS JOIN limites l
    WHERE c.creado_en >= l.desde AND c.creado_en < l.hasta
  ),
  resumen AS (
    SELECT COUNT(*) AS total_cotizaciones,
      COUNT(*) FILTER (WHERE estado = 'pendiente') AS pendiente,
      COUNT(*) FILTER (WHERE estado = 'en_proceso') AS en_proceso,
      COUNT(*) FILTER (WHERE estado = 'cotizado') AS cotizado,
      COUNT(*) FILTER (WHERE estado = 'pagado') AS pagado,
      COUNT(*) FILTER (WHERE estado = 'rechazado') AS rechazado,
      COALESCE(SUM(total), 0) AS importe_cotizado,
      COALESCE(SUM(total) FILTER (WHERE estado = 'pagado'), 0) AS importe_pagado,
      COALESCE(SUM(total) FILTER (WHERE estado IN ('pendiente', 'en_proceso', 'cotizado')), 0) AS importe_en_gestion,
      COALESCE(AVG(total), 0) AS promedio
    FROM cotizaciones_periodo
  ),
  evolucion AS (
    SELECT indice, COUNT(*) AS cantidad,
      COUNT(*) FILTER (WHERE estado = 'pagado') AS pagadas,
      SUM(total) AS importe_cotizado,
      COALESCE(SUM(total) FILTER (WHERE estado = 'pagado'), 0) AS importe_pagado
    FROM cotizaciones_periodo
    GROUP BY indice
  ),
  ranking AS (
    SELECT p.id, p.nombre, p.tipo, p.marca,
      COUNT(DISTINCT ci.cotizacion_id) AS cotizaciones,
      SUM(ci.cantidad) AS unidades
    FROM cotizacion_items ci
    INNER JOIN cotizaciones_periodo c ON c.id = ci.cotizacion_id
    INNER JOIN productos p ON p.id = ci.producto_id
    GROUP BY p.id, p.nombre, p.tipo, p.marca
    ORDER BY unidades DESC, cotizaciones DESC, p.id ASC
    LIMIT 10
  ),
  inventario AS (
    SELECT COUNT(*) AS productos_activos, COALESCE(SUM(stock), 0) AS unidades_stock,
      COUNT(*) FILTER (WHERE stock = 0) AS agotados,
      COUNT(*) FILTER (WHERE stock BETWEEN 1 AND 10) AS stock_bajo
    FROM productos WHERE activo = true
  ),
  tipos AS (
    SELECT tipo, COUNT(*) AS cantidad, COALESCE(SUM(stock), 0) AS unidades
    FROM productos WHERE activo = true GROUP BY tipo
  ),
  alertas_stock AS (
    SELECT id, nombre, marca, tipo, stock
    FROM productos WHERE activo = true AND stock <= 10
    ORDER BY stock ASC, id ASC LIMIT 10
  ),
  anios AS (
    SELECT DISTINCT EXTRACT(YEAR FROM ((creado_en AT TIME ZONE 'UTC') AT TIME ZONE 'America/Guayaquil'))::int AS anio
    FROM cotizaciones WHERE creado_en IS NOT NULL
  )
  SELECT json_build_object(
    'resumen', (SELECT row_to_json(r) FROM resumen r),
    'evolucion', COALESCE((SELECT json_agg(e ORDER BY e.indice) FROM evolucion e), '[]'::json),
    'ranking', COALESCE((SELECT json_agg(r ORDER BY r.unidades DESC, r.cotizaciones DESC, r.id ASC) FROM ranking r), '[]'::json),
    'inventario', (SELECT row_to_json(i) FROM inventario i),
    'tipos', COALESCE((SELECT json_agg(t ORDER BY t.tipo) FROM tipos t), '[]'::json),
    'alertas_stock', COALESCE((SELECT json_agg(a ORDER BY a.stock ASC, a.id ASC) FROM alertas_stock a), '[]'::json),
    'anios', COALESCE((SELECT json_agg(anio ORDER BY anio DESC) FROM anios), '[]'::json)
  ) AS dashboard
`;

async function obtenerDashboard(anio, mes) {
  // Una sola sentencia de lectura: los agregados se calculan en el mismo snapshot.
  const result = await pool.query(CONSULTA_DASHBOARD, [anio, mes]);
  return result.rows[0].dashboard;
}

module.exports = { obtenerDashboard };
