const mongoose = require('mongoose');

const adminSignupLockSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

module.exports = mongoose.model('AdminSignupLock', adminSignupLockSchema);
