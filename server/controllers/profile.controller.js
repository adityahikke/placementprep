const Student = require('../models/Student');

// ── GET /api/profile ─────────────────────────────────────
exports.getProfile = async (req, res) => {
  try {
    const student = await Student.findById(req.student._id).lean();
    res.json({ student });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch profile' });
  }
};

// ── PUT /api/profile ─────────────────────────────────────
exports.updateProfile = async (req, res) => {
  try {
    const { name, email, branch, year } = req.body;

    const student = await Student.findByIdAndUpdate(
      req.student._id,
      { name, email, branch, year },
      { new: true, runValidators: true }
    ).lean();

    res.json({ student });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Email already in use' });
    }
    res.status(500).json({ message: 'Failed to update profile' });
  }
};
