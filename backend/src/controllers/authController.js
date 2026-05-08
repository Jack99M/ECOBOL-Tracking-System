const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'ecobol_secret_2024';

async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email y contraseña requeridos' });
    const user = await db.asyncGet('SELECT * FROM usuarios WHERE email = ? AND activo = 1', [email]);
    if (!user || !bcrypt.compareSync(password, user.password_hash))
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    const token = jwt.sign(
      { id_usuario: user.id_usuario, nombre: user.nombre, rol: user.rol, id_sucursal: user.id_sucursal },
      JWT_SECRET, { expiresIn: '8h' }
    );
    res.json({ token, usuario: { id: user.id_usuario, nombre: user.nombre, email: user.email, rol: user.rol } });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

async function getProfile(req, res) {
  try {
    const user = await db.asyncGet(
      'SELECT id_usuario, nombre, email, rol, id_sucursal, fecha_creacion FROM usuarios WHERE id_usuario = ?',
      [req.user.id_usuario]
    );
    res.json(user);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

module.exports = { login, getProfile };
