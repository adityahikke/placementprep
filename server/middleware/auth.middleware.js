const jwt     = require('jsonwebtoken');
const Student = require('../models/Student');

module.exports = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token — please log in' });
    }

    const token = authHeader.split(' ')[1];

    // Verify
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach student to request
    const student = await Student.findById(decoded._id).select('-password');
    if (!student) {
      return res.status(401).json({ message: 'Student not found' });
    }

    req.student = student;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token — please log in again' });
  }
};
