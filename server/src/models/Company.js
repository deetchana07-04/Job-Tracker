const mongoose = require('mongoose');
const { URL } = require('url');

function validWebUrl(value) {
  if (!value) return true;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    nameKey: { type: String, required: true, unique: true, lowercase: true, trim: true },
    logoUrl: {
      type: String,
      trim: true,
      maxlength: 500,
      validate: { validator: validWebUrl, message: 'Logo URL must use HTTP or HTTPS' },
      default: '',
    },
    website: {
      type: String,
      trim: true,
      maxlength: 500,
      validate: { validator: validWebUrl, message: 'Website must use HTTP or HTTPS' },
      default: '',
    },
    description: { type: String, trim: true, maxlength: 3000, default: '' },
    industry: { type: String, trim: true, maxlength: 100, default: '' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Company', companySchema);
