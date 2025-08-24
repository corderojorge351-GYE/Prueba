const router = require('express').Router();
const { verifyToken, requireRole } = require('../middlewares/auth');
const { listUsers } = require('../controllers/users.controller');

// Solo uso de  admins
router.get('/', verifyToken, requireRole('admin'), listUsers);

module.exports = router;
