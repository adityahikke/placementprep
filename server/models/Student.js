const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const chapterStatSchema = new mongoose.Schema({
  chapterName:  { type: String, required: true },
  attempts:     { type: Number, default: 0 },
  highestScore: { type: Number, default: 0, min: 0, max: 10 },
  lastScore:    { type: Number, default: 0 },
  totalScore:   { type: Number, default: 0 },
  fastestTime:  { type: Number, default: null },
}, { _id: false });

const rankHistorySchema = new mongoose.Schema({
  chapterName: { type: String, required: true },
  rank:        { type: Number, required: true },
  score:       { type: Number, required: true },
  recordedAt:  { type: Date, default: Date.now },
}, { _id: false });

const studentSchema = new mongoose.Schema({
  studentId: {
    type: String, required: true, unique: true,
    uppercase: true, trim: true,
  },
  password: {
    type: String, required: true, minlength: 6, select: false,
  },
  name:   { type: String, required: true, trim: true },
  email:  { type: String, required: true, unique: true, lowercase: true, trim: true },
  branch: {
    type: String, required: true,
    enum: ['CSE','ECE','EEE','MECH','CIVIL','IT','OTHER'],
  },
  year:         { type: Number, required: true, enum: [1,2,3,4] },
  isFirstLogin: { type: Boolean, default: true },

  aptitude: {
    totalTestsAttempted: { type: Number, default: 0 },
    overallHighestScore: { type: Number, default: 0 },
    overallAverageScore: { type: Number, default: 0 },
    chapterStats:        { type: [chapterStatSchema], default: [] },
  },

  rankHistory: { type: [rankHistorySchema], default: [] },

}, { timestamps: true });

// ── Hash password ────────────────────────────────────────
studentSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// ── Compare password ─────────────────────────────────────
studentSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// ── Update chapter stats after test submission ───────────
studentSchema.methods.updateAptitudeStats = function (chapterName, score, timeTaken) {
  let ch = this.aptitude.chapterStats.find(c => c.chapterName === chapterName);

  if (!ch) {
    this.aptitude.chapterStats.push({
      chapterName, attempts: 1,
      highestScore: score, lastScore: score,
      totalScore: score, fastestTime: timeTaken,
    });
  } else {
    ch.attempts   += 1;
    ch.lastScore   = score;
    ch.totalScore += score;
    if (score > ch.highestScore) ch.highestScore = score;
    if (ch.fastestTime === null || timeTaken < ch.fastestTime) ch.fastestTime = timeTaken;
  }

  this.aptitude.totalTestsAttempted += 1;

  const stats   = this.aptitude.chapterStats;
  const allBest = stats.map(c => c.highestScore);
  const totSum  = stats.reduce((s, c) => s + c.totalScore, 0);
  const totAtt  = stats.reduce((s, c) => s + c.attempts, 0);

  this.aptitude.overallHighestScore = Math.max(...allBest);
  this.aptitude.overallAverageScore = totAtt > 0 ? +((totSum / totAtt).toFixed(2)) : 0;
};

studentSchema.index({ studentId: 1 });
studentSchema.index({ email: 1 });
studentSchema.index({ 'aptitude.overallHighestScore': -1 });

module.exports = mongoose.model('Student', studentSchema);
