const express = require('express');
const router = express.Router();
const {
  getAllCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} = require('../controllers/customerController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

router.get('/', authenticateToken, getAllCustomers);
router.get('/:id', authenticateToken, getCustomerById);

router.post('/', authenticateToken, authorizeRoles('owner', 'engineering', 'admin_produksi'), createCustomer);
router.put('/:id', authenticateToken, authorizeRoles('owner', 'engineering', 'admin_produksi'), updateCustomer);
router.delete('/:id', authenticateToken, authorizeRoles('owner', 'admin_produksi'), deleteCustomer);

module.exports = router;
