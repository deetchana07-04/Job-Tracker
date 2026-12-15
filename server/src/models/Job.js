const mongoose = require('mongoose');

const STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Assessment',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Offer Received',
  'Wishlist',
  'Interview',
  'Offer',
];

const timelineSchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const jobSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: [true, 'Company is required'], trim: true, maxlength: 100 },
    role: { type: String, required: [true, 'Role is required'], trim: true, maxlength: 100 },
    status: { type: String, enum: { values: STATUSES, message: 'Invalid status' }, default: 'Applied' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    salary: { type: Number, min: [0, 'Salary cannot be negative'], default: null },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    experienceLevel: { type: String, trim: true, maxlength: 50, default: '' },
    jobType: { type: String, trim: true, maxlength: 50, default: '' },
    workMode: { type: String, trim: true, maxlength: 50, default: '' },
    skills: [{ type: String, trim: true, maxlength: 80 }],
    eligibility: { type: String, trim: true, maxlength: 1000, default: '' },
    followUpDate: { type: Date, default: null },
    sourceListing: { type: mongoose.Schema.Types.ObjectId, ref: 'JobListing', default: null },
    timeline: { type: [timelineSchema], default: [] },
    link: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => !v || /^https?:\/\/.+/i.test(v),
        message: 'Link must start with http:// or https://',
      },
    },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    appliedDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Job', jobSchema);
module.exports.STATUSES = STATUSES;
