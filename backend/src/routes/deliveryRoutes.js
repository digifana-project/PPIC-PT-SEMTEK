const express = require('express');
const router = express.Router();
const c = require('../controllers/deliveryController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

const write = [authenticateToken, authorizeRoles('admin_produksi', 'owner')];
router.get('/ready', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'engineering'), c.getReady);
router.get('/in-transit', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'engineering'), c.getInTransit);
router.get('/history', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'engineering'), c.getHistory);
router.post('/create', ...write, c.create);
router.post('/close', ...write, c.close);
module.exports = router;
