const mongoose = require('mongoose');
const { URL } = require('url');

const CAREER_STAGES = ['Student', 'Fresher', 'Experienced'];

const profileSchema = new mongoose.Schema(
  {
    phone: { type: String, trim: true, maxlength: 30 },
    profilePictureUrl: {
      type: String,
      trim: true,
      maxlength: 500,
      validate: {
        validator: (value) => {
          if (!value) return true;
          try {
            return ['http:', 'https:'].includes(new URL(value).protocol);
          } catch {
            return false;
          }
        },
        message: 'Profile picture URL must use HTTP or HTTPS',
      },
    },
    school: { type: String, trim: true, maxlength: 120 },
    degree: { type: String, trim: true, maxlength: 120 },
    department: { type: String, trim: true, maxlength: 120 },
    graduationYear: { type: Number, min: 1950, max: 2100 },
    cgpa: { type: Number, min: 0, max: 10 },
    percentage: { type: Number, min: 0, max: 100 },
    workExperience: { type: Number, min: 0, max: 60 },
    internshipExperience: { type: String, trim: true, maxlength: 1000 },
    skills: { type: String, trim: true, maxlength: 500 },
    yearsExperience: { type: Number, min: 0, max: 60 },
    targetRole: { type: String, trim: true, maxlength: 120 },
    softSkills: { type: String, trim: true, maxlength: 500 },
    projects: { type: String, trim: true, maxlength: 2000 },
    certifications: { type: String, trim: true, maxlength: 1000 },
    achievements: { type: String, trim: true, maxlength: 1000 },
    preferredRoles: { type: String, trim: true, maxlength: 500 },
    preferredLocations: { type: String, trim: true, maxlength: 500 },
    expectedSalary: { type: Number, min: 0 },
    noticePeriod: { type: String, trim: true, maxlength: 100 },
    preferredResume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', default: null },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      maxlength: 254,
    },
    careerStage: { type: String, enum: CAREER_STAGES, required: true },
    profile: { type: profileSchema, default: undefined },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    active: { type: Boolean, default: true },
    notificationPreferences: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
    },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
module.exports.CAREER_STAGES = CAREER_STAGES;
