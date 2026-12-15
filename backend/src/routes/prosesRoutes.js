const express = require('express');
const router = express.Router();
const {
  getAllProses,
  getProsesById,
  createProses,
  updateProses,
  deleteProses,
} = require('../controllers/prosesController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

router.get('/', authenticateToken, getAllProses);
router.get('/:id', authenticateToken, getProsesById);

// Owner, admin_produksi, and engineering can configure master proses
router.post('/', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'engineering'), createProses);
router.put('/:id', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'engineering'), updateProses);
router.delete('/:id', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'engineering'), deleteProses);

module.exports = router;
