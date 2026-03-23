const Leaderboard  = require('../models/Leaderboard');
const TestAttempt  = require('../models/TestAttempt');

// ── GET /api/leaderboard/aptitude ────────────────────────
exports.getOverall = async (req, res) => {
  try {
    const board = await Leaderboard.findOne({ scope: 'aptitude-overall' }).lean();
    res.json({ leaderboard: board || { scope: 'aptitude-overall', rankings: [] } });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch leaderboard' });
  }
};

// ── GET /api/leaderboard/chapter/:chapterKey ─────────────
exports.getChapter = async (req, res) => {
  try {
    // chapterKey is slug; we need to find by chapterName
    // Try direct match first — frontend can pass either
    const { chapterKey } = req.params;
    const chapterName = chapterKey.split('-').map(
      w => w.charAt(0).toUpperCase() + w.slice(1)
    ).join(' ');

    const board = await Leaderboard.findOne({
      scope: 'chapter',
      chapterName: { $regex: new RegExp(chapterName, 'i') },
    }).lean();

    res.json({ leaderboard: board || { scope: 'chapter', chapterName, rankings: [] } });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch chapter leaderboard' });
  }
};

// ── GET /api/leaderboard/my-rank ─────────────────────────
exports.myRank = async (req, res) => {
  try {
    const studentId    = req.student._id;
    const studentIdStr = req.student.studentId;

    // Overall rank
    const overall = await Leaderboard.findOne({ scope: 'aptitude-overall' }).lean();
    const overallEntry = overall?.rankings?.find(r => r.studentIdStr === studentIdStr);

    // Chapter ranks
    const chapterBoards = await Leaderboard.find({ scope: 'chapter' }).lean();
    const chapterRanks  = {};
    chapterBoards.forEach(board => {
      const entry = board.rankings?.find(r => r.studentIdStr === studentIdStr);
      if (entry && board.chapterName) {
        // Convert chapterName to chapterKey
        const key = board.chapterName.toLowerCase().replace(/ /g, '-');
        chapterRanks[key] = entry.rank;
      }
    });

    res.json({
      overallRank:  overallEntry?.rank || null,
      chapterRanks,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch rank' });
  }
};
