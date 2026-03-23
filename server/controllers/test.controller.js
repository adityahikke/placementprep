const Student      = require('../models/Student');
const Question     = require('../models/Question');
const TestSnapshot = require('../models/TestSnapshot');
const TestAttempt  = require('../models/TestAttempt');
const Leaderboard  = require('../models/Leaderboard');

// ══════════════════════════════════════════════════════════
//  POST /api/test/generate
//  Body: { chapterName }
// ══════════════════════════════════════════════════════════
exports.generateTest = async (req, res) => {
  try {
    const { chapterName } = req.body;
    const studentId       = req.student._id;

    if (!chapterName) {
      return res.status(400).json({ message: 'chapterName is required' });
    }

    // ── Guard: block duplicate active test ─────────────
    const existing = await TestSnapshot.findOne({
      studentId,
      chapterName,
      status: { $in: ['pending', 'in-progress'] },
    });

    if (existing) {
      // Re-fetch questions without answers and return
      const questions = await Question.find(
        { _id: { $in: existing.questionIds } },
        { correctAnswer: 0, explanation: 0 }
      ).lean();

      return res.json({
        test: {
          testId:           existing._id,
          chapterName:      existing.chapterName,
          timeLimitSeconds: existing.timeLimitSeconds,
          expiresAt:        existing.expiresAt,
          questions,
        },
        isExisting: true,
      });
    }

    // ── Randomly pick 10 questions ──────────────────────
    //
    //  $sample performs reservoir sampling server-side.
    //  $project strips correctAnswer + explanation so they
    //  NEVER leave the server during an active test.
    //
    const questions = await Question.aggregate([
      { $match:   { chapterName, isActive: true } },
      { $sample:  { size: 10 } },
      { $project: { correctAnswer: 0, explanation: 0 } },
    ]);

    if (questions.length < 10) {
      return res.status(400).json({
        message: `Not enough questions for "${chapterName}". ` +
                 `Found ${questions.length}, need 10. Please run the seed script.`,
      });
    }

    // ── Create snapshot ────────────────────────────────
    const now       = new Date();
    const expiresAt = new Date(now.getTime() + 300 * 1000); // 5 minutes

    const snapshot = await TestSnapshot.create({
      studentId,
      chapterName,
      moduleId:         'aptitude',
      questionIds:      questions.map(q => q._id),
      timeLimitSeconds: 300,
      status:           'in-progress',
      generatedAt:      now,
      expiresAt,
    });

    // Track usage — fire and forget
    Question.updateMany(
      { _id: { $in: questions.map(q => q._id) } },
      { $inc: { usageCount: 1 } }
    ).catch(() => {});

    res.json({
      test: {
        testId:           snapshot._id,
        chapterName,
        timeLimitSeconds: 300,
        expiresAt,
        questions,          // correctAnswer & explanation stripped
      },
      isExisting: false,
    });

  } catch (err) {
    console.error('Generate test error:', err);
    res.status(500).json({ message: 'Failed to generate test' });
  }
};

