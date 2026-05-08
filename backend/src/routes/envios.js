const router = require('express').Router();
const { authMiddleware, adminOnly } = require('../middleware/auth');
const { listarEnvios, rastrearEnvio, registrarEnvio, actualizarEstado, obtenerEnvio, eliminarEnvio } = require('../controllers/enviosController');

router.get('/rastrear/:codigo', rastrearEnvio);                          // público
router.get('/', authMiddleware, listarEnvios);                           // empleado/admin
router.get('/:id', authMiddleware, obtenerEnvio);                        // empleado/admin
router.post('/', authMiddleware, registrarEnvio);                        // empleado/admin
router.put('/:id/estado', authMiddleware, actualizarEstado);             // empleado/admin
router.delete('/:id', authMiddleware, adminOnly, eliminarEnvio);         // solo admin

module.exports = router;
