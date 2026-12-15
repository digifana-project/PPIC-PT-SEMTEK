const express = require('express');
const router = express.Router();
const mesinController = require('../controllers/mesinController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

router.use(authenticateToken);
router.use(authorizeRoles('admin_produksi', 'owner', 'engineering'));

router.get('/', mesinController.getAllMesin);
router.post('/', mesinController.createMesin);
router.put('/:id', mesinController.updateMesin);
router.delete('/:id', mesinController.deleteMesin);

module.exports = router;
