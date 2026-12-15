const JobCategory = require('../models/JobCategory');
const JobListing = require('../models/JobListing');
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.list = async (req, res) => {
  const categories = await JobCategory.find().sort({ name: 1 }).lean();
  const result = await Promise.all(categories.map(async (category) => {
    const jobs = await JobListing.find({ categoryId: category._id })
      .select('title company jobType active expired applicationDeadline')
      .sort({ createdAt: -1 })
      .lean();
    return { ...category, jobCount: jobs.length, jobs };
  }));
  res.json(result);
};

exports.create = async (req, res) => {
  const { name, description = '' } = req.body || {};
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    return res.status(400).json({ message: 'Category name must be between 2 and 100 characters' });
  }
  if (typeof description !== 'string' || description.length > 500) {
    return res.status(400).json({ message: 'Category description must be 500 characters or fewer' });
  }
  if (await JobCategory.exists({ nameKey: name.trim().toLowerCase() })) {
    return res.status(409).json({ message: 'A category with this name already exists' });
  }
  const category = await JobCategory.create({
    name: name.trim(),
    nameKey: name.trim().toLowerCase(),
    description: description.trim(),
    createdBy: req.auth.userId,
  });
  await JobListing.updateMany(
    { categoryId: null, category: new RegExp(`^${escapeRegex(category.name)}$`, 'i') },
    { $set: { categoryId: category._id, category: category.name } }
  );
  res.status(201).json({ ...category.toObject(), jobCount: 0 });
};

exports.update = async (req, res) => {
  const category = await JobCategory.findById(req.params.id);
  if (!category) return res.status(404).json({ message: 'Category not found' });
  const { name, description } = req.body || {};
  const previousName = category.name;
  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      return res.status(400).json({ message: 'Category name must be between 2 and 100 characters' });
    }
    if (await JobCategory.exists({ nameKey: name.trim().toLowerCase(), _id: { $ne: category._id } })) {
      return res.status(409).json({ message: 'A category with this name already exists' });
    }
    category.name = name.trim();
    category.nameKey = name.trim().toLowerCase();
  }
  if (description !== undefined) {
    if (typeof description !== 'string' || description.length > 500) {
      return res.status(400).json({ message: 'Category description must be 500 characters or fewer' });
    }
    category.description = description.trim();
  }
  await category.save();
  if (category.name !== previousName) {
    await JobListing.updateMany(
      { $or: [{ categoryId: category._id }, { categoryId: null, category: previousName }] },
      { $set: { categoryId: category._id, category: category.name } }
    );
  }
  const jobCount = await JobListing.countDocuments({ categoryId: category._id });
  res.json({ ...category.toObject(), jobCount });
};

exports.remove = async (req, res) => {
  const category = await JobCategory.findById(req.params.id);
  if (!category) return res.status(404).json({ message: 'Category not found' });
  if (await JobListing.exists({ categoryId: category._id })) {
    return res.status(409).json({ message: 'Reassign this category’s job listings before deleting it' });
  }
  await category.deleteOne();
  res.json({ message: 'Category deleted' });
};
