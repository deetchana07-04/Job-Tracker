const JobListing = require('../models/JobListing');
const SavedJob = require('../models/SavedJob');
const Job = require('../models/Job');
const Company = require('../models/Company');
const JobCategory = require('../models/JobCategory');
const { JOB_TYPES } = JobListing;
const User = require('../models/User');
const applyToListing = require('../utils/applyToListing');
const { matchListing, checkEligibility } = require('../utils/jobScoring');

const LISTING_FIELDS = [
  'title',
  'company',
  'companyId',
  'companyDetails',
  'location',
  'salaryMin',
  'salaryMax',
  'experienceLevel',
  'jobType',
  'workMode',
  'category',
  'categoryId',
  'requiredSkills',
  'eligibility',
  'description',
  'applicationDeadline',
  'applicationUrl',
  'active',
  'expired',
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function listingInput(body) {
  return Object.fromEntries(LISTING_FIELDS
    .filter((field) => Object.prototype.hasOwnProperty.call(body, field))
    .map((field) => [field, body[field]]));
}

async function attachReferences(input, res) {
  if (input.companyId) {
    const company = await Company.findById(input.companyId);
    if (!company) {
      res.status(400).json({ message: 'Select a valid company' });
      return false;
    }
    input.companyId = company._id;
    input.company = company.name;
  } else if (input.company && input.companyId === undefined) {
    const company = await Company.findOne({ nameKey: String(input.company).trim().toLowerCase() });
    if (company) input.companyId = company._id;
  }

  if (input.categoryId) {
    const category = await JobCategory.findById(input.categoryId);
    if (!category) {
      res.status(400).json({ message: 'Select a valid job category' });
      return false;
    }
    input.categoryId = category._id;
    input.category = category.name;
  } else if (input.category && input.categoryId === undefined) {
    const category = await JobCategory.findOne({ nameKey: String(input.category).trim().toLowerCase() });
    if (category) input.categoryId = category._id;
  }

  if (input.active !== undefined && typeof input.active !== 'boolean') {
    res.status(400).json({ message: 'Active status must be a boolean' });
    return false;
  }
  if (input.expired !== undefined && typeof input.expired !== 'boolean') {
    res.status(400).json({ message: 'Expired status must be a boolean' });
    return false;
  }
  return true;
}

function openListingFilter(now = new Date()) {
  return {
    active: true,
    expired: { $ne: true },
    $or: [{ applicationDeadline: null }, { applicationDeadline: { $gte: now } }],
  };
}

function numberFilter(value, field, res) {
  if (value === undefined || value === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    res.status(400).json({ message: `${field} must be a non-negative number` });
    return undefined;
  }
  return parsed;
}

async function decorateListings(listings, user) {
  const ids = listings.map((listing) => listing._id);
  const saves = await SavedJob.find({ owner: user._id, listing: { $in: ids } }).select('listing');
  const savedIds = new Set(saves.map((save) => String(save.listing)));

  return listings.map((listing) => ({
    ...listing.toObject(),
    isSaved: savedIds.has(String(listing._id)),
    match: matchListing(listing, user),
    eligibilityCheck: checkEligibility(listing, user),
  }));
}

exports.search = async (req, res) => {
  const filter = openListingFilter();
  filter.$and = [];
  const { q, location, experienceLevel, jobType, workMode, category, skills } = req.query;
  if (q) {
    const term = new RegExp(escapeRegex(String(q)), 'i');
    filter.$and.push({ $or: [{ title: term }, { company: term }, { description: term }, { category: term }] });
  }
  if (location) filter.location = new RegExp(escapeRegex(String(location)), 'i');
  if (experienceLevel) filter.experienceLevel = String(experienceLevel);
  if (jobType) filter.jobType = String(jobType);
  if (workMode) filter.workMode = String(workMode);
  if (category) filter.category = new RegExp(escapeRegex(String(category)), 'i');
  if (skills) {
    const terms = String(skills).split(',').map((skill) => skill.trim()).filter(Boolean);
    if (terms.length) filter.requiredSkills = { $in: terms.map((skill) => new RegExp(`^${escapeRegex(skill)}$`, 'i')) };
  }

  const salaryMin = numberFilter(req.query.salaryMin, 'Minimum salary', res);
  if (salaryMin === undefined) return;
  const salaryMax = numberFilter(req.query.salaryMax, 'Maximum salary', res);
  if (salaryMax === undefined) return;
  const salaryConditions = [];
  if (salaryMin != null) {
    salaryConditions.push({ $or: [{ salaryMax: { $gte: salaryMin } }, { salaryMax: null }] });
  }
  if (salaryMax != null) {
    salaryConditions.push({ $or: [{ salaryMin: { $lte: salaryMax } }, { salaryMin: null }] });
  }
  if (salaryConditions.length) filter.$and.push(...salaryConditions);
  if (filter.$and.length === 0) delete filter.$and;

  const user = await User.findById(req.auth.userId);
  if (!user) return res.status(401).json({ message: 'Please sign in again' });
  const listings = await JobListing.find(filter).sort({ createdAt: -1 }).limit(100);
  res.json(await decorateListings(listings, user));
};

exports.getById = async (req, res) => {
  const listing = await JobListing.findOne({ _id: req.params.id, ...openListingFilter() });
  if (!listing) return res.status(404).json({ message: 'Job listing not found' });
  const user = await User.findById(req.auth.userId);
  if (!user) return res.status(401).json({ message: 'Please sign in again' });
  const [decorated] = await decorateListings([listing], user);
  res.json(decorated);
};

exports.apply = async (req, res) => {
  const listing = await JobListing.findOne({ _id: req.params.id, ...openListingFilter() });
  if (!listing) return res.status(404).json({ message: 'Active job listing not found' });
  const result = await applyToListing(listing, req.auth.userId);
  if (result.existing) return res.status(409).json({ message: 'You already applied to this listing' });
  res.status(201).json({ application: result.application, applicationUrl: listing.applicationUrl });
};

exports.adminList = async (req, res) => {
  const { q, location, category, jobType, state } = req.query;
  const filter = {};
  const conditions = [];
  if (jobType && !JOB_TYPES.includes(String(jobType))) {
    return res.status(400).json({ message: 'Invalid job type filter' });
  }
  if (q) {
    const term = new RegExp(escapeRegex(String(q)), 'i');
    conditions.push({ $or: [{ title: term }, { company: term }] });
  }
  if (location) filter.location = new RegExp(escapeRegex(String(location)), 'i');
  if (category) filter.category = new RegExp(escapeRegex(String(category)), 'i');
  if (jobType) filter.jobType = String(jobType);
  if (state === 'inactive') filter.active = false;
  else if (state === 'expired') {
    conditions.push({ $or: [{ expired: true }, { applicationDeadline: { $lt: new Date() } }] });
  } else if (state === 'active') {
    filter.active = true;
    filter.expired = { $ne: true };
    conditions.push({ $or: [{ applicationDeadline: null }, { applicationDeadline: { $gte: new Date() } }] });
  } else if (state) {
    return res.status(400).json({ message: 'Invalid listing state filter' });
  }
  if (conditions.length) filter.$and = conditions;

  const page = Number(req.query.page || 1);
  if (!Number.isInteger(page) || page < 1) return res.status(400).json({ message: 'Page must be a positive integer' });
  const limit = 100;
  const [items, total] = await Promise.all([
    JobListing.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    JobListing.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
};

exports.create = async (req, res) => {
  const input = listingInput(req.body || {});
  if (!(await attachReferences(input, res))) return;
  if (input.salaryMin != null && input.salaryMax != null && Number(input.salaryMin) > Number(input.salaryMax)) {
    return res.status(400).json({ message: 'Minimum salary cannot exceed maximum salary' });
  }
  const listing = await JobListing.create({
    ...input,
    createdBy: req.auth.userId,
  });
  res.status(201).json(listing);
};

exports.update = async (req, res) => {
  const updates = listingInput(req.body || {});
  if (!(await attachReferences(updates, res))) return;
  if (updates.salaryMin != null && updates.salaryMax != null && Number(updates.salaryMin) > Number(updates.salaryMax)) {
    return res.status(400).json({ message: 'Minimum salary cannot exceed maximum salary' });
  }
  const listing = await JobListing.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!listing) return res.status(404).json({ message: 'Job listing not found' });
  res.json(listing);
};

exports.remove = async (req, res) => {
  const listing = await JobListing.findByIdAndUpdate(
    req.params.id,
    { active: false },
    { new: true }
  );
  if (!listing) return res.status(404).json({ message: 'Job listing not found' });
  res.json({ message: 'Job listing removed' });
};

exports.permanentRemove = async (req, res) => {
  const listing = await JobListing.findById(req.params.id);
  if (!listing) return res.status(404).json({ message: 'Job listing not found' });
  await Promise.all([
    SavedJob.deleteMany({ listing: listing._id }),
    Job.updateMany({ sourceListing: listing._id }, { $set: { sourceListing: null } }),
  ]);
  await listing.deleteOne();
  res.json({ message: 'Job listing deleted; user application history was retained' });
};

