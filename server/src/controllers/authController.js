const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AdminSignupLock = require('../models/AdminSignupLock');
const { CAREER_STAGES } = require('../models/User');
const { COOKIE_NAME, cookieOptions, signToken, TOKEN_LIFETIME_MS } = require('../config/auth');

const PROFILE_FIELDS = {
  Student: {
    text: { school: 120, degree: 120 },
    number: { field: 'graduationYear', min: 1950, max: 2100, integer: true },
  },
  Fresher: {
    text: { degree: 120, skills: 500 },
    number: { field: 'graduationYear', min: 1950, max: 2100, integer: true },
  },
  Experienced: {
    text: { skills: 500, targetRole: 120 },
    number: { field: 'yearsExperience', min: 0, max: 60, integer: false },
  },
};

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role || 'user',
  careerStage: user.careerStage || null,
  profile: user.profile ? user.profile.toObject() : {},
});

function buildProfile(careerStage, input) {
  if (input !== undefined && (!input || typeof input !== 'object' || Array.isArray(input))) {
    return { error: 'Profile details must be an object' };
  }

  const source = input || {};
  const fields = PROFILE_FIELDS[careerStage];
  const profile = {};

  for (const [field, maxLength] of Object.entries(fields.text)) {
    const value = source[field];
    if (value === undefined || value === null || value === '') continue;
    if (typeof value !== 'string' || value.trim().length > maxLength) {
      return { error: `${field} must be text no longer than ${maxLength} characters` };
    }
    if (value.trim()) profile[field] = value.trim();
  }

  const { field: numberField, min, max, integer } = fields.number;
  const numberValue = source[numberField];
  const hasNumberValue = numberValue !== undefined
    && numberValue !== null
    && !(typeof numberValue === 'string' && numberValue.trim() === '');
  if (hasNumberValue) {
    if (typeof numberValue !== 'number' && typeof numberValue !== 'string') {
      return { error: `${numberField} must be a number` };
    }
    const parsed = Number(numberValue);
    if (
      !Number.isFinite(parsed)
      || parsed < min
      || parsed > max
      || (integer && !Number.isInteger(parsed))
    ) {
      return { error: `${numberField} is outside the allowed range` };
    }
    profile[numberField] = parsed;
  }

  return { profile };
}

function setSessionCookie(res, user) {
  res.cookie(COOKIE_NAME, signToken(user.id), {
    ...cookieOptions(),
    maxAge: TOKEN_LIFETIME_MS,
  });
}

exports.register = async (req, res) => {
  const { name, email, password, careerStage, profile } = req.body || {};
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
    return res.status(400).json({ message: 'Name must be between 2 and 80 characters' });
  }
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ message: 'Enter a valid email address' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ message: 'Password must be no more than 72 bytes' });
  }
  if (!CAREER_STAGES.includes(careerStage)) {
    return res.status(400).json({ message: 'Choose a valid career stage' });
  }

  const parsedProfile = buildProfile(careerStage, profile);
  if (parsedProfile.error) return res.status(400).json({ message: parsedProfile.error });

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    careerStage,
    profile: parsedProfile.profile,
  });
  setSessionCookie(res, user);
  res.status(201).json({ user: publicUser(user) });
};

exports.registerAdmin = async (req, res) => {
  const { name, email, password } = req.body || {};
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
    return res.status(400).json({ message: 'Name must be between 2 and 80 characters' });
  }
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ message: 'Enter a valid email address' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ message: 'Password must be no more than 72 bytes' });
  }
  if (await User.exists({ role: 'admin' })) {
    return res.status(409).json({ message: 'An admin account already exists. Please sign in.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  try {
    await AdminSignupLock.create({ _id: 'primary-admin' });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An admin account already exists. Please sign in.' });
    }
    throw error;
  }

  try {
    await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12),
      careerStage: 'Experienced',
      role: 'admin',
      active: true,
    });
  } catch (error) {
    await AdminSignupLock.deleteOne({ _id: 'primary-admin' });
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    throw error;
  }

  res.status(201).json({ message: 'Admin account created. Please sign in.' });
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  if (user.active === false) {
    return res.status(403).json({ message: 'This account has been deactivated' });
  }

  setSessionCookie(res, user);
  res.json({ user: publicUser(user) });
};

exports.adminLogin = async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  if (!user || user.role !== 'admin' || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid admin email or password' });
  }
  if (user.active === false) {
    return res.status(403).json({ message: 'This account has been deactivated' });
  }

  setSessionCookie(res, user);
  res.json({ user: publicUser(user) });
};

exports.adminSignupAvailability = async (req, res) => {
  const [adminExists, signupInProgress] = await Promise.all([
    User.exists({ role: 'admin' }),
    AdminSignupLock.exists({ _id: 'primary-admin' }),
  ]);
  res.json({ available: !adminExists && !signupInProgress });
};

exports.logout = (req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions());
  res.json({ message: 'Logged out' });
};

exports.me = async (req, res) => {
  const user = await User.findById(req.auth.userId);
  if (!user) return res.status(401).json({ message: 'Please sign in again' });
  res.json({ user: publicUser(user) });
};
