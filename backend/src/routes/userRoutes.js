const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

router.get('/', authenticateToken, getAllUsers);
router.get('/:id', authenticateToken, getUserById);

// Only Owner & Admin Produksi can manage users
router.post('/', authenticateToken, authorizeRoles('owner', 'admin_produksi'), createUser);
router.put('/:id', authenticateToken, authorizeRoles('owner', 'admin_produksi'), updateUser);
router.delete('/:id', authenticateToken, authorizeRoles('owner', 'admin_produksi'), deleteUser);

module.exports = router;
