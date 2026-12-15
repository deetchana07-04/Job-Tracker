import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import JobCard from './JobCard.jsx';
import JobForm from './JobForm.jsx';

export default function ApplicationsPage() {
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setError('');
      setJobs(await api.getJobs({ q: search, status }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    const timer = setTimeout(load, 200);
    return () => clearTimeout(timer);
  }, [load]);

  const save = async (data) => {
    if (editing) await api.updateJob(editing._id, data);
    else await api.createJob(data);
    setShowForm(false);
    setEditing(null);
    await load();
  };

  const remove = async (job) => {
    if (!window.confirm(`Delete "${job.role}" at ${job.company}?`)) return;
    try {
      await api.deleteJob(job._id);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const changeStatus = async (job, newStatus) => {
    try {
      await api.updateJob(job._id, { status: newStatus });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section className="page-content">
      <div className="page-heading">
        <div><h1>My Applications</h1><p>Keep application details and status history in one place.</p></div>
        <button className="btn primary" onClick={() => { setEditing(null); setShowForm(true); }}>Add application</button>
      </div>
      {error && <div className="alert">{error}</div>}
      <div className="toolbar application-toolbar">
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search company or role" />
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          {['Applied', 'Under Review', 'Shortlisted', 'Assessment', 'Interview Scheduled', 'Selected', 'Rejected', 'Offer Received'].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </div>
      {loading ? <p className="muted center">Loading applications…</p> : jobs.length === 0 ? (
        <div className="empty"><p>No applications found.</p><button className="btn" onClick={() => setShowForm(true)}>Add your first application</button></div>
      ) : (
        <div className="grid">
          {jobs.map((job) => (
            <JobCard
              key={job._id}
              job={job}
              onEdit={(item) => { setEditing(item); setShowForm(true); }}
              onDelete={remove}
              onStatus={changeStatus}
            />
          ))}
        </div>
      )}
      {showForm && <JobForm job={editing} onSave={save} onClose={() => setShowForm(false)} />}
    </section>
  );
}
