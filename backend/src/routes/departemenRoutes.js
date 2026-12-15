const express = require('express');
const router = express.Router();
const {
  getAllDepartemen,
  getDepartemenById,
  createDepartemen,
  updateDepartemen,
  deleteDepartemen,
} = require('../controllers/departemenController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

// All authenticated users can view departments
router.get('/', authenticateToken, getAllDepartemen);
router.get('/:id', authenticateToken, getDepartemenById);

// Only owner / admin_produksi can manage master departemen
router.post('/', authenticateToken, authorizeRoles('owner', 'admin_produksi'), createDepartemen);
router.put('/:id', authenticateToken, authorizeRoles('owner', 'admin_produksi'), updateDepartemen);
router.delete('/:id', authenticateToken, authorizeRoles('owner', 'admin_produksi'), deleteDepartemen);

module.exports = router;
