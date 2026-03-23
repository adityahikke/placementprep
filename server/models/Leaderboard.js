const mongoose = require('mongoose');

const rankEntrySchema = new mongoose.Schema({
  rank:          { type: Number, required: true },
  studentId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  studentIdStr:  { type: String, required: true },
  studentName:   { type: String, required: true },
  branch:        String,
  year:          Number,
  highestScore:  { type: Number, required: true, min: 0, max: 10 },
  fastestTime:   { type: Number, required: true },
  attempts:      { type: Number, default: 1 },
  attemptId:     { type: mongoose.Schema.Types.ObjectId, ref: 'TestAttempt' },
}, { _id: false });

const leaderboardSchema = new mongoose.Schema({
  scope: {
    type: String, required: true,
    enum: ['chapter','aptitude-overall'],
  },
  chapterName: { type: String, default: null },
  moduleId: {
    type: String, enum: ['aptitude','dsa','cs-fundamentals'],
    default: 'aptitude',
  },
  rankings:      { type: [rankEntrySchema], default: [] },
  lastUpdatedAt: { type: Date, default: Date.now },
}, { timestamps: true });

// One leaderboard document per scope+chapter
leaderboardSchema.index({ scope: 1, chapterName: 1 }, { unique: true });

// ── Static: upsert student entry after test submission ───
leaderboardSchema.statics.updateEntry = async function ({
  scope, chapterName, moduleId,
  studentId, studentIdStr, studentName, branch, year,
  score, timeTaken, attempts, attemptId,
}) {
  let board = await this.findOne({ scope, chapterName: chapterName || null });
  if (!board) {
    board = new this({ scope, chapterName, moduleId, rankings: [] });
  }

  const idx = board.rankings.findIndex(r => r.studentId.toString() === studentId.toString());

  if (idx === -1) {
    board.rankings.push({
      rank: 0, studentId, studentIdStr, studentName,
      branch, year, highestScore: score,
      fastestTime: timeTaken, attempts, attemptId,
    });
  } else {
    const e = board.rankings[idx];
    e.attempts = attempts;
    const isBetter =
      score > e.highestScore ||
      (score === e.highestScore && timeTaken < e.fastestTime);
    if (isBetter) {
      e.highestScore = score;
      e.fastestTime  = timeTaken;
      e.attemptId    = attemptId;
    }
  }

  // Re-sort: highest score → fastest time
  board.rankings.sort((a, b) =>
    b.highestScore !== a.highestScore
      ? b.highestScore - a.highestScore
      : a.fastestTime - b.fastestTime
  );

  // Reassign ranks
  board.rankings.forEach((e, i) => { e.rank = i + 1; });
  board.lastUpdatedAt = new Date();

  await board.save();
  return board;
};

module.exports = mongoose.model('Leaderboard', leaderboardSchema);
