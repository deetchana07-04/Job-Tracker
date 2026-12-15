import { useEffect, useState } from 'react';
import { api } from '../api';
import AdminBarChart from './AdminBarChart.jsx';

const STAT_CARDS = [
  ['totalUsers', 'Registered users'],
  ['students', 'Students'],
  ['freshers', 'Freshers'],
  ['experienced', 'Experienced'],
  ['totalListings', 'Job listings'],
  ['activeJobs', 'Active jobs'],
  ['expiredJobs', 'Expired jobs'],
  ['totalApplications', 'Applications'],
  ['totalCompanies', 'Companies'],
];

function formatDate(value) {
  return new Date(value).toLocaleDateString();
}

export default function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getAdminDashboard()
      .then(setDashboard)
      .catch((requestError) => setError(requestError.message));
  }, []);

  if (error) return <div className="alert">{error}</div>;
  if (!dashboard) return <p className="muted">Loading platform statistics…</p>;

  return (
    <section className="admin-page-content">
      <div className="admin-welcome">
        <div>
          <h2>Platform overview</h2>
          <p>Current JobTrack activity and account totals.</p>
        </div>
        <span>Updated {new Date().toLocaleTimeString()}</span>
      </div>

      <div className="admin-stat-grid">
        {STAT_CARDS.map(([key, label]) => (
          <article className="admin-stat-card" key={key}>
            <strong>{dashboard.counts[key] ?? 0}</strong>
            <span>{label}</span>
          </article>
        ))}
      </div>

      <div className="admin-overview-grid">
        <AdminBarChart title="User registrations by month" items={dashboard.monthlyUserRegistrations} valueLabel="registered users" />
        <AdminBarChart title="Job postings by month" items={dashboard.monthlyJobPostings} valueLabel="job listings" />
        <AdminBarChart title="Applications by month" items={dashboard.monthlyApplications} valueLabel="applications" />
        <AdminBarChart title="Job listings by category" items={dashboard.jobListingStats.map(({ category, count }) => ({ label: category, count }))} valueLabel="listings" />

        <section className="admin-panel">
          <h2>Recently registered users</h2>
          {dashboard.recentUsers.length === 0 ? <p className="muted">No users have registered yet.</p> : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Name</th><th>Career stage</th><th>Status</th><th>Joined</th></tr></thead>
                <tbody>
                  {dashboard.recentUsers.map((user) => (
                    <tr key={user.id}>
                      <td>{user.name}</td>
                      <td>{user.careerStage}</td>
                      <td>{user.active ? 'Active' : 'Inactive'}</td>
                      <td>{formatDate(user.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-panel">
          <h2>Recently added jobs</h2>
          {dashboard.recentJobs.length === 0 ? <p className="muted">No job listings yet.</p> : (
            <ul className="admin-recent-list">
              {dashboard.recentJobs.map((job) => (
                <li key={job._id}>
                  <div><strong>{job.title}</strong><span>{job.company} · {job.category}</span></div>
                  <small>{formatDate(job.createdAt)}</small>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="admin-panel admin-activity-panel">
          <h2>Recent platform activity</h2>
          {dashboard.activities.length === 0 ? <p className="muted">Activity will appear here as the platform is used.</p> : (
            <ul className="admin-recent-list">
              {dashboard.activities.map((activity, index) => (
                <li key={`${activity.type}-${activity.createdAt}-${index}`}>
                  <div><strong>{activity.summary}</strong><span>{activity.type}</span></div>
                  <small>{new Date(activity.createdAt).toLocaleString()}</small>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </section>
  );
}
