const router = require('express').Router();
const { authMiddleware, adminOnly } = require('../middleware/auth');
const { listarSucursales, obtenerSucursal, crearSucursal, actualizarSucursal, listarEstados } = require('../controllers/sucursalesController');

router.get('/', listarSucursales);
router.get('/estados', listarEstados);
router.get('/:id', obtenerSucursal);
router.post('/', authMiddleware, adminOnly, crearSucursal);
router.put('/:id', authMiddleware, adminOnly, actualizarSucursal);

module.exports = router;
