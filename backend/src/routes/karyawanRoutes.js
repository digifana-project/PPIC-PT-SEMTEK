const express = require('express');
const router = express.Router();
const karyawanController = require('../controllers/karyawanController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

router.get('/', authenticateToken, karyawanController.getKaryawan);
router.post('/', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'admin_system'), karyawanController.createKaryawan);
router.put('/:id', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'admin_system'), karyawanController.updateKaryawan);
router.delete('/:id', authenticateToken, authorizeRoles('owner', 'admin_produksi', 'admin_system'), karyawanController.deleteKaryawan);

module.exports = router;
