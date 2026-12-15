import { useEffect, useState } from 'react';
import { api } from '../api';

const EMPTY_FORM = {
  company: '',
  role: '',
  round: 'Technical',
  scheduledAt: '',
  location: '',
  notes: '',
  reminderAt: '',
  outcome: 'Pending',
  performanceScore: '',
  application: '',
};

function toLocalDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export default function InterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setError('');
      const [savedInterviews, jobs] = await Promise.all([api.getInterviews(), api.getJobs()]);
      setInterviews(savedInterviews);
      setApplications(jobs);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  useEffect(() => { load(); }, []);

  const updateForm = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const edit = (interview) => {
    setEditingId(interview._id);
    setForm({
      company: interview.company,
      role: interview.role,
      round: interview.round,
      scheduledAt: toLocalDateTime(interview.scheduledAt),
      location: interview.location || '',
      notes: interview.notes || '',
      reminderAt: toLocalDateTime(interview.reminderAt),
      outcome: interview.outcome,
      performanceScore: interview.performanceScore ?? '',
      application: interview.application?._id || '',
    });
    setShowForm(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      ...form,
      reminderAt: form.reminderAt || null,
      performanceScore: form.performanceScore === '' ? null : Number(form.performanceScore),
      application: form.application || null,
    };
    try {
      if (editingId) await api.updateInterview(editingId, payload);
      else await api.createInterview(payload);
      setShowForm(false);
      setEditingId('');
      setForm(EMPTY_FORM);
      setNotice(editingId ? 'Interview updated.' : 'Interview scheduled.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (interview) => {
    if (!window.confirm(`Delete the interview for ${interview.role} at ${interview.company}?`)) return;
    try {
      await api.deleteInterview(interview._id);
      setNotice('Interview deleted.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const now = new Date();
  const upcoming = interviews.filter((interview) => new Date(interview.scheduledAt) >= now);
  const completed = interviews.filter((interview) => new Date(interview.scheduledAt) < now);
  const renderInterview = (interview) => (
    <article className="interview-row" key={interview._id}>
      <div>
        <h3>{interview.role} · {interview.company}</h3>
        <p>{interview.round} · {new Date(interview.scheduledAt).toLocaleString()}</p>
        {interview.location && <p>{interview.location}</p>}
        {interview.notes && <p>{interview.notes}</p>}
        <p>Outcome: {interview.outcome}{interview.performanceScore != null ? ` · Score ${interview.performanceScore}%` : ''}</p>
        {interview.reminderAt && <p>Reminder: {new Date(interview.reminderAt).toLocaleString()}</p>}
      </div>
      <div className="interview-actions">
        <button className="btn small" onClick={() => edit(interview)}>Edit</button>
        <button className="btn small danger" onClick={() => remove(interview)}>Delete</button>
      </div>
    </article>
  );

  return (
    <section className="page-content">
      <div className="page-heading">
        <div><h1>Interview Calendar</h1><p>Schedule rounds, add reminders, and record outcomes.</p></div>
        <button className="btn primary" onClick={() => { setEditingId(''); setForm(EMPTY_FORM); setShowForm(true); }}>Schedule interview</button>
      </div>
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}

      <div className="interview-columns">
        <section className="panel">
          <h2>Upcoming interviews</h2>
          {upcoming.length ? upcoming.map(renderInterview) : <p className="muted">No upcoming interviews.</p>}
        </section>
        <section className="panel">
          <h2>Completed interviews</h2>
          {completed.length ? completed.map(renderInterview) : <p className="muted">Completed interviews will appear here.</p>}
        </section>
      </div>

      {showForm && (
        <div className="overlay" onClick={() => setShowForm(false)}>
          <form className="modal" onClick={(event) => event.stopPropagation()} onSubmit={submit}>
            <h2>{editingId ? 'Edit interview' : 'Schedule interview'}</h2>
            <label>Company<input name="company" value={form.company} onChange={updateForm} required maxLength={120} /></label>
            <label>Job role<input name="role" value={form.role} onChange={updateForm} required maxLength={120} /></label>
            <div className="row">
              <label>Round
                <select name="round" value={form.round} onChange={updateForm}>
                  {['Technical', 'HR', 'Coding', 'Managerial'].map((round) => <option key={round}>{round}</option>)}
                </select>
              </label>
              <label>Date and time<input type="datetime-local" name="scheduledAt" value={form.scheduledAt} onChange={updateForm} required /></label>
            </div>
            <label>Link or location<input name="location" value={form.location} onChange={updateForm} maxLength={300} /></label>
            <label>Application
              <select name="application" value={form.application} onChange={updateForm}>
                <option value="">Not linked</option>
                {applications.map((job) => <option value={job._id} key={job._id}>{job.role} · {job.company}</option>)}
              </select>
            </label>
            <div className="row">
              <label>Reminder time<input type="datetime-local" name="reminderAt" value={form.reminderAt} onChange={updateForm} /></label>
              <label>Outcome
                <select name="outcome" value={form.outcome} onChange={updateForm}>
                  {['Pending', 'Passed', 'Did Not Pass', 'Rescheduled'].map((outcome) => <option key={outcome}>{outcome}</option>)}
                </select>
              </label>
            </div>
            <label>Performance score (optional, 0–100)
              <input type="number" min="0" max="100" name="performanceScore" value={form.performanceScore} onChange={updateForm} />
            </label>
            <label>Notes<textarea name="notes" rows="3" maxLength={2000} value={form.notes} onChange={updateForm} /></label>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save interview'}</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
