const express = require('express');
const router = express.Router();
const c = require('../controllers/tvController');

const { authenticateToken, requireRole } = require('../middlewares/auth');

// TV wajib login; role sesuai menu: owner, admin_produksi, supervisor.
router.get('/workshop', authenticateToken, requireRole(['owner', 'admin_produksi', 'supervisor']), c.getWorkshop);
module.exports = router;
