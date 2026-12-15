const Interview = require('../models/Interview');
const Job = require('../models/Job');

const FIELDS = ['company', 'role', 'round', 'scheduledAt', 'location', 'notes', 'reminderAt', 'outcome', 'performanceScore'];

function inputFields(body) {
  const input = Object.fromEntries(FIELDS
    .filter((field) => Object.prototype.hasOwnProperty.call(body, field))
    .map((field) => [field, body[field]]));
  if (body.application !== undefined) input.application = body.application || null;
  return input;
}

async function validateApplication(applicationId, owner, res) {
  if (!applicationId) return true;
  if (!(await Job.exists({ _id: applicationId, owner }))) {
    res.status(400).json({ message: 'Application not found for this account' });
    return false;
  }
  return true;
}

exports.list = async (req, res) => {
  const interviews = await Interview.find({ owner: req.auth.userId })
    .populate('application', 'company role status')
    .sort({ scheduledAt: 1 });
  res.json(interviews);
};

exports.create = async (req, res) => {
  const input = inputFields(req.body || {});
  if (!input.company || !input.role || !input.round || !input.scheduledAt) {
    return res.status(400).json({ message: 'Company, role, round, and interview time are required' });
  }
  if (!(await validateApplication(input.application, req.auth.userId, res))) return;
  const interview = await Interview.create({ ...input, owner: req.auth.userId });
  res.status(201).json(interview);
};

exports.update = async (req, res) => {
  const updates = inputFields(req.body || {});
  if (updates.application !== undefined
    && !(await validateApplication(updates.application, req.auth.userId, res))) return;
  const interview = await Interview.findOneAndUpdate(
    { _id: req.params.id, owner: req.auth.userId },
    updates,
    { new: true, runValidators: true }
  );
  if (!interview) return res.status(404).json({ message: 'Interview not found' });
  res.json(interview);
};

exports.remove = async (req, res) => {
  const interview = await Interview.findOneAndDelete({ _id: req.params.id, owner: req.auth.userId });
  if (!interview) return res.status(404).json({ message: 'Interview not found' });
  res.json({ message: 'Interview deleted' });
};
