const JobListing = require('../models/JobListing');
const SavedJob = require('../models/SavedJob');
const applyToListing = require('../utils/applyToListing');

exports.list = async (req, res) => {
  const savedJobs = await SavedJob.find({ owner: req.auth.userId })
    .populate('listing')
    .sort({ createdAt: -1 });
  res.json(savedJobs.filter((saved) => saved.listing));
};

exports.save = async (req, res) => {
  const { listingId } = req.body || {};
  if (!listingId || !(await JobListing.exists({
    _id: listingId,
    active: true,
    expired: { $ne: true },
    $or: [{ applicationDeadline: null }, { applicationDeadline: { $gte: new Date() } }],
  }))) {
    return res.status(404).json({ message: 'Active job listing not found' });
  }
  const savedJob = await SavedJob.create({ owner: req.auth.userId, listing: listingId });
  await savedJob.populate('listing');
  res.status(201).json(savedJob);
};

exports.remove = async (req, res) => {
  const savedJob = await SavedJob.findOneAndDelete({
    owner: req.auth.userId,
    listing: req.params.id,
  });
  if (!savedJob) return res.status(404).json({ message: 'Saved job not found' });
  res.json({ message: 'Saved job removed' });
};

exports.apply = async (req, res) => {
  const listing = await JobListing.findOne({
    _id: req.params.id,
    active: true,
    expired: { $ne: true },
    $or: [{ applicationDeadline: null }, { applicationDeadline: { $gte: new Date() } }],
  });
  if (!listing) return res.status(404).json({ message: 'Active job listing not found' });

  const result = await applyToListing(listing, req.auth.userId);
  if (result.existing) return res.status(409).json({ message: 'You already applied to this listing' });
  await SavedJob.deleteOne({ owner: req.auth.userId, listing: listing._id });
  res.status(201).json(result.application);
};
