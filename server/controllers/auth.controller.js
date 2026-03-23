const jwt     = require('jsonwebtoken');
const Student = require('../models/Student');

// ── POST /api/auth/login ─────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { studentId, password } = req.body;

    if (!studentId || !password) {
      return res.status(400).json({ message: 'Student ID and password are required' });
    }

    // Find student — explicitly select password (it has select:false)
    const student = await Student.findOne({ studentId: studentId.toUpperCase() })
                                  .select('+password');

    if (!student) {
      return res.status(401).json({ message: 'Invalid Student ID or password' });
    }

    // Compare password
    const isMatch = await student.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid Student ID or password' });
    }

    // Sign JWT
    const token = jwt.sign(
      { _id: student._id, studentId: student.studentId },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    // If first login, mark it done
    if (student.isFirstLogin) {
      student.isFirstLogin = false;
      await student.save();
    }

    res.json({
      token,
      student: {
        _id:       student._id,
        studentId: student.studentId,
        name:      student.name,
        email:     student.email,
        branch:    student.branch,
        year:      student.year,
      },
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error during login' });
  }
};

// ── GET /api/auth/me ─────────────────────────────────────
exports.me = async (req, res) => {
  res.json({ student: req.student });
};

// ── POST /api/auth/logout ────────────────────────────────
exports.logout = (req, res) => {
  // JWT is stateless — client just discards token
  res.json({ message: 'Logged out successfully' });
};
