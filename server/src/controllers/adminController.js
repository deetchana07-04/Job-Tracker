const bcrypt = require('bcryptjs');
const fs = require('fs').promises;
const path = require('path');
const Job = require('../models/Job');
const JobListing = require('../models/JobListing');
const Company = require('../models/Company');
const JobCategory = require('../models/JobCategory');
const Interview = require('../models/Interview');
const Resume = require('../models/Resume');
const SavedJob = require('../models/SavedJob');
const SavedQuestion = require('../models/SavedQuestion');
const User = require('../models/User');
const { STATUSES } = require('../models/Job');

const RESUME_DIRECTORY = path.resolve(__dirname, '../../uploads/resumes');
const MONTHS_TO_REPORT = 12;

function monthWindow() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - MONTHS_TO_REPORT + 1, 1));
  const months = Array.from({ length: MONTHS_TO_REPORT }, (_, index) => {
    const date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
    return { key, label: date.toLocaleString('en', { month: 'short', timeZone: 'UTC' }), count: 0 };
  });
  return { start, months, byKey: new Map(months.map((month) => [month.key, month])) };
}

async function monthlyCounts(Model, dateField, match = {}) {
  const { start, months, byKey } = monthWindow();
  const results = await Model.aggregate([
    { $match: { ...match, [dateField]: { $gte: start } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: `$${dateField}`, timezone: 'UTC' } }, count: { $sum: 1 } } },
  ]);
  results.forEach((result) => {
    if (byKey.has(result._id)) byKey.get(result._id).count = result.count;
  });
  return months;
}

function safeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

exports.dashboard = async (req, res) => {
  const now = new Date();
  const activeJobFilter = {
    active: true,
    expired: { $ne: true },
    $or: [{ applicationDeadline: null }, { applicationDeadline: { $gte: now } }],
  };
  const expiredJobFilter = {
    $or: [{ expired: true }, { applicationDeadline: { $lt: now } }],
  };

  const [
    totalUsers,
    stageRows,
    totalListings,
    activeJobs,
    expiredJobs,
    totalApplications,
    companyRecords,
    listingCompanyNames,
    recentUsers,
    recentJobs,
    recentApplications,
    userRegistrations,
    jobPostings,
    applicationActivity,
    categoryCounts,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.aggregate([
      { $match: { role: 'user' } },
      { $group: { _id: '$careerStage', count: { $sum: 1 } } },
    ]),
    JobListing.countDocuments(),
    JobListing.countDocuments(activeJobFilter),
    JobListing.countDocuments(expiredJobFilter),
    Job.countDocuments({ status: { $ne: 'Wishlist' } }),
    Company.find().select('name').lean(),
    JobListing.distinct('company'),
    User.find({ role: 'user' }).select('name careerStage active createdAt').sort({ createdAt: -1 }).limit(6).lean(),
    JobListing.find().select('title company category active expired applicationDeadline createdAt').sort({ createdAt: -1 }).limit(6).lean(),
    Job.find({ status: { $ne: 'Wishlist' } }).select('company role status createdAt').sort({ createdAt: -1 }).limit(6).lean(),
    monthlyCounts(User, 'createdAt', { role: 'user' }),
    monthlyCounts(JobListing, 'createdAt'),
    monthlyCounts(Job, 'appliedDate', { status: { $ne: 'Wishlist' } }),
    JobListing.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 8 },
    ]),
  ]);

  const stageCounts = { Student: 0, Fresher: 0, Experienced: 0 };
  stageRows.forEach(({ _id, count }) => { if (_id in stageCounts) stageCounts[_id] = count; });
  const companyCount = new Set([
    ...companyRecords.map((company) => company.name.trim().toLowerCase()),
    ...listingCompanyNames.filter(Boolean).map((name) => name.trim().toLowerCase()),
  ]).size;
  const activities = [
    ...recentUsers.map((user) => ({
      type: 'user',
      summary: `${user.name} registered`,
      createdAt: user.createdAt,
    })),
    ...recentJobs.map((job) => ({
      type: 'listing',
      summary: `Job listing added: ${job.title} at ${job.company}`,
      createdAt: job.createdAt,
    })),
    ...recentApplications.map((application) => ({
      type: 'application',
      summary: `Application received for ${application.role} at ${application.company}`,
      createdAt: application.createdAt,
    })),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 10);

  res.json({
    counts: {
      totalUsers,
      students: stageCounts.Student,
      freshers: stageCounts.Fresher,
      experienced: stageCounts.Experienced,
      totalListings,
      activeJobs,
      expiredJobs,
      totalApplications,
      totalCompanies: companyCount,
    },
    recentUsers: recentUsers.map(({ _id, name, careerStage, active, createdAt }) => ({
      id: _id,
      name,
      careerStage,
      active: active !== false,
      createdAt,
    })),
    recentJobs,
    activities,
    jobListingStats: categoryCounts.map(({ _id, count }) => ({ category: _id || 'Uncategorized', count })),
    monthlyUserRegistrations: userRegistrations.map(({ key, label, count }) => ({ key, label, count })),
    monthlyJobPostings: jobPostings.map(({ key, label, count }) => ({ key, label, count })),
    monthlyApplications: applicationActivity.map(({ key, label, count }) => ({ key, label, count })),
  });
};

