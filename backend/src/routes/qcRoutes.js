const express = require('express');
const router = express.Router();
const c = require('../controllers/qcController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

router.get('/waiting', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'engineering'), c.getWaiting);
router.get('/history', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'engineering'), c.getHistory);
router.post('/inspect', authenticateToken, authorizeRoles('engineering', 'owner'), c.inspect);
module.exports = router;
