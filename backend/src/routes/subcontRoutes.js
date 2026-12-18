const express = require('express');
const router = express.Router();
const c = require('../controllers/subcontController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

const write = [authenticateToken, authorizeRoles('admin_produksi', 'owner')];
router.get('/waiting', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'engineering'), c.getWaiting);
router.get('/active', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'engineering'), c.getActive);
router.get('/history', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'engineering'), c.getHistory);
router.post('/send', ...write, c.send);
router.post('/receive', ...write, c.receive);
module.exports = router;
