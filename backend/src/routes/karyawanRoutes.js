const express = require('express');
const router = express.Router();
const karyawanController = require('../controllers/karyawanController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

router.get('/', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'engineering'), karyawanController.getKaryawan);
router.post('/', authenticateToken, authorizeRoles('owner', 'admin_produksi'), karyawanController.createKaryawan);
router.put('/:id', authenticateToken, authorizeRoles('owner', 'admin_produksi'), karyawanController.updateKaryawan);
router.delete('/:id', authenticateToken, authorizeRoles('owner', 'admin_produksi'), karyawanController.deleteKaryawan);

module.exports = router;
