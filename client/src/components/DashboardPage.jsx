import { useEffect, useState } from 'react';
import { api } from '../api';
import JobListingCard from './JobListingCard.jsx';

const STAT_CARDS = [
  ['totalApplications', 'Total applications'],
  ['inProgress', 'In progress'],
  ['shortlisted', 'Shortlisted'],
  ['interviewsScheduled', 'Interviews scheduled'],
  ['rejected', 'Rejected'],
  ['offersReceived', 'Offers received'],
  ['totalSavedJobs', 'Saved jobs'],
];

export default function DashboardPage({ user }) {
  const [dashboard, setDashboard] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    try {
      setError('');
      const filters = { experienceLevel: user.careerStage };
      if (user.profile?.skills) filters.skills = user.profile.skills;
      const [overview, metrics, jobs] = await Promise.all([
        api.getDashboard(),
        api.getAnalytics(),
        api.getListings(filters),
      ]);
      setDashboard(overview);
      setAnalytics(metrics);
      setRecommendations(jobs.slice(0, 3));
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  useEffect(() => { load(); }, [user.id]);

  const saveRecommendation = async (job) => {
    try {
      if (job.isSaved) await api.removeSavedJob(job._id);
      else await api.saveJob(job._id);
      setRecommendations((current) => current.map((item) => (
        item._id === job._id ? { ...item, isSaved: !job.isSaved } : item
      )));
      setNotice(job.isSaved ? 'Saved job removed.' : 'Job saved.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const applyRecommendation = async (job) => {
    try {
      await api.applyToListing(job._id);
      setNotice('Application added to My Applications. Continue using the external application link.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  if (error && !dashboard) return <div className="alert">{error}</div>;
  if (!dashboard) return <p className="muted">Loading dashboard…</p>;

  const maximumActivity = Math.max(1, ...analytics.monthlyActivity.map((month) => month.applications));
  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const currentMonth = analytics.monthlyActivity.find((month) => month.key === currentMonthKey);

  return (
    <section className="page-content">
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}
      <div className="page-heading">
        <div>
          <h1>Dashboard</h1>
          <p>Here’s an overview of your job search.</p>
        </div>
      </div>

      <div className="dashboard-stats">
        {STAT_CARDS.map(([key, label]) => (
          <article className="dashboard-stat" key={key}>
            <strong>{dashboard.counts[key]}</strong>
            <span>{label}</span>
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <header className="panel-heading">
            <h2>Recent applications</h2>
            <span>{dashboard.counts.totalApplications} total</span>
          </header>
          {dashboard.recentApplications.length === 0 ? <p className="muted">No applications yet.</p> : (
            <ul className="simple-list">
              {dashboard.recentApplications.map((job) => (
                <li key={job._id}>
                  <div><strong>{job.role}</strong><span>{job.company}</span></div>
                  <span className={`badge ${job.status}`}>{job.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <header className="panel-heading"><h2>Profile completion</h2></header>
          <div className="completion-value">{dashboard.profileCompletion}%</div>
          <progress value={dashboard.profileCompletion} max="100" aria-label="Profile completion" />
          <p className="muted">Add skills, education, projects, and a resume to strengthen your profile.</p>
          <h3 className="panel-subheading">Skills overview</h3>
          {dashboard.skills.length
            ? <div className="skill-list">{dashboard.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>
            : <p className="muted">Add skills to your profile to see them here.</p>}
          <h3 className="panel-subheading">Preferred resume</h3>
          {dashboard.preferredResume
            ? <p>{dashboard.preferredResume.name} · Uploaded {new Date(dashboard.preferredResume.uploadedAt).toLocaleDateString()}</p>
            : <p className="muted">No preferred resume selected.</p>}
        </section>

        <section className="panel">
          <header className="panel-heading"><h2>Upcoming interviews</h2></header>
          {dashboard.upcomingInterviews.length
            ? <ul className="simple-list">
              {dashboard.upcomingInterviews.map((interview) => (
                <li key={interview._id}>
                  <div>
                    <strong>{interview.role} · {interview.company}</strong>
                    <span>{interview.round} · {new Date(interview.scheduledAt).toLocaleString()}</span>
                  </div>
                </li>
              ))}
            </ul>
            : <p className="muted">No upcoming interviews scheduled.</p>}
        </section>

        <section className="panel">
          <header className="panel-heading"><h2>Follow-up reminders</h2></header>
          {dashboard.followUps.length
            ? <ul className="simple-list">
              {dashboard.followUps.map((job) => (
                <li key={job._id}>
                  <div><strong>{job.company} · {job.role}</strong><span>Follow up {new Date(job.followUpDate).toLocaleDateString()}</span></div>
                  {new Date(job.followUpDate) < new Date() && <span className="reminder-overdue">Due</span>}
                </li>
              ))}
            </ul>
            : <p className="muted">No follow-ups scheduled.</p>}
        </section>

        <section className="panel">
          <header className="panel-heading"><h2>Recent status updates</h2></header>
          {dashboard.recentStatusUpdates.length
            ? <ul className="simple-list">
              {dashboard.recentStatusUpdates.map((update, index) => (
                <li key={`${update.applicationId}-${update.changedAt}-${index}`}>
                  <div><strong>{update.role} · {update.company}</strong><span>{update.note || update.status}</span></div>
                  <time>{new Date(update.changedAt).toLocaleDateString()}</time>
                </li>
              ))}
            </ul>
            : <p className="muted">Status history will appear here.</p>}
        </section>

        <section className="panel">
          <header className="panel-heading">
            <h2>Application activity</h2>
            <span>This month: {currentMonth ? currentMonth.applications : 0}</span>
          </header>
          <div className="activity-chart" role="img" aria-label="Monthly application activity for the last six months">
            {analytics.monthlyActivity.map((month) => (
              <div className="activity-column" key={month.key}>
                <span>{month.applications}</span>
                <div><i style={{ height: `${(month.applications / maximumActivity) * 100}%` }} /></div>
                <small>{month.label}</small>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="recommendations">
        <header className="panel-heading"><h2>Recommended jobs</h2></header>
        {recommendations.length
          ? <div className="listing-grid">
            {recommendations.map((job) => (
              <JobListingCard key={job._id} job={job} onSave={saveRecommendation} onApply={applyRecommendation} />
            ))}
          </div>
          : <p className="muted">No matching listings yet. Check Find Jobs for more opportunities.</p>}
      </section>
    </section>
  );
}
