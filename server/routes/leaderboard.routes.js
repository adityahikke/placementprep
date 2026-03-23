const router     = require('express').Router();
const controller = require('../controllers/leaderboard.controller');
const protect    = require('../middleware/auth.middleware');

router.get('/aptitude',         protect, controller.getOverall);
router.get('/chapter/:chapterKey', protect, controller.getChapter);
router.get('/my-rank',          protect, controller.myRank);

module.exports = router;
