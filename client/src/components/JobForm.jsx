import { useState } from 'react';
import { STATUSES } from '../api';

const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10));
const toOptionalInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export default function JobForm({ job, onSave, onClose }) {
  const [form, setForm] = useState({
    company: job?.company || '',
    role: job?.role || '',
    status: job?.status || 'Applied',
    location: job?.location || '',
    salary: job?.salary ?? '',
    description: job?.description || '',
    experienceLevel: job?.experienceLevel || '',
    jobType: job?.jobType || '',
    workMode: job?.workMode || '',
    skills: Array.isArray(job?.skills) ? job.skills.join(', ') : '',
    eligibility: job?.eligibility || '',
    followUpDate: toOptionalInputDate(job?.followUpDate),
    link: job?.link || '',
    notes: job?.notes || '',
    appliedDate: toInputDate(job?.appliedDate),
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.company.trim() || !form.role.trim()) {
      return setError('Company and role are required.');
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        ...form,
        salary: form.salary === '' ? null : Number(form.salary),
        skills: form.skills.split(',').map((skill) => skill.trim()).filter(Boolean),
        followUpDate: form.followUpDate || null,
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{job ? 'Edit application' : 'New application'}</h2>
        {error && <div className="alert">{error}</div>}

        <div className="row">
          <label>Company *<input name="company" value={form.company} onChange={set} autoFocus /></label>
          <label>Role *<input name="role" value={form.role} onChange={set} /></label>
        </div>
        <div className="row">
          <label>Status
            <select name="status" value={form.status} onChange={set}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label>Date applied<input type="date" name="appliedDate" value={form.appliedDate} onChange={set} /></label>
        </div>
        <div className="row">
          <label>Location<input name="location" value={form.location} onChange={set} /></label>
          <label>Salary<input type="number" min="0" name="salary" value={form.salary} onChange={set} /></label>
        </div>
        <div className="row">
          <label>Experience level
            <select name="experienceLevel" value={form.experienceLevel} onChange={set}>
              <option value="">Not specified</option>
              <option>Student</option>
              <option>Fresher</option>
              <option>Experienced</option>
            </select>
          </label>
          <label>Job type
            <select name="jobType" value={form.jobType} onChange={set}>
              <option value="">Not specified</option>
              <option>Internship</option>
              <option>Full-time</option>
              <option>Part-time</option>
            </select>
          </label>
        </div>
        <div className="row">
          <label>Work mode
            <select name="workMode" value={form.workMode} onChange={set}>
              <option value="">Not specified</option>
              <option>Remote</option>
              <option>Hybrid</option>
              <option>On-site</option>
            </select>
          </label>
          <label>Follow-up date<input type="date" name="followUpDate" value={form.followUpDate} onChange={set} /></label>
        </div>
        <label>Skills (comma-separated)<input name="skills" value={form.skills} onChange={set} /></label>
        <label>Job link<input name="link" placeholder="https://…" value={form.link} onChange={set} /></label>
        <label>Job description<textarea name="description" rows="3" maxLength="5000" value={form.description} onChange={set} /></label>
        <label>Eligibility criteria<textarea name="eligibility" rows="2" maxLength="1000" value={form.eligibility} onChange={set} /></label>
        <label>Notes<textarea name="notes" rows="3" value={form.notes} onChange={set} /></label>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}
