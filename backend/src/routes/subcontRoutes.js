const express = require('express');
const router = express.Router();
const c = require('../controllers/subcontController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

const write = [authenticateToken, authorizeRoles('admin_produksi', 'owner', 'supervisor')];
router.get('/waiting', authenticateToken, c.getWaiting);
router.get('/active', authenticateToken, c.getActive);
router.get('/history', authenticateToken, c.getHistory);
router.post('/send', ...write, c.send);
router.post('/receive', ...write, c.receive);
module.exports = router;
