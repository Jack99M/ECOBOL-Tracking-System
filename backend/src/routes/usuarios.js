const router = require('express').Router();
const { authMiddleware, adminOnly } = require('../middleware/auth');
const { listarUsuarios, crearUsuario, actualizarUsuario } = require('../controllers/usuariosController');

router.get('/', authMiddleware, adminOnly, listarUsuarios);
router.post('/', authMiddleware, adminOnly, crearUsuario);
router.put('/:id', authMiddleware, adminOnly, actualizarUsuario);

module.exports = router;
