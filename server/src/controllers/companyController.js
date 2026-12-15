const Company = require('../models/Company');
const JobListing = require('../models/JobListing');

const FIELDS = ['logoUrl', 'website', 'description', 'industry', 'location'];
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function companyFields(body) {
  return Object.fromEntries(FIELDS
    .filter((field) => Object.prototype.hasOwnProperty.call(body, field))
    .map((field) => [field, body[field]]));
}

exports.list = async (req, res) => {
  const companies = await Company.find().sort({ name: 1 }).limit(500).lean();
  const result = await Promise.all(companies.map(async (company) => {
    const jobs = await JobListing.find({
      $or: [
        { companyId: company._id },
        { companyId: null, company: new RegExp(`^${escapeRegex(company.name)}$`, 'i') },
      ],
    }).select('title category jobType workMode active expired applicationDeadline').sort({ createdAt: -1 }).lean();
    return { ...company, jobs };
  }));
  res.json(result);
};

exports.create = async (req, res) => {
  const { name } = req.body || {};
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) {
    return res.status(400).json({ message: 'Company name must be between 2 and 120 characters' });
  }
  if (await Company.exists({ nameKey: name.trim().toLowerCase() })) {
    return res.status(409).json({ message: 'A company with this name already exists' });
  }
  const company = await Company.create({
    name: name.trim(),
    nameKey: name.trim().toLowerCase(),
    ...companyFields(req.body || {}),
    createdBy: req.auth.userId,
  });
  await JobListing.updateMany(
    { companyId: null, company: new RegExp(`^${escapeRegex(company.name)}$`, 'i') },
    { $set: { companyId: company._id, company: company.name } }
  );
  res.status(201).json(company);
};

exports.update = async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) return res.status(404).json({ message: 'Company not found' });
  const { name } = req.body || {};
  const previousName = company.name;
  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) {
      return res.status(400).json({ message: 'Company name must be between 2 and 120 characters' });
    }
    if (await Company.exists({ nameKey: name.trim().toLowerCase(), _id: { $ne: company._id } })) {
      return res.status(409).json({ message: 'A company with this name already exists' });
    }
    company.name = name.trim();
    company.nameKey = name.trim().toLowerCase();
  }
  Object.assign(company, companyFields(req.body || {}));
  await company.save();
  if (company.name !== previousName) {
    await JobListing.updateMany(
      { $or: [{ companyId: company._id }, { companyId: null, company: new RegExp(`^${escapeRegex(previousName)}$`, 'i') }] },
      { $set: { companyId: company._id, company: company.name } }
    );
  }
  res.json(company);
};

exports.remove = async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) return res.status(404).json({ message: 'Company not found' });
  const linkedJobs = await JobListing.exists({
    $or: [
      { companyId: company._id },
      { companyId: null, company: new RegExp(`^${escapeRegex(company.name)}$`, 'i') },
    ],
  });
  if (linkedJobs) return res.status(409).json({ message: 'Remove or reassign this company’s job listings before deleting it' });
  await company.deleteOne();
  res.json({ message: 'Company deleted' });
};
