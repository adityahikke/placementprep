const mongoose = require('mongoose');

// Active test session — created on Generate, deleted after submission or TTL
const testSnapshotSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Student',
    required: true, index: true,
  },
  chapterName: { type: String, required: true },
  moduleId: {
    type: String, required: true,
    enum: ['aptitude','dsa','cs-fundamentals'], default: 'aptitude',
  },
  questionIds: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
    validate: { validator: arr => arr.length === 10, message: 'Must have exactly 10 questions' },
  },
  timeLimitSeconds: { type: Number, default: 300 },
  status: {
    type: String,
    enum: ['pending','in-progress','submitted','expired'],
    default: 'pending',
  },
  generatedAt:  { type: Date, default: Date.now },
  expiresAt:    { type: Date, required: true },
  submittedAt:  { type: Date, default: null },
  attemptId:    { type: mongoose.Schema.Types.ObjectId, ref: 'TestAttempt', default: null },
}, { timestamps: true });

// TTL — auto-delete snapshots 24 h after creation
testSnapshotSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400 });

// Prevent duplicate active tests per student+chapter
testSnapshotSchema.index(
  { studentId: 1, chapterName: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['pending','in-progress'] } },
  }
);

module.exports = mongoose.model('TestSnapshot', testSnapshotSchema);
