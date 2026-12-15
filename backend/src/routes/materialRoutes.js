const express = require('express');
const router = express.Router();
const materialController = require('../controllers/materialController');
const { verifyToken, checkRole } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/waiting', materialController.getWaitingMaterials);
router.post('/:spk_id/ready', checkRole(['admin_produksi', 'owner']), materialController.markMaterialReady);

module.exports = router;
