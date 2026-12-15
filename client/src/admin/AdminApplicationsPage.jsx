import { useEffect, useState } from 'react';
import { api, STATUSES } from '../api';
import AdminBarChart from './AdminBarChart.jsx';

export default function AdminApplicationsPage() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const filters = { page };
      if (query.trim()) filters.q = query.trim();
      if (status) filters.status = status;
      api.getAdminApplications(filters)
        .then((response) => {
          if (active) {
            setData(response);
            setError('');
          }
        })
        .catch((requestError) => { if (active) setError(requestError.message); });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, status, page]);

  const changeFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  return (
    <section className="admin-page-content">
      <div className="admin-page-heading">
        <div><h2>Application Management</h2><p>Platform-wide overview. Applicant identities and private notes are not shown.</p></div>
        {data && <strong>{data.total.toLocaleString()} applications</strong>}
      </div>
      {error && <div className="alert">{error}</div>}
      <div className="admin-filter-bar">
        <input value={query} onChange={changeFilter(setQuery)} placeholder="Search role or company" aria-label="Search applications" />
        <select value={status} onChange={changeFilter(setStatus)} aria-label="Filter by application status">
          <option value="">All statuses</option>
          {STATUSES.filter((item) => item !== 'Wishlist').map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>

      <div className="admin-overview-grid">
        <AdminBarChart
          title="Status distribution"
          items={(data?.statusDistribution || []).map((item) => ({ label: item.status, count: item.count }))}
          valueLabel="applications"
        />
        <section className="admin-panel">
          <h2>Applications by job</h2>
          {data?.byJob.length ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Job title</th><th>Company</th><th>Applications</th></tr></thead>
                <tbody>{data.byJob.map((item) => <tr key={`${item.company}-${item.role}`}><td>{item.role}</td><td>{item.company}</td><td>{item.count}</td></tr>)}</tbody>
              </table>
            </div>
          ) : <p className="muted">No matching application data.</p>}
        </section>
        <section className="admin-panel">
          <h2>Applications by company</h2>
          {data?.byCompany.length ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Company</th><th>Applications</th></tr></thead>
                <tbody>{data.byCompany.map((item) => <tr key={item.company}><td>{item.company}</td><td>{item.count}</td></tr>)}</tbody>
              </table>
            </div>
          ) : <p className="muted">No matching application data.</p>}
        </section>
      </div>

      <section className="admin-panel admin-applications-panel">
        <div className="admin-panel-title">
          <h2>Recent applications</h2>
          {data && <span>Page {data.page} of {data.pages}</span>}
        </div>
        {!data ? <p className="muted">Loading applications…</p> : data.items.length === 0 ? <p className="muted">No applications found.</p> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Job</th><th>Company</th><th>Status</th><th>Applied</th><th>History</th></tr></thead>
              <tbody>
                {data.items.map((application) => (
                  <tr key={application.id}>
                    <td>{application.role}</td>
                    <td>{application.company}</td>
                    <td><span className="admin-status is-active">{application.status}</span></td>
                    <td>{new Date(application.appliedDate).toLocaleDateString()}</td>
                    <td>
                      <details className="admin-timeline">
                        <summary>{application.timeline.length} status events</summary>
                        <ul>
                          {application.timeline.map((event, index) => (
                            <li key={`${event.status}-${event.changedAt}-${index}`}>
                              {event.status} · {new Date(event.changedAt).toLocaleString()}
                            </li>
                          ))}
                        </ul>
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.pages > 1 && (
          <div className="admin-pagination">
            <button className="btn small" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
            <button className="btn small" disabled={page >= data.pages} onClick={() => setPage((current) => current + 1)}>Next</button>
          </div>
        )}
        <p className="muted admin-read-only-note">This view is read-only. Application status changes remain the job seeker’s responsibility and existing timeline events are retained.</p>
      </section>
    </section>
  );
}
