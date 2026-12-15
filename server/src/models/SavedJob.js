const mongoose = require('mongoose');

const savedJobSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: 'JobListing', required: true },
  },
  { timestamps: true }
);

savedJobSchema.index({ owner: 1, listing: 1 }, { unique: true });

module.exports = mongoose.model('SavedJob', savedJobSchema);
