const mongoose = require('mongoose');

const optionSchema = new mongoose.Schema({
  label: { type: String, required: true, enum: ['A','B','C','D'] },
  text:  { type: String, required: true, trim: true },
}, { _id: false });

const questionSchema = new mongoose.Schema({
  chapterName: {
    type: String, required: true, trim: true, index: true,
  },
  moduleId: {
    type: String, required: true,
    enum: ['aptitude','dsa','cs-fundamentals'],
    default: 'aptitude',
  },
  questionText: { type: String, required: true, trim: true },
  options: {
    type: [optionSchema],
    validate: {
      validator: arr => arr.length === 4,
      message: 'Each question must have exactly 4 options',
    },
  },
  correctAnswer: {
    type: String, required: true, enum: ['A','B','C','D'],
    // NEVER returned to client during active test
  },
  explanation: { type: String, required: true, trim: true },
  difficulty:  { type: String, required: true, enum: ['easy','medium','hard'], default: 'medium' },
  isActive:    { type: Boolean, default: true, index: true },
  usageCount:  { type: Number, default: 0 },
}, { timestamps: true });

// Used by test generator — most important index
questionSchema.index({ chapterName: 1, isActive: 1 });
questionSchema.index({ chapterName: 1, difficulty: 1, isActive: 1 });

module.exports = mongoose.model('Question', questionSchema);
