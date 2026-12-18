const express = require('express');
const router = express.Router();
const c = require('../controllers/reportController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

router.get('/summary', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'engineering'), c.getSummary);
module.exports = router;
