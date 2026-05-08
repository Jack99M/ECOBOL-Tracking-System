const db = require('../../config/database');

async function listarSucursales(req, res) {
  try { res.json(await db.asyncAll('SELECT * FROM sucursales')); }
  catch (err) { res.status(500).json({ error: err.message }); }
}

async function obtenerSucursal(req, res) {
  try {
    const s = await db.asyncGet('SELECT * FROM sucursales WHERE id_sucursal = ?', [req.params.id]);
    if (!s) return res.status(404).json({ error: 'Sucursal no encontrada' });
    res.json(s);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

async function crearSucursal(req, res) {
  try {
    const { nombre, ciudad, direccion, telefono } = req.body;
    if (!nombre || !ciudad || !direccion || !telefono) return res.status(400).json({ error: 'Todos los campos son obligatorios' });
    const result = await db.asyncRun('INSERT INTO sucursales (nombre, ciudad, direccion, telefono) VALUES (?,?,?,?)', [nombre, ciudad, direccion, telefono]);
    res.status(201).json({ mensaje: 'Sucursal creada', id_sucursal: result.lastID });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

async function actualizarSucursal(req, res) {
  try {
    const { nombre, ciudad, direccion, telefono } = req.body;
    await db.asyncRun(
      'UPDATE sucursales SET nombre = COALESCE(?,nombre), ciudad = COALESCE(?,ciudad), direccion = COALESCE(?,direccion), telefono = COALESCE(?,telefono) WHERE id_sucursal = ?',
      [nombre ?? null, ciudad ?? null, direccion ?? null, telefono ?? null, req.params.id]
    );
    res.json({ mensaje: 'Sucursal actualizada' });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

async function listarEstados(req, res) {
  try { res.json(await db.asyncAll('SELECT * FROM estados')); }
  catch (err) { res.status(500).json({ error: err.message }); }
}

module.exports = { listarSucursales, obtenerSucursal, crearSucursal, actualizarSucursal, listarEstados };
