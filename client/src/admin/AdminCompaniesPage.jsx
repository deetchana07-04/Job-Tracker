import { useEffect, useState } from 'react';
import { api } from '../api';

const EMPTY_FORM = { name: '', logoUrl: '', website: '', description: '', industry: '', location: '' };

export default function AdminCompaniesPage() {
  const [companies, setCompanies] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setError('');
      setCompanies(await api.getCompanies());
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  useEffect(() => { load(); }, []);

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const reset = () => { setEditingId(''); setForm(EMPTY_FORM); };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) await api.updateCompany(editingId, form);
      else await api.createCompany(form);
      setNotice(editingId ? 'Company updated.' : 'Company added.');
      reset();
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (company) => {
    if (!window.confirm(`Delete company "${company.name}"?`)) return;
    try {
      await api.deleteCompany(company._id);
      setNotice('Company deleted.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section className="admin-page-content">
      <div className="admin-page-heading">
        <div><h2>Company Management</h2><p>Maintain company profiles and view their associated job listings.</p></div>
      </div>
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}

      <form className="admin-panel admin-form" onSubmit={submit}>
        <h2>{editingId ? 'Edit company' : 'Add company'}</h2>
        <div className="admin-form-grid">
          <label>Company name<input name="name" value={form.name} onChange={update} required maxLength={120} /></label>
          <label>Industry<input name="industry" value={form.industry} onChange={update} maxLength={100} /></label>
          <label>Location<input name="location" value={form.location} onChange={update} maxLength={120} /></label>
          <label>Website<input type="url" name="website" value={form.website} onChange={update} placeholder="https://" /></label>
          <label>Logo URL<input type="url" name="logoUrl" value={form.logoUrl} onChange={update} placeholder="https://" /></label>
          <label className="admin-form-wide">Description<textarea name="description" rows="3" value={form.description} onChange={update} maxLength={3000} /></label>
        </div>
        <div className="admin-form-actions">
          {editingId && <button type="button" className="btn" onClick={reset}>Cancel</button>}
          <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save company' : 'Add company'}</button>
        </div>
      </form>

      <section className="admin-company-list">
        {companies.map((company) => (
          <article className="admin-panel admin-company-card" key={company._id}>
            <header className="admin-company-header">
              <div className="admin-company-title">
                {company.logoUrl && <img src={company.logoUrl} alt="" />}
                <div><h3>{company.name}</h3><span>{[company.industry, company.location].filter(Boolean).join(' · ') || 'Company details not provided'}</span></div>
              </div>
              <div className="admin-row-actions">
                {company.website && <a className="btn small" href={company.website} target="_blank" rel="noopener noreferrer">Website</a>}
                <button className="btn small" onClick={() => { setEditingId(company._id); setForm({ ...EMPTY_FORM, ...company }); }}>Edit</button>
                <button className="btn small danger" onClick={() => remove(company)}>Delete</button>
              </div>
            </header>
            {company.description && <p className="admin-company-description">{company.description}</p>}
            <h4>Associated job listings ({company.jobs.length})</h4>
            {company.jobs.length === 0 ? <p className="muted">No job listings associated.</p> : (
              <ul className="admin-recent-list">
                {company.jobs.map((job) => (
                  <li key={job._id}>
                    <div><strong>{job.title}</strong><span>{job.category} · {job.jobType} · {job.location || company.location}</span></div>
                    <small>{job.active ? 'Active' : 'Inactive'}{job.expired ? ' · Expired' : ''}</small>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
        {companies.length === 0 && <p className="admin-panel muted">No companies have been added.</p>}
      </section>
    </section>
  );
}
