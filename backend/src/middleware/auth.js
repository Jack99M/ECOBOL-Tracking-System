const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'ecobol_secret_2024';

function authMiddleware(req, res, next) {
  const header = req.headers['authorization'];
  if (!header) return res.status(401).json({ error: 'Token requerido' });
  const token = header.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token inválido' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token expirado o inválido' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.rol !== 'admin') return res.status(403).json({ error: 'Acceso solo para administradores' });
  next();
}

module.exports = { authMiddleware, adminOnly };
