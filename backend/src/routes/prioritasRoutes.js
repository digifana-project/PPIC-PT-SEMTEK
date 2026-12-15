const express = require('express');
const router = express.Router();
const { getAllPrioritas, createPrioritas } = require('../controllers/prioritasController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

router.get('/', authenticateToken, getAllPrioritas);
router.post('/', authenticateToken, authorizeRoles('owner', 'admin_produksi'), createPrioritas);

module.exports = router;
