const Chapter = require('../models/Chapter');

// ── GET /api/aptitude/chapters ───────────────────────────
exports.getChapters = async (req, res) => {
  try {
    const chapters = await Chapter.find({ moduleId: 'aptitude', isActive: true })
      .sort({ displayOrder: 1 })
      .select('-conceptContent -solvedExamples'); // lighter response for list view

    res.json({ chapters });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch chapters' });
  }
};

// ── GET /api/aptitude/chapters/:chapterKey ───────────────
exports.getChapter = async (req, res) => {
  try {
    const chapter = await Chapter.findOne({
      chapterKey: req.params.chapterKey,
      isActive: true,
    });

    if (!chapter) {
      return res.status(404).json({ message: 'Chapter not found' });
    }

    res.json({ chapter });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch chapter' });
  }
};
