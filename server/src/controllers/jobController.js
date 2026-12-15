const mongoose = require('mongoose');
const Job = require('../models/Job');
const { STATUSES } = require('../models/Job');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.getJobs = async (req, res) => {
  const { status, q } = req.query;
  const filter = { owner: req.auth.userId };
  if (status && STATUSES.includes(status)) filter.status = status;
  if (q) {
    const rx = new RegExp(escapeRegex(String(q)), 'i');
    filter.$or = [{ company: rx }, { role: rx }];
  }
  const jobs = await Job.find(filter).sort({ appliedDate: -1, createdAt: -1 });
  res.json(jobs);
};

exports.createJob = async (req, res) => {
  const input = { ...req.body };
  delete input.timeline;
  delete input.owner;
  const status = input.status || 'Applied';
  const job = await Job.create({
    ...input,
    owner: req.auth.userId,
    timeline: [{ status, note: 'Application added' }],
  });
  res.status(201).json(job);
};

exports.updateJob = async (req, res) => {
  const updates = { ...req.body };
  delete updates.owner;
  delete updates._id;
  delete updates.timeline;
  delete updates.sourceListing;
  delete updates.timelineNote;
  const job = await Job.findOne({ _id: req.params.id, owner: req.auth.userId });
  if (!job) return res.status(404).json({ message: 'Job not found' });
  if (updates.status && updates.status !== job.status) {
    job.timeline.push({
      status: updates.status,
      note: typeof req.body.timelineNote === 'string' ? req.body.timelineNote : '',
      changedAt: new Date(),
    });
  }
  Object.assign(job, updates);
  await job.save();
  res.json(job);
};

exports.deleteJob = async (req, res) => {
  const job = await Job.findOneAndDelete({ _id: req.params.id, owner: req.auth.userId });
  if (!job) return res.status(404).json({ message: 'Job not found' });
  res.json({ message: 'Job deleted' });
};

exports.getStats = async (req, res) => {
  const rows = await Job.aggregate([
    { $match: { owner: new mongoose.Types.ObjectId(req.auth.userId) } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const stats = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  rows.forEach((r) => (stats[r._id] = r.count));
  stats.Total = Object.values(stats).reduce((a, b) => a + b, 0);
  res.json(stats);
};