// ══════════════════════════════════════════════════════════
//  POST /api/test/:testId/submit
//  Body: { answers: [{questionId, selectedAnswer}], timeTakenSeconds }
// ══════════════════════════════════════════════════════════
exports.submitTest = async (req, res) => {
  try {
    const { testId }                    = req.params;
    const { answers, timeTakenSeconds } = req.body;
    const student                       = req.student;

    // ── Validate snapshot ──────────────────────────────
    const snapshot = await TestSnapshot.findOne({
      _id:       testId,
      studentId: student._id,
    });

    if (!snapshot) {
      return res.status(404).json({ message: 'Test not found' });
    }
    if (snapshot.status === 'submitted') {
      return res.status(400).json({ message: 'Test already submitted' });
    }

    const now         = new Date();
    const isExpired   = now > snapshot.expiresAt;
    const effectiveTime = isExpired
      ? snapshot.timeLimitSeconds
      : Math.min(timeTakenSeconds || 300, snapshot.timeLimitSeconds);

    // ── Fetch full questions WITH answers (server only) ─
    const fullQuestions = await Question.find({
      _id: { $in: snapshot.questionIds },
    }).select('questionText options correctAnswer explanation').lean();

    // Build lookup maps
    const qMap = {};
    fullQuestions.forEach(q => { qMap[q._id.toString()] = q; });

    const answerMap = {};
    (answers || []).forEach(a => {
      if (a.questionId) answerMap[a.questionId.toString()] = a.selectedAnswer || null;
    });

    // ── Score every question ───────────────────────────
    let correct = 0, wrong = 0, skipped = 0;

    const scoredAnswers = snapshot.questionIds.map(qId => {
      const q        = qMap[qId.toString()];
      if (!q) return null;

      const selected  = answerMap[qId.toString()] ?? null;
      const isCorrect = selected !== null && selected === q.correctAnswer;

      if (!selected)      skipped++;
      else if (isCorrect) correct++;
      else                wrong++;

      return {
        questionId:     q._id,
        questionText:   q.questionText,
        options:        q.options,
        selectedAnswer: selected,
        correctAnswer:  q.correctAnswer,   // safe to reveal now
        explanation:    q.explanation,
        isCorrect,
      };
    }).filter(Boolean);

    // ── Save attempt ───────────────────────────────────
    const attempt = await TestAttempt.create({
      studentId:        student._id,
      studentRef:       { studentIdStr: student.studentId, name: student.name },
      chapterName:      snapshot.chapterName,
      moduleId:         'aptitude',
      answers:          scoredAnswers,
      score:            correct,
      totalQuestions:   10,
      correctCount:     correct,
      wrongCount:       wrong,
      skippedCount:     skipped,
      timeTakenSeconds: effectiveTime,
      status:           isExpired ? 'expired' : 'completed',
      testSnapshotId:   snapshot._id,
    });

    // ── Mark snapshot submitted ────────────────────────
    snapshot.status      = 'submitted';
    snapshot.submittedAt = now;
    snapshot.attemptId   = attempt._id;
    await snapshot.save();

    // ── Update stats + leaderboard (async, non-blocking) ─
    updateStudentAndLeaderboard(student, snapshot.chapterName, correct, effectiveTime, attempt._id)
      .catch(err => console.error('Stats update error:', err.message));

    res.json({
      attemptId:    attempt._id,
      score:        correct,
      correctCount: correct,
      wrongCount:   wrong,
      skippedCount: skipped,
      timeTaken:    effectiveTime,
    });

  } catch (err) {
    console.error('Submit test error:', err);
    res.status(500).json({ message: 'Failed to submit test' });
  }
};

// ── Update student stats + leaderboard ──────────────────
async function updateStudentAndLeaderboard(student, chapterName, score, timeTaken, attemptId) {
  // Reload full student doc
  const fullStudent = await Student.findById(student._id);
  fullStudent.updateAptitudeStats(chapterName, score, timeTaken);
  await fullStudent.save();

  // Count total attempts for this student + chapter
  const totalAttempts = await TestAttempt.countDocuments({
    studentId: student._id,
    chapterName,
  });

  // Chapter leaderboard
  await Leaderboard.updateEntry({
    scope:        'chapter',
    chapterName,
    moduleId:     'aptitude',
    studentId:    student._id,
    studentIdStr: student.studentId,
    studentName:  student.name,
    branch:       student.branch,
    year:         student.year,
    score,
    timeTaken,
    attempts:     totalAttempts,
    attemptId,
  });

  // Overall leaderboard — sum of best scores across all chapters
  const bests = await TestAttempt.aggregate([
    { $match: { studentId: student._id, moduleId: 'aptitude' } },
    { $sort:  { score: -1, timeTakenSeconds: 1 } },
    { $group: {
        _id:       '$chapterName',
        bestScore: { $first: '$score' },
        bestTime:  { $first: '$timeTakenSeconds' },
    }},
  ]);

  const overallScore = bests.reduce((s, b) => s + b.bestScore, 0);
  const overallTime  = bests.reduce((s, b) => s + b.bestTime,  0);

  await Leaderboard.updateEntry({
    scope:        'aptitude-overall',
    chapterName:  null,
    moduleId:     'aptitude',
    studentId:    student._id,
    studentIdStr: student.studentId,
    studentName:  student.name,
    branch:       student.branch,
    year:         student.year,
    score:        overallScore,
    timeTaken:    overallTime,
    attempts:     totalAttempts,
    attemptId,
  });
}

// ══════════════════════════════════════════════════════════
//  GET /api/test/history
// ══════════════════════════════════════════════════════════
exports.getHistory = async (req, res) => {
  try {
    const attempts = await TestAttempt.find({ studentId: req.student._id })
      .sort({ attemptDate: -1 })
      .select('-answers')
      .limit(50)
      .lean();

    res.json({ attempts });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch test history' });
  }
};

// ══════════════════════════════════════════════════════════
//  GET /api/test/attempt/:attemptId
// ══════════════════════════════════════════════════════════
exports.getAttempt = async (req, res) => {
  try {
    const attempt = await TestAttempt.findOne({
      _id:       req.params.attemptId,
      studentId: req.student._id,
    }).lean();

    if (!attempt) {
      return res.status(404).json({ message: 'Attempt not found' });
    }

    res.json({ attempt });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch attempt' });
  }
};
