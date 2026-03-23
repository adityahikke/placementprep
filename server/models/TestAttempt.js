const mongoose = require('mongoose');

const answerSlotSchema = new mongoose.Schema({
  questionId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  questionText:   { type: String, required: true },
  options: [{
    label: { type: String, enum: ['A','B','C','D'] },
    text:  String,
    _id:   false,
  }],
  selectedAnswer: { type: String, enum: ['A','B','C','D', null], default: null },
  correctAnswer:  { type: String, enum: ['A','B','C','D'], required: true },
  explanation:    { type: String },
  isCorrect:      { type: Boolean, required: true },
}, { _id: false });

const testAttemptSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Student',
    required: true, index: true,
  },
  studentRef: {
    studentIdStr: String,
    name:         String,
  },
  chapterName: { type: String, required: true, index: true },
  moduleId: {
    type: String, required: true,
    enum: ['aptitude','dsa','cs-fundamentals'], default: 'aptitude',
  },
  answers: {
    type: [answerSlotSchema],
    validate: { validator: arr => arr.length === 10, message: 'Must have 10 answers' },
  },
  score:         { type: Number, required: true, min: 0, max: 10 },
  totalQuestions:{ type: Number, default: 10 },
  correctCount:  { type: Number, required: true },
  wrongCount:    { type: Number, required: true },
  skippedCount:  { type: Number, required: true },

  timeTakenSeconds: { type: Number, required: true, min: 1, max: 300 },
  timeLimitSeconds: { type: Number, default: 300 },

  status:       { type: String, enum: ['completed','expired'], default: 'completed' },
  attemptDate:  { type: Date, default: Date.now },
  testSnapshotId: { type: mongoose.Schema.Types.ObjectId, ref: 'TestSnapshot' },

}, { timestamps: true });

// History page: student's attempts sorted by date
testAttemptSchema.index({ studentId: 1, chapterName: 1, attemptDate: -1 });
// Chapter leaderboard: best score then fastest time
testAttemptSchema.index({ chapterName: 1, score: -1, timeTakenSeconds: 1 });
// Overall leaderboard
testAttemptSchema.index({ moduleId: 1, score: -1, timeTakenSeconds: 1 });

module.exports = mongoose.model('TestAttempt', testAttemptSchema);