exports.listUsers = async (req, res) => {
  const filter = { role: 'user' };
  const { q, careerStage, active } = req.query;
  if (q) {
    const search = new RegExp(safeRegex(q), 'i');
    filter.$or = [{ name: search }, { email: search }];
  }
  if (careerStage) {
    if (!['Student', 'Fresher', 'Experienced'].includes(careerStage)) {
      return res.status(400).json({ message: 'Invalid career stage filter' });
    }
    filter.careerStage = careerStage;
  }
  if (active && active !== 'true' && active !== 'false') {
    return res.status(400).json({ message: 'Invalid account status filter' });
  }
  if (active === 'true') filter.active = { $ne: false };
  if (active === 'false') filter.active = false;

  const page = Number(req.query.page || 1);
  if (!Number.isInteger(page) || page < 1) return res.status(400).json({ message: 'Page must be a positive integer' });
  const limit = 100;
  const [users, total] = await Promise.all([
    User.find(filter)
      .select('name email careerStage active createdAt')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);
  const userIds = users.map((user) => user._id);
  const applicationCounts = await Job.aggregate([
    { $match: { owner: { $in: userIds }, status: { $ne: 'Wishlist' } } },
    { $group: { _id: '$owner', count: { $sum: 1 } } },
  ]);
  const countByUser = new Map(applicationCounts.map((row) => [String(row._id), row.count]));
  res.json({
    items: users.map((user) => ({
      id: user._id,
      name: user.name,
      email: user.email,
      careerStage: user.careerStage,
      active: user.active !== false,
      createdAt: user.createdAt,
      applicationCount: countByUser.get(String(user._id)) || 0,
    })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
};

exports.getUser = async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: 'user' })
    .select('name email careerStage active createdAt profile');
  if (!user) return res.status(404).json({ message: 'User not found' });

  const [resumes, applicationStats] = await Promise.all([
    Resume.find({ owner: user._id }).select('originalName size isPreferred createdAt').sort({ createdAt: -1 }).lean(),
    Job.aggregate([
      { $match: { owner: user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);
  const statusCounts = Object.fromEntries(applicationStats.map(({ _id, count }) => [_id, count]));
  const profile = user.profile || {};
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    careerStage: user.careerStage,
    active: user.active !== false,
    createdAt: user.createdAt,
    education: {
      school: profile.school || '',
      degree: profile.degree || '',
      department: profile.department || '',
      graduationYear: profile.graduationYear ?? null,
      cgpa: profile.cgpa ?? null,
      percentage: profile.percentage ?? null,
    },
    skills: profile.skills || '',
    resumes,
    applicationStats: statusCounts,
    totalApplications: Object.entries(statusCounts)
      .filter(([status]) => status !== 'Wishlist')
      .reduce((sum, [, count]) => sum + count, 0),
  });
};

exports.updateUserStatus = async (req, res) => {
  const { active } = req.body || {};
  if (typeof active !== 'boolean') {
    return res.status(400).json({ message: 'Account active status must be a boolean' });
  }
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'user' },
    { $set: { active } },
    { new: true, runValidators: true }
  ).select('name email active');
  if (!user) return res.status(404).json({ message: 'Job seeker account not found' });
  res.json({ id: user.id, name: user.name, email: user.email, active: user.active !== false });
};

exports.deleteUser = async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: 'user' }).select('_id');
  if (!user) return res.status(404).json({ message: 'Job seeker account not found' });

  const resumes = await Resume.find({ owner: user._id }).select('storageName').lean();
  await Promise.all([
    Job.deleteMany({ owner: user._id }),
    SavedJob.deleteMany({ owner: user._id }),
    Interview.deleteMany({ owner: user._id }),
    Resume.deleteMany({ owner: user._id }),
    SavedQuestion.deleteMany({ owner: user._id }),
  ]);
  await User.deleteOne({ _id: user._id, role: 'user' });
  await Promise.all(resumes.map(async ({ storageName }) => {
    try {
      await fs.unlink(path.join(RESUME_DIRECTORY, storageName));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }));
  res.json({ message: 'User account and associated private data deleted' });
};

