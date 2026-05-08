const db = require('../../config/database');

async function getStats(req, res) {
  try {
    const [total, entregados, enTransito, retrasados, porEstado, porSucursal, ultimosEnvios, enviosPorDia] = await Promise.all([
      db.asyncGet('SELECT COUNT(*) as c FROM envios'),
      db.asyncGet('SELECT COUNT(*) as c FROM envios WHERE id_estado = 4'),
      db.asyncGet('SELECT COUNT(*) as c FROM envios WHERE id_estado = 2'),
      db.asyncGet("SELECT COUNT(*) as c FROM envios WHERE id_estado NOT IN (4,5) AND date(fecha_estimada_entrega) < date('now')"),
      db.asyncAll('SELECT es.nombre, COUNT(*) as cantidad FROM envios e JOIN estados es ON e.id_estado = es.id_estado GROUP BY e.id_estado'),
      db.asyncAll('SELECT s.ciudad, s.nombre, COUNT(*) as cantidad FROM envios e JOIN sucursales s ON e.id_sucursal_origen = s.id_sucursal GROUP BY e.id_sucursal_origen ORDER BY cantidad DESC'),
      db.asyncAll('SELECT e.codigo_rastreo, e.remitente_nombre, e.destinatario_nombre, e.fecha_registro, es.nombre as estado FROM envios e JOIN estados es ON e.id_estado = es.id_estado ORDER BY e.fecha_registro DESC LIMIT 5'),
      db.asyncAll("SELECT date(fecha_registro) as fecha, COUNT(*) as cantidad FROM envios WHERE fecha_registro >= datetime('now', '-30 days') GROUP BY date(fecha_registro) ORDER BY fecha ASC"),
    ]);
    res.json({
      totalEnvios: total.c, entregados: entregados.c, enTransito: enTransito.c, retrasados: retrasados.c,
      porEstado, porSucursal, ultimosEnvios, enviosPorDia
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

async function getReporte(req, res) {
  try {
    const { desde, hasta, id_sucursal, formato = 'json' } = req.query;
    let where = 'WHERE 1=1';
    const params = [];
    if (desde) { where += ' AND date(e.fecha_registro) >= ?'; params.push(desde); }
    if (hasta) { where += ' AND date(e.fecha_registro) <= ?'; params.push(hasta); }
    if (id_sucursal) { where += ' AND (e.id_sucursal_origen = ? OR e.id_sucursal_destino = ?)'; params.push(id_sucursal, id_sucursal); }

    const data = await db.asyncAll(`
      SELECT e.codigo_rastreo, e.remitente_nombre, e.destinatario_nombre,
        e.peso, e.tipo_servicio, e.fecha_registro, e.fecha_estimada_entrega,
        so.ciudad as origen, sd.ciudad as destino, es.nombre as estado
      FROM envios e
      JOIN sucursales so ON e.id_sucursal_origen = so.id_sucursal
      JOIN sucursales sd ON e.id_sucursal_destino = sd.id_sucursal
      JOIN estados es ON e.id_estado = es.id_estado
      ${where} ORDER BY e.fecha_registro DESC
    `, params);

    if (formato === 'csv') {
      if (!data.length) return res.send('Sin datos');
      const headers = Object.keys(data[0]).join(',');
      const rows = data.map(r => Object.values(r).map(v => `"${v ?? ''}"`).join(','));
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="reporte_ecobol.csv"');
      return res.send([headers, ...rows].join('\n'));
    }

    if (formato === 'pdf') {
      const filtros = [
        desde ? `Desde: ${desde}` : null,
        hasta ? `Hasta: ${hasta}` : null,
        id_sucursal ? `Sucursal ID: ${id_sucursal}` : null,
      ].filter(Boolean).join(' | ') || 'Sin filtros';

      const filas = data.map(r => `
        <tr>
          <td>${r.codigo_rastreo}</td>
          <td>${r.remitente_nombre}</td>
          <td>${r.destinatario_nombre}</td>
          <td>${r.peso} kg</td>
          <td>${r.tipo_servicio}</td>
          <td>${r.origen}</td>
          <td>${r.destino}</td>
          <td>${r.estado}</td>
          <td>${r.fecha_registro ? r.fecha_registro.slice(0, 10) : '-'}</td>
        </tr>`).join('');

      const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Reporte ECOBOL</title>
  <style>
    body { font-family: Arial, sans-serif; font-size: 12px; color: #111; margin: 30px; }
    h1 { font-size: 20px; color: #1a56db; margin-bottom: 4px; }
    .meta { color: #555; font-size: 11px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #1a56db; color: white; padding: 7px 8px; text-align: left; font-size: 11px; }
    td { padding: 6px 8px; border-bottom: 1px solid #e5e7eb; font-size: 11px; }
    tr:nth-child(even) td { background: #f9fafb; }
    .footer { margin-top: 20px; font-size: 10px; color: #888; text-align: center; }
    @media print { body { margin: 10px; } }
  </style>
</head>
<body>
  <h1>📮 ECOBOL — Reporte de Envíos</h1>
  <div class="meta">Generado: ${new Date().toLocaleString('es-BO')} | Filtros: ${filtros} | Total: ${data.length} registros</div>
  <table>
    <thead>
      <tr>
        <th>Código</th><th>Remitente</th><th>Destinatario</th><th>Peso</th>
        <th>Servicio</th><th>Origen</th><th>Destino</th><th>Estado</th><th>Fecha</th>
      </tr>
    </thead>
    <tbody>${filas || '<tr><td colspan="9" style="text-align:center;padding:20px">Sin datos</td></tr>'}</tbody>
  </table>
  <div class="footer">ECOBOL — Empresa de Correos de Bolivia | Sistema de Gestión de Envíos</div>
  <script>window.onload = () => window.print();<\/script>
</body>
</html>`;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(html);
    }

    res.json(data);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

module.exports = { getStats, getReporte };
