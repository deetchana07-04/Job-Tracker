const mongoose = require('mongoose');

const EXPERIENCE_LEVELS = ['Student', 'Fresher', 'Experienced'];
const JOB_TYPES = ['Internship', 'Full-time', 'Part-time'];
const WORK_MODES = ['Remote', 'Hybrid', 'On-site'];

const jobListingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null },
    companyDetails: { type: String, trim: true, maxlength: 2000, default: '' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    salaryMin: { type: Number, min: 0, default: null },
    salaryMax: { type: Number, min: 0, default: null },
    experienceLevel: { type: String, enum: EXPERIENCE_LEVELS, required: true },
    jobType: { type: String, enum: JOB_TYPES, required: true },
    workMode: { type: String, enum: WORK_MODES, required: true },
    category: { type: String, required: true, trim: true, maxlength: 100 },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'JobCategory', default: null },
    requiredSkills: [{ type: String, trim: true, maxlength: 80 }],
    eligibility: {
      qualification: { type: String, trim: true, maxlength: 200, default: '' },
      minCgpa: { type: Number, min: 0, max: 10, default: null },
      minExperienceYears: { type: Number, min: 0, max: 60, default: null },
    },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    applicationDeadline: { type: Date, default: null },
    applicationUrl: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value) => /^https?:\/\/.+/i.test(value),
        message: 'Application link must start with http:// or https://',
      },
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    active: { type: Boolean, default: true },
    expired: { type: Boolean, default: false },
  },
  { timestamps: true }
);

jobListingSchema.index({ active: 1, experienceLevel: 1, category: 1, location: 1 });

module.exports = mongoose.model('JobListing', jobListingSchema);
module.exports.EXPERIENCE_LEVELS = EXPERIENCE_LEVELS;
module.exports.JOB_TYPES = JOB_TYPES;
module.exports.WORK_MODES = WORK_MODES;
