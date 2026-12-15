import { useEffect, useState } from 'react';
import { api } from '../api';
import AdminBarChart from './AdminBarChart.jsx';

export default function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getAdminAnalytics()
      .then(setAnalytics)
      .catch((requestError) => setError(requestError.message));
  }, []);

  if (error) return <div className="alert">{error}</div>;
  if (!analytics) return <p className="muted">Loading platform analytics…</p>;

  const summary = [
    ['totalUsers', 'Registered users'],
    ['totalJobs', 'Job listings'],
    ['activeJobs', 'Active jobs'],
    ['expiredJobs', 'Expired jobs'],
    ['totalApplications', 'Applications'],
  ];

  return (
    <section className="admin-page-content">
      <div className="admin-page-heading">
        <div><h2>Reports & Analytics</h2><p>Platform-wide trends calculated from MongoDB records.</p></div>
      </div>
      <div className="admin-stat-grid admin-stat-grid-compact">
        {summary.map(([key, label]) => (
          <article className="admin-stat-card" key={key}><strong>{analytics[key]}</strong><span>{label}</span></article>
        ))}
      </div>
      <div className="admin-overview-grid">
        <AdminBarChart title="User registration trends" items={analytics.userRegistrations.map((item) => ({ ...item, label: item.label }))} valueLabel="users per month" />
        <AdminBarChart title="Job posting trends" items={analytics.jobPostings.map((item) => ({ ...item, label: item.label }))} valueLabel="listings per month" />
        <AdminBarChart title="Applications per month" items={analytics.applicationsPerMonth.map((item) => ({ ...item, label: item.label }))} valueLabel="applications per month" />
        <AdminBarChart title="User category distribution" items={analytics.userDistribution.map((item) => ({ label: item._id || 'Unspecified', count: item.count }))} valueLabel="users" />
        <AdminBarChart title="Popular job categories" items={analytics.popularCategories.map((item) => ({ label: item.category, count: item.count }))} valueLabel="listings" />
        <AdminBarChart title="Application status distribution" items={analytics.applicationStatusDistribution.map((item) => ({ label: item.status, count: item.count }))} valueLabel="applications" />
        <AdminBarChart title="Most active companies" items={analytics.mostActiveCompanies.map((item) => ({ label: item.company, count: item.applications }))} valueLabel="applications" />
        <AdminBarChart title="Most applied jobs" items={analytics.mostAppliedJobs.map((item) => ({ label: `${item.role} · ${item.company}`, count: item.applications }))} valueLabel="applications" />
      </div>
    </section>
  );
}
