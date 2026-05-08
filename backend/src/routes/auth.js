const router = require('express').Router();
const { login, getProfile } = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');

router.post('/login', login);
router.get('/perfil', authMiddleware, getProfile);

module.exports = router;
