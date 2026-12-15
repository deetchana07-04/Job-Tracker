const mongoose = require('mongoose');

const ROUNDS = ['Technical', 'HR', 'Coding', 'Managerial'];

const interviewSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    application: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', default: null },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, required: true, trim: true, maxlength: 120 },
    round: { type: String, enum: ROUNDS, required: true },
    scheduledAt: { type: Date, required: true },
    location: { type: String, trim: true, maxlength: 300, default: '' },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
    reminderAt: { type: Date, default: null },
    outcome: { type: String, enum: ['Pending', 'Passed', 'Did Not Pass', 'Rescheduled'], default: 'Pending' },
    performanceScore: { type: Number, min: 0, max: 100, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Interview', interviewSchema);
module.exports.ROUNDS = ROUNDS;