exports.listApplications = async (req, res) => {
  const { q, status } = req.query;
  const filter = {};
  if (status) {
    if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid application status filter' });
    filter.status = status;
  } else {
    filter.status = { $ne: 'Wishlist' };
  }
  if (q) {
    const search = new RegExp(safeRegex(q), 'i');
    filter.$or = [{ company: search }, { role: search }];
  }

  const parsedPage = Number(req.query.page || 1);
  if (!Number.isInteger(parsedPage) || parsedPage < 1) {
    return res.status(400).json({ message: 'Page must be a positive integer' });
  }
  const limit = 100;
  const [items, total, byJob, byCompany, statusDistribution] = await Promise.all([
    Job.find(filter)
      .select('company role status appliedDate sourceListing timeline.status timeline.changedAt')
      .sort({ appliedDate: -1 })
      .skip((parsedPage - 1) * limit)
      .limit(limit)
      .lean(),
    Job.countDocuments(filter),
    Job.aggregate([
      { $match: filter },
      { $group: { _id: { role: '$role', company: '$company' }, applications: { $sum: 1 } } },
      { $sort: { applications: -1, '_id.company': 1 } },
      { $limit: 10 },
    ]),
    Job.aggregate([
      { $match: filter },
      { $group: { _id: '$company', applications: { $sum: 1 } } },
      { $sort: { applications: -1, _id: 1 } },
      { $limit: 10 },
    ]),
    Job.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);
  res.json({
    items: items.map((item) => ({
      id: item._id,
      company: item.company,
      role: item.role,
      status: item.status,
      appliedDate: item.appliedDate,
      timeline: item.timeline || [],
    })),
    total,
    page: parsedPage,
    pages: Math.max(1, Math.ceil(total / limit)),
    byJob: byJob.map(({ _id, applications: count }) => ({ role: _id.role, company: _id.company, count })),
    byCompany: byCompany.map(({ _id, applications: count }) => ({ company: _id, count })),
    statusDistribution: statusDistribution.map(({ _id, count }) => ({ status: _id, count })),
  });
};

exports.analytics = async (req, res) => {
  const now = new Date();
  const [totalUsers, userDistribution, totalJobs, activeJobs, totalApplications, statusDistribution, categoryRows,
    popularJobs, activeCompanies, registrations, postings, applications] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.aggregate([
      { $match: { role: 'user' } },
      { $group: { _id: '$careerStage', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    JobListing.countDocuments(),
    JobListing.countDocuments({
      active: true,
      expired: { $ne: true },
      $or: [{ applicationDeadline: null }, { applicationDeadline: { $gte: now } }],
    }),
    Job.countDocuments({ status: { $ne: 'Wishlist' } }),
    Job.aggregate([
      { $match: { status: { $ne: 'Wishlist' } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    JobListing.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 10 },
    ]),
    Job.aggregate([
      { $match: { status: { $ne: 'Wishlist' } } },
      { $group: { _id: { company: '$company', role: '$role' }, applications: { $sum: 1 } } },
      { $sort: { applications: -1, '_id.company': 1 } },
      { $limit: 10 },
    ]),
    Job.aggregate([
      { $match: { status: { $ne: 'Wishlist' } } },
      { $group: { _id: '$company', applications: { $sum: 1 } } },
      { $sort: { applications: -1, _id: 1 } },
      { $limit: 10 },
    ]),
    monthlyCounts(User, 'createdAt', { role: 'user' }),
    monthlyCounts(JobListing, 'createdAt'),
    monthlyCounts(Job, 'appliedDate', { status: { $ne: 'Wishlist' } }),
  ]);

  const expiredJobs = await JobListing.countDocuments({
    $or: [{ expired: true }, { applicationDeadline: { $lt: now } }],
  });
  res.json({
    totalUsers,
    userDistribution,
    totalJobs,
    activeJobs,
    expiredJobs,
    totalApplications,
    userRegistrations: registrations,
    jobPostings: postings,
    applicationsPerMonth: applications,
    popularCategories: categoryRows.map(({ _id, count }) => ({ category: _id || 'Uncategorized', count })),
    mostAppliedJobs: popularJobs.map(({ _id, applications: count }) => ({
      company: _id.company,
      role: _id.role,
      applications: count,
    })),
    mostActiveCompanies: activeCompanies.map(({ _id, applications: count }) => ({ company: _id, applications: count })),
    applicationStatusDistribution: statusDistribution.map(({ _id, count }) => ({ status: _id, count })),
  });
};

exports.getSettings = async (req, res) => {
  const user = await User.findById(req.auth.userId).select('name email role notificationPreferences');
  if (!user) return res.status(404).json({ message: 'Admin account not found' });
  res.json({
    name: user.name,
    email: user.email,
    role: user.role,
    notificationPreferences: user.notificationPreferences,
  });
};

exports.updateSettings = async (req, res) => {
  const { name, email, currentPassword, notificationPreferences } = req.body || {};
  const user = await User.findById(req.auth.userId).select('+passwordHash name email role notificationPreferences');
  if (!user || user.role !== 'admin') return res.status(404).json({ message: 'Admin account not found' });

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      return res.status(400).json({ message: 'Name must be between 2 and 80 characters' });
    }
    user.name = name.trim();
  }
  if (email !== undefined) {
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: 'Enter a valid email address' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail !== user.email) {
      if (typeof currentPassword !== 'string' || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
        return res.status(400).json({ message: 'Enter your current password to change your email' });
      }
      if (await User.exists({ email: normalizedEmail, _id: { $ne: user._id } })) {
        return res.status(409).json({ message: 'An account with this email already exists' });
      }
      user.email = normalizedEmail;
    }
  }
  if (notificationPreferences !== undefined) {
    if (
      !notificationPreferences
      || typeof notificationPreferences.inApp !== 'boolean'
      || typeof notificationPreferences.email !== 'boolean'
    ) {
      return res.status(400).json({ message: 'Choose valid notification preferences' });
    }
    user.notificationPreferences = notificationPreferences;
  }
  await user.save();
  res.json({
    name: user.name,
    email: user.email,
    role: user.role,
    notificationPreferences: user.notificationPreferences,
  });
};
