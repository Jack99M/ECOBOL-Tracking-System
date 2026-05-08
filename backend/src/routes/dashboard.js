const router = require('express').Router();
const { authMiddleware } = require('../middleware/auth');
const { getStats, getReporte } = require('../controllers/dashboardController');

router.get('/stats', authMiddleware, getStats);
router.get('/reporte', authMiddleware, getReporte);

module.exports = router;
