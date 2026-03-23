const router     = require('express').Router();
const controller = require('../controllers/auth.controller');
const protect    = require('../middleware/auth.middleware');

router.post('/login',  controller.login);
router.post('/logout', protect, controller.logout);
router.get('/me',      protect, controller.me);

module.exports = router;
