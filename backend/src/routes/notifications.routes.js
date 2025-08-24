const router = require('express').Router();
const { verifyToken } = require('../middlewares/auth');
const { listRecent } = require('../controllers/notifications.controller');

// GET /api/notifications/recent?limit=10[&user_id=...]
router.get('/recent', verifyToken, listRecent);

module.exports = router;
