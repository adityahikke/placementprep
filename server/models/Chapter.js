const mongoose = require('mongoose');

const solvedExampleSchema = new mongoose.Schema({
  order:       { type: Number, required: true },
  problem:     { type: String, required: true },
  solution:    { type: String, required: true },
  explanation: { type: String, required: true },
}, { _id: false });

const chapterSchema = new mongoose.Schema({
  moduleId: {
    type: String, required: true,
    enum: ['aptitude','dsa','cs-fundamentals'],
    default: 'aptitude',
  },
  chapterName: {
    type: String, required: true, unique: true, trim: true,
  },
  chapterKey: {
    type: String, required: true, unique: true, lowercase: true, trim: true,
  },
  displayOrder:   { type: Number, required: true },
  description:    { type: String, trim: true },
  conceptContent: { type: String, required: true },
  solvedExamples: {
    type: [solvedExampleSchema],
    validate: {
      validator: arr => arr.length === 5,
      message: 'Exactly 5 solved examples required per chapter',
    },
  },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

chapterSchema.index({ moduleId: 1, displayOrder: 1 });
chapterSchema.index({ chapterKey: 1 });

module.exports = mongoose.model('Chapter', chapterSchema);
