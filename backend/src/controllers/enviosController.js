const db = require('../../config/database');

function generarCodigoRastreo(count) {
  const year = new Date().getFullYear();
  return `ECO-${year}-${String(count + 1).padStart(6, '0')}`;
}

function calcularFechaEstimada(tipoServicio) {
  const dias = { express: 3, estandar: 7, certificado: 10 };
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + (dias[tipoServicio] || 7));
  return fecha.toISOString().split('T')[0];
}

const ENVIO_SELECT = `
  SELECT e.*, 
    so.ciudad as ciudad_origen, so.nombre as sucursal_origen,
    sd.ciudad as ciudad_destino, sd.nombre as sucursal_destino,
    es.nombre as estado_nombre
  FROM envios e
  JOIN sucursales so ON e.id_sucursal_origen = so.id_sucursal
  JOIN sucursales sd ON e.id_sucursal_destino = sd.id_sucursal
  JOIN estados es ON e.id_estado = es.id_estado
`;

async function listarEnvios(req, res) {
  try {
    const { estado, sucursal, desde, hasta, page = 1, limit = 15 } = req.query;
    let where = 'WHERE 1=1';
    const params = [];
    if (estado) { where += ' AND e.id_estado = ?'; params.push(estado); }
    if (sucursal) { where += ' AND (e.id_sucursal_origen = ? OR e.id_sucursal_destino = ?)'; params.push(sucursal, sucursal); }
    if (desde) { where += ' AND date(e.fecha_registro) >= ?'; params.push(desde); }
    if (hasta) { where += ' AND date(e.fecha_registro) <= ?'; params.push(hasta); }

    const countRow = await db.asyncGet(`SELECT COUNT(*) as c FROM envios e ${where}`, params);
    const offset = (Number(page) - 1) * Number(limit);
    const rows = await db.asyncAll(`${ENVIO_SELECT} ${where} ORDER BY e.fecha_registro DESC LIMIT ? OFFSET ?`, [...params, Number(limit), offset]);
    res.json({ total: countRow.c, page: Number(page), limit: Number(limit), data: rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

async function rastrearEnvio(req, res) {
  try {
    const envio = await db.asyncGet(`${ENVIO_SELECT} WHERE e.codigo_rastreo = ?`, [req.params.codigo]);
    if (!envio) return res.status(404).json({ error: 'Código de rastreo no encontrado' });
    const historial = await db.asyncAll(`
      SELECT h.*, es.nombre as estado_nombre
      FROM historial_estados h JOIN estados es ON h.id_estado = es.id_estado
      WHERE h.id_envio = ? ORDER BY h.fecha_hora ASC
    `, [envio.id_envio]);
    res.json({ envio, historial });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

async function registrarEnvio(req, res) {
  try {
    const { remitente_nombre, remitente_telefono, remitente_direccion,
      destinatario_nombre, destinatario_telefono, destinatario_direccion,
      peso, tipo_servicio, id_sucursal_origen, id_sucursal_destino, observaciones } = req.body;

    if (!remitente_nombre || !destinatario_nombre || !peso || !tipo_servicio || !id_sucursal_origen || !id_sucursal_destino)
      return res.status(400).json({ error: 'Faltan campos obligatorios' });

    const countRow = await db.asyncGet('SELECT COUNT(*) as c FROM envios');
    const codigo_rastreo = generarCodigoRastreo(countRow.c);
    const fecha_estimada_entrega = calcularFechaEstimada(tipo_servicio);

    const result = await db.asyncRun(`
      INSERT INTO envios (codigo_rastreo, remitente_nombre, remitente_telefono, remitente_direccion,
        destinatario_nombre, destinatario_telefono, destinatario_direccion,
        peso, tipo_servicio, id_sucursal_origen, id_sucursal_destino, id_estado,
        fecha_estimada_entrega, observaciones, id_usuario_registro)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1,?,?,?)
    `, [codigo_rastreo, remitente_nombre, remitente_telefono, remitente_direccion,
        destinatario_nombre, destinatario_telefono, destinatario_direccion,
        peso, tipo_servicio, id_sucursal_origen, id_sucursal_destino,
        fecha_estimada_entrega, observaciones || null, req.user.id_usuario]);

    await db.asyncRun('INSERT INTO historial_estados (id_envio, id_estado, observacion, id_usuario) VALUES (?,1,?,?)',
      [result.lastID, 'Envío registrado en el sistema', req.user.id_usuario]);

    res.status(201).json({ mensaje: 'Envío registrado exitosamente', codigo_rastreo, id_envio: result.lastID });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

async function actualizarEstado(req, res) {
  try {
    const { id_estado, observacion } = req.body;
    if (!id_estado) return res.status(400).json({ error: 'Estado requerido' });
    const envio = await db.asyncGet('SELECT id_envio FROM envios WHERE id_envio = ?', [req.params.id]);
    if (!envio) return res.status(404).json({ error: 'Envío no encontrado' });
    await db.asyncRun('UPDATE envios SET id_estado = ? WHERE id_envio = ?', [id_estado, req.params.id]);
    await db.asyncRun('INSERT INTO historial_estados (id_envio, id_estado, observacion, id_usuario) VALUES (?,?,?,?)',
      [req.params.id, id_estado, observacion || null, req.user.id_usuario]);
    res.json({ mensaje: 'Estado actualizado correctamente' });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

async function obtenerEnvio(req, res) {
  try {
    const envio = await db.asyncGet(`${ENVIO_SELECT} WHERE e.id_envio = ?`, [req.params.id]);
    if (!envio) return res.status(404).json({ error: 'Envío no encontrado' });
    const historial = await db.asyncAll(`
      SELECT h.*, es.nombre as estado_nombre, u.nombre as usuario_nombre
      FROM historial_estados h
      JOIN estados es ON h.id_estado = es.id_estado
      LEFT JOIN usuarios u ON h.id_usuario = u.id_usuario
      WHERE h.id_envio = ? ORDER BY h.fecha_hora ASC
    `, [envio.id_envio]);
    res.json({ envio, historial });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

async function eliminarEnvio(req, res) {
  try {
    const envio = await db.asyncGet('SELECT id_envio FROM envios WHERE id_envio = ?', [req.params.id]);
    if (!envio) return res.status(404).json({ error: 'Envío no encontrado' });
    await db.asyncRun('DELETE FROM historial_estados WHERE id_envio = ?', [req.params.id]);
    await db.asyncRun('DELETE FROM envios WHERE id_envio = ?', [req.params.id]);
    res.json({ mensaje: 'Envío eliminado' });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

module.exports = { listarEnvios, rastrearEnvio, registrarEnvio, actualizarEstado, obtenerEnvio, eliminarEnvio };
