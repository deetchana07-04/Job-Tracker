const Job = require('../models/Job');
const Interview = require('../models/Interview');
const Resume = require('../models/Resume');
const SavedJob = require('../models/SavedJob');
const User = require('../models/User');

const TERMINAL_STATUSES = new Set(['Rejected', 'Selected', 'Offer Received', 'Offer']);
const INTERVIEW_STATUSES = new Set(['Interview Scheduled', 'Interview']);

function profileCompletion(user, resume) {
  const profile = user.profile || {};
  const checks = [
    Boolean(user.name),
    Boolean(user.email),
    Boolean(user.careerStage),
    Boolean(profile.phone),
    Boolean(profile.degree || profile.school),
    Boolean(profile.skills),
    profile.workExperience != null || profile.yearsExperience != null || profile.graduationYear != null,
    Boolean(profile.projects),
    Boolean(profile.preferredRoles),
    Boolean(resume),
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

exports.getDashboard = async (req, res) => {
  const owner = req.auth.userId;
  const now = new Date();
  const [user, jobs, savedCount, upcomingInterviews, interviewCount, followUps, resume] = await Promise.all([
    User.findById(owner),
    Job.find({ owner }).sort({ appliedDate: -1, createdAt: -1 }).limit(1000),
    SavedJob.countDocuments({ owner }),
    Interview.find({ owner, scheduledAt: { $gte: now } }).sort({ scheduledAt: 1 }).limit(5),
    Interview.countDocuments({ owner, scheduledAt: { $gte: now } }),
    Job.find({ owner, followUpDate: { $ne: null } }).sort({ followUpDate: 1 }).limit(5),
    Resume.findOne({ owner, isPreferred: true }),
  ]);
  if (!user) return res.status(401).json({ message: 'Please sign in again' });

  const applications = jobs.filter((job) => job.status !== 'Wishlist');
  const counts = {
    totalApplications: applications.length,
    inProgress: applications.filter((job) => !TERMINAL_STATUSES.has(job.status)).length,
    shortlisted: jobs.filter((job) => job.status === 'Shortlisted').length,
    interviewsScheduled: interviewCount + jobs.filter((job) => INTERVIEW_STATUSES.has(job.status)).length,
    rejected: jobs.filter((job) => job.status === 'Rejected').length,
    offersReceived: jobs.filter((job) => job.status === 'Offer Received' || job.status === 'Offer').length,
    totalSavedJobs: savedCount,
  };

  const recentStatusUpdates = jobs
    .flatMap((job) => (job.timeline || []).map((event) => ({
      applicationId: job._id,
      company: job.company,
      role: job.role,
      status: event.status,
      note: event.note,
      changedAt: event.changedAt,
    })))
    .sort((a, b) => new Date(b.changedAt) - new Date(a.changedAt))
    .slice(0, 5);
  const skills = String((user.profile && user.profile.skills) || '')
    .split(',')
    .map((skill) => skill.trim())
    .filter(Boolean);

  res.json({
    counts,
    recentApplications: jobs.slice(0, 5),
    upcomingInterviews,
    followUps,
    recentStatusUpdates,
    profileCompletion: profileCompletion(user, resume),
    skills,
    preferredResume: resume
      ? { id: resume.id, name: resume.originalName, uploadedAt: resume.createdAt }
      : null,
  });
};
