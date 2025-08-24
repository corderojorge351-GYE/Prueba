const router = require('express').Router();
const { verifyToken } = require('../middlewares/auth'); 
const { register, login } = require('../controllers/auth.controller');

// Rutas existentes
router.post('/register', register);
router.post('/login', login);

router.get('/me', verifyToken, (req, res) => {
  return res.json({ me: req.user }); 
});

module.exports = router;
