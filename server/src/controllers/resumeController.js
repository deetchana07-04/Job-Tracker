const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const Resume = require('../models/Resume');
const User = require('../models/User');

const RESUME_DIRECTORY = path.resolve(__dirname, '../../uploads/resumes');
const METADATA_FIELDS = 'originalName size isPreferred createdAt';

async function removeStoredFile(storageName) {
  try {
    await fs.unlink(path.join(RESUME_DIRECTORY, storageName));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

exports.list = async (req, res) => {
  const resumes = await Resume.find({ owner: req.auth.userId })
    .select(METADATA_FIELDS)
    .sort({ createdAt: -1 });
  res.json(resumes);
};

exports.upload = async (req, res) => {
  if (!req.file || !req.file.buffer.subarray(0, 5).toString().startsWith('%PDF-')) {
    return res.status(400).json({ message: 'Upload a valid PDF resume' });
  }

  await fs.mkdir(RESUME_DIRECTORY, { recursive: true });
  const storageName = `${crypto.randomUUID()}.pdf`;
  const filePath = path.join(RESUME_DIRECTORY, storageName);
  await fs.writeFile(filePath, req.file.buffer, { flag: 'wx' });

  let resume;
  try {
    const existingPreferred = await Resume.exists({ owner: req.auth.userId, isPreferred: true });
    const isPreferred = req.body.preferred === 'true' || !existingPreferred;
    if (isPreferred) await Resume.updateMany({ owner: req.auth.userId }, { isPreferred: false });
    const originalName = path.basename(req.file.originalname).replace(/[\r\n"]/g, '').slice(0, 255);
    resume = await Resume.create({
      owner: req.auth.userId,
      originalName,
      storageName,
      size: req.file.size,
      isPreferred,
    });
    if (isPreferred) {
      await User.updateOne(
        { _id: req.auth.userId },
        { $set: { 'profile.preferredResume': resume._id } }
      );
    }
  } catch (error) {
    await removeStoredFile(storageName);
    throw error;
  }
  res.status(201).json({
    id: resume.id,
    originalName: resume.originalName,
    size: resume.size,
    isPreferred: resume.isPreferred,
    createdAt: resume.createdAt,
  });
};

exports.download = async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, owner: req.auth.userId });
  if (!resume) return res.status(404).json({ message: 'Resume not found' });
  const file = await fs.readFile(path.join(RESUME_DIRECTORY, resume.storageName));
  const downloadName = encodeURIComponent(resume.originalName.replace(/[\r\n"]/g, ''));
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${downloadName}`);
  res.send(file);
};

exports.prefer = async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, owner: req.auth.userId });
  if (!resume) return res.status(404).json({ message: 'Resume not found' });
  await Resume.updateMany({ owner: req.auth.userId }, { isPreferred: false });
  resume.isPreferred = true;
  await resume.save();
  await User.updateOne({ _id: req.auth.userId }, { $set: { 'profile.preferredResume': resume._id } });
  res.json({ message: 'Preferred resume updated' });
};

exports.remove = async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, owner: req.auth.userId });
  if (!resume) return res.status(404).json({ message: 'Resume not found' });
  const wasPreferred = resume.isPreferred;
  await resume.deleteOne();
  await removeStoredFile(resume.storageName);

  if (wasPreferred) {
    const nextPreferred = await Resume.findOne({ owner: req.auth.userId }).sort({ createdAt: -1 });
    if (nextPreferred) {
      nextPreferred.isPreferred = true;
      await nextPreferred.save();
    }
    await User.updateOne(
      { _id: req.auth.userId },
      { $set: { 'profile.preferredResume': nextPreferred ? nextPreferred._id : null } }
    );
  }
  res.json({ message: 'Resume deleted' });
};
