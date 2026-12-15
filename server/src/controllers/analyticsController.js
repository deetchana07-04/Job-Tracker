const Job = require('../models/Job');
const Interview = require('../models/Interview');

const STATUS_GROUPS = {
  Applied: ['Applied'],
  'Under Review': ['Under Review'],
  Shortlisted: ['Shortlisted'],
  Assessment: ['Assessment'],
  'Interview Scheduled': ['Interview Scheduled', 'Interview'],
  Selected: ['Selected'],
  Rejected: ['Rejected'],
  'Offer Received': ['Offer Received', 'Offer'],
  Wishlist: ['Wishlist'],
};

exports.getAnalytics = async (req, res) => {
  const owner = req.auth.userId;
  const [jobs, interviews] = await Promise.all([
    Job.find({ owner }).select('status appliedDate'),
    Interview.find({ owner }).select('scheduledAt outcome performanceScore'),
  ]);
  const applications = jobs.filter((job) => job.status !== 'Wishlist');
  const distribution = Object.fromEntries(
    Object.entries(STATUS_GROUPS).map(([label, statuses]) => [
      label,
      jobs.filter((job) => statuses.includes(job.status)).length,
    ])
  );
  const total = applications.length;
  const counts = (statuses) => applications.filter((job) => statuses.includes(job.status)).length;
  const rate = (count) => (total ? Math.round((count / total) * 100) : 0);

  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleString('en', { month: 'short' }),
      applications: 0,
      interviews: 0,
      scores: [],
    };
  });
  const monthMap = new Map(months.map((month) => [month.key, month]));
  jobs.forEach((job) => {
    const key = `${job.appliedDate.getFullYear()}-${String(job.appliedDate.getMonth() + 1).padStart(2, '0')}`;
    if (monthMap.has(key) && job.status !== 'Wishlist') monthMap.get(key).applications += 1;
  });
  interviews.forEach((interview) => {
    const date = new Date(interview.scheduledAt);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (monthMap.has(key)) {
      const month = monthMap.get(key);
      month.interviews += 1;
      if (interview.performanceScore != null) month.scores.push(interview.performanceScore);
    }
  });

  const scores = interviews.map((item) => item.performanceScore).filter((value) => value != null);
  res.json({
    totalApplications: total,
    interviewConversionRate: rate(counts(['Interview Scheduled', 'Interview', 'Selected', 'Offer Received', 'Offer'])),
    shortlistingRate: rate(counts(['Shortlisted', 'Assessment', 'Interview Scheduled', 'Interview', 'Selected', 'Offer Received', 'Offer'])),
    selectionRate: rate(counts(['Selected', 'Offer Received', 'Offer'])),
    rejectionRate: rate(counts(['Rejected'])),
    statusDistribution: distribution,
    monthlyActivity: months,
    interviewPerformance: {
      completed: interviews.filter((item) => new Date(item.scheduledAt) < now).length,
      averageScore: scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null,
      monthly: months.map(({ key, label, interviews: count, scores: monthScores }) => ({
        key,
        label,
        interviews: count,
        averageScore: monthScores.length
          ? Math.round(monthScores.reduce((sum, score) => sum + score, 0) / monthScores.length)
          : null,
      })),
    },
  });
};
