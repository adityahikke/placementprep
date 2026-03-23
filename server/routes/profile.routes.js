const router     = require('express').Router();
const controller = require('../controllers/profile.controller');
const protect    = require('../middleware/auth.middleware');

router.get('/',  protect, controller.getProfile);
router.put('/',  protect, controller.updateProfile);

module.exports = router;
