const router     = require('express').Router();
const controller = require('../controllers/aptitude.controller');
const protect    = require('../middleware/auth.middleware');

router.get('/chapters',          protect, controller.getChapters);
router.get('/chapters/:chapterKey', protect, controller.getChapter);

module.exports = router;
