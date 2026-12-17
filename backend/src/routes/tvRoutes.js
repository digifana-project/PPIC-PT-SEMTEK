const express = require('express');
const router = express.Router();
const c = require('../controllers/tvController');

const { authenticateToken, checkRole } = require('../middlewares/auth');

// TV wajib login; role sesuai menu: owner, admin_produksi, engineering.
router.get('/workshop', authenticateToken, checkRole(['owner', 'admin_produksi', 'engineering']), c.getWorkshop);
module.exports = router;
