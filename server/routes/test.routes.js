const router     = require('express').Router();
const controller = require('../controllers/test.controller');
const protect    = require('../middleware/auth.middleware');

// All test routes require login
router.post('/generate',              protect, controller.generateTest);
router.post('/:testId/submit',        protect, controller.submitTest);
router.get('/history',                protect, controller.getHistory);
router.get('/attempt/:attemptId',     protect, controller.getAttempt);

module.exports = router;
