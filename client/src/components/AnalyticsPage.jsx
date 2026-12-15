import { useEffect, useState } from 'react';
import { api } from '../api';

function BarList({ items, valueKey = 'count' }) {
  const maximum = Math.max(1, ...items.map((item) => item[valueKey] || 0));
  return (
    <div className="bar-list">
      {items.map((item) => (
        <div className="bar-row" key={item.label}>
          <span>{item.label}</span>
          <div className="bar-track"><i style={{ width: `${((item[valueKey] || 0) / maximum) * 100}%` }} /></div>
          <strong>{item[valueKey] || 0}</strong>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getAnalytics().then(setAnalytics).catch((requestError) => setError(requestError.message));
  }, []);

  if (error) return <div className="alert">{error}</div>;
  if (!analytics) return <p className="muted">Loading analytics…</p>;

  const rates = [
    ['Interview conversion', analytics.interviewConversionRate],
    ['Shortlisting rate', analytics.shortlistingRate],
    ['Selection rate', analytics.selectionRate],
    ['Rejection rate', analytics.rejectionRate],
  ];
  const distribution = Object.entries(analytics.statusDistribution)
    .map(([label, count]) => ({ label, count }))
    .filter((item) => item.count > 0);

  return (
    <section className="page-content">
      <div className="page-heading">
        <div><h1>Career Analytics</h1><p>Review how your job search is progressing.</p></div>
      </div>
      <div className="analytics-rate-grid">
        <article className="dashboard-stat"><strong>{analytics.totalApplications}</strong><span>Total applications</span></article>
        {rates.map(([label, value]) => (
          <article className="dashboard-stat" key={label}><strong>{value}%</strong><span>{label}</span></article>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <header className="panel-heading"><h2>Monthly applications</h2><span>Last six months</span></header>
          <BarList items={analytics.monthlyActivity.map((item) => ({ label: item.label, applications: item.applications }))} valueKey="applications" />
        </section>
        <section className="panel">
          <header className="panel-heading"><h2>Application status</h2></header>
          {distribution.length ? <BarList items={distribution} /> : <p className="muted">No application data yet.</p>}
        </section>
        <section className="panel">
          <header className="panel-heading"><h2>Interview activity</h2></header>
          <p>{analytics.interviewPerformance.completed} completed interviews</p>
          <p>
            Average self-assessment score:{' '}
            {analytics.interviewPerformance.averageScore == null ? 'Not recorded' : `${analytics.interviewPerformance.averageScore}%`}
          </p>
          <BarList items={analytics.interviewPerformance.monthly.map((item) => ({ label: item.label, interviews: item.interviews }))} valueKey="interviews" />
          <h3 className="panel-subheading">Monthly average score</h3>
          {analytics.interviewPerformance.monthly.some((item) => item.averageScore != null)
            ? <BarList
              items={analytics.interviewPerformance.monthly
                .filter((item) => item.averageScore != null)
                .map((item) => ({ label: item.label, score: item.averageScore }))}
              valueKey="score"
            />
            : <p className="muted">Add interview self-assessment scores to see a trend.</p>}
        </section>
      </div>
    </section>
  );
}
