const express = require('express');
const router = express.Router();
const materialController = require('../controllers/materialController');
const { verifyToken, checkRole } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/waiting', checkRole(['engineering', 'owner']), materialController.getWaitingMaterials);
router.post('/:spk_id/ready', checkRole(['engineering', 'owner']), materialController.markMaterialReady);
router.post('/:spk_id/ordered', checkRole(['engineering', 'owner']), materialController.markMaterialOrdered);
router.put('/proses/:routing_id', checkRole(['engineering', 'owner']), materialController.setMaterialProses);

module.exports = router;
