const db = require('../../config/database');
const bcrypt = require('bcryptjs');

async function listarUsuarios(req, res) {
  try {
    const usuarios = await db.asyncAll(`
      SELECT u.id_usuario, u.nombre, u.email, u.rol, u.activo, u.fecha_creacion, s.ciudad as sucursal
      FROM usuarios u LEFT JOIN sucursales s ON u.id_sucursal = s.id_sucursal
    `);
    res.json(usuarios);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

async function crearUsuario(req, res) {
  try {
    const { nombre, email, password, rol, id_sucursal } = req.body;
    if (!nombre || !email || !password || !rol) return res.status(400).json({ error: 'Faltan campos obligatorios' });
    const existe = await db.asyncGet('SELECT id_usuario FROM usuarios WHERE email = ?', [email]);
    if (existe) return res.status(409).json({ error: 'El email ya está registrado' });
    const hash = bcrypt.hashSync(password, 10);
    const result = await db.asyncRun(
      'INSERT INTO usuarios (nombre, email, password_hash, rol, id_sucursal) VALUES (?,?,?,?,?)',
      [nombre, email, hash, rol, id_sucursal || null]
    );
    res.status(201).json({ mensaje: 'Usuario creado', id_usuario: result.lastID });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

async function actualizarUsuario(req, res) {
  try {
    const { nombre, rol, id_sucursal, activo } = req.body;
    await db.asyncRun(
      'UPDATE usuarios SET nombre = COALESCE(?, nombre), rol = COALESCE(?, rol), id_sucursal = COALESCE(?, id_sucursal), activo = COALESCE(?, activo) WHERE id_usuario = ?',
      [nombre ?? null, rol ?? null, id_sucursal ?? null, activo !== undefined ? activo : null, req.params.id]
    );
    res.json({ mensaje: 'Usuario actualizado' });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

module.exports = { listarUsuarios, crearUsuario, actualizarUsuario };
