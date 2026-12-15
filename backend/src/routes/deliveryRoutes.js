const express = require('express');
const router = express.Router();
const c = require('../controllers/deliveryController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

const write = [authenticateToken, authorizeRoles('admin_produksi', 'owner', 'supervisor')];
router.get('/ready', authenticateToken, c.getReady);
router.get('/in-transit', authenticateToken, c.getInTransit);
router.get('/history', authenticateToken, c.getHistory);
router.post('/create', ...write, c.create);
router.post('/close', ...write, c.close);
module.exports = router;
