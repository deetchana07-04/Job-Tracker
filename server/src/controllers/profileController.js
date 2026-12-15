const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Resume = require('../models/Resume');

const PROFILE_FIELDS = [
  'phone',
  'profilePictureUrl',
  'school',
  'degree',
  'department',
  'graduationYear',
  'cgpa',
  'percentage',
  'workExperience',
  'internshipExperience',
  'skills',
  'yearsExperience',
  'targetRole',
  'softSkills',
  'projects',
  'certifications',
  'achievements',
  'preferredRoles',
  'preferredLocations',
  'expectedSalary',
  'noticePeriod',
];

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    careerStage: user.careerStage || null,
    profile: user.profile ? user.profile.toObject() : {},
    notificationPreferences: user.notificationPreferences,
  };
}

exports.get = async (req, res) => {
  const user = await User.findById(req.auth.userId);
  if (!user) return res.status(401).json({ message: 'Please sign in again' });
  res.json(publicUser(user));
};

exports.update = async (req, res) => {
  const { name, profile } = req.body || {};
  const user = await User.findById(req.auth.userId);
  if (!user) return res.status(401).json({ message: 'Please sign in again' });

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      return res.status(400).json({ message: 'Name must be between 2 and 80 characters' });
    }
    user.name = name.trim();
  }
  if (profile !== undefined) {
    if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
      return res.status(400).json({ message: 'Profile details must be an object' });
    }
    const updatedProfile = user.profile ? user.profile.toObject() : {};
    for (const field of PROFILE_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(profile, field)) updatedProfile[field] = profile[field];
    }
    user.profile = updatedProfile;
  }

  await user.save();
  res.json(publicUser(user));
};

exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({ message: 'Enter your current password and a new password of at least 8 characters' });
  }
  if (Buffer.byteLength(newPassword, 'utf8') > 72) {
    return res.status(400).json({ message: 'New password must be no more than 72 bytes' });
  }

  const user = await User.findById(req.auth.userId).select('+passwordHash');
  if (!user) return res.status(401).json({ message: 'Please sign in again' });
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return res.status(400).json({ message: 'Current password is incorrect' });
  }
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();
  res.json({ message: 'Password updated' });
};

exports.preferences = async (req, res) => {
  const { inApp, email } = req.body || {};
  if (typeof inApp !== 'boolean' || typeof email !== 'boolean') {
    return res.status(400).json({ message: 'Choose valid notification preferences' });
  }
  const user = await User.findByIdAndUpdate(
    req.auth.userId,
    { $set: { 'notificationPreferences.inApp': inApp, 'notificationPreferences.email': email } },
    { new: true, runValidators: true }
  );
  if (!user) return res.status(401).json({ message: 'Please sign in again' });
  res.json({ notificationPreferences: user.notificationPreferences });
};

exports.getPreferredResume = async (userId) => Resume.findOne({ owner: userId, isPreferred: true });
