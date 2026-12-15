const mongoose = require('mongoose');

const savedQuestionSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    questionId: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

savedQuestionSchema.index({ owner: 1, questionId: 1 }, { unique: true });

module.exports = mongoose.model('SavedQuestion', savedQuestionSchema);
