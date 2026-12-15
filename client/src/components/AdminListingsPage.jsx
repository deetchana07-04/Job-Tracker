import { useEffect, useState } from 'react';
import { api } from '../api';

const EMPTY_FORM = {
  title: '',
  company: '',
  companyDetails: '',
  location: '',
  salaryMin: '',
  salaryMax: '',
  experienceLevel: 'Fresher',
  jobType: 'Full-time',
  workMode: 'On-site',
  category: '',
  requiredSkills: '',
  qualification: '',
  minCgpa: '',
  minExperienceYears: '',
  description: '',
  applicationDeadline: '',
  applicationUrl: '',
  companyId: '',
  categoryId: '',
  active: true,
  expired: false,
};

function toInputDate(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : '';
}

function toForm(listing) {
  return {
    ...EMPTY_FORM,
    ...listing,
    salaryMin: listing.salaryMin ?? '',
    salaryMax: listing.salaryMax ?? '',
    requiredSkills: (listing.requiredSkills || []).join(', '),
    qualification: listing.eligibility?.qualification || '',
    minCgpa: listing.eligibility?.minCgpa ?? '',
    minExperienceYears: listing.eligibility?.minExperienceYears ?? '',
    applicationDeadline: toInputDate(listing.applicationDeadline),
  };
}

export default function AdminListingsPage({ adminMode = false }) {
  const [listings, setListings] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [totalListings, setTotalListings] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [filters, setFilters] = useState({ q: '', location: '', category: '', jobType: '', state: '' });
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setError('');
      const params = Object.fromEntries(Object.entries({ ...filters, page }).filter(([, value]) => value !== ''));
      const [listingPage, allCompanies, allCategories] = await Promise.all([
        api.getAdminListings(params),
        api.getCompanies(),
        api.getCategories(),
      ]);
      setListings(listingPage.items);
      setTotalListings(listingPage.total);
      setPages(listingPage.pages);
      setCompanies(allCompanies);
      setCategories(allCategories);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  useEffect(() => {
    const timer = setTimeout(load, 200);
    return () => clearTimeout(timer);
  }, [filters, page]);

  const setField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const setFilter = (event) => {
    setPage(1);
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
  };
  const reset = () => { setEditingId(''); setForm(EMPTY_FORM); };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const { companyId, categoryId, ...listingFields } = form;
    const payload = {
      ...listingFields,
      ...(companyId ? { companyId } : {}),
      ...(categoryId ? { categoryId } : {}),
      salaryMin: form.salaryMin === '' ? null : Number(form.salaryMin),
      salaryMax: form.salaryMax === '' ? null : Number(form.salaryMax),
      requiredSkills: form.requiredSkills.split(',').map((skill) => skill.trim()).filter(Boolean),
      eligibility: {
        qualification: form.qualification,
        minCgpa: form.minCgpa === '' ? null : Number(form.minCgpa),
        minExperienceYears: form.minExperienceYears === '' ? null : Number(form.minExperienceYears),
      },
      applicationDeadline: form.applicationDeadline || null,
    };
    try {
      if (editingId) await api.updateListing(editingId, payload);
      else await api.createListing(payload);
      setNotice(editingId ? 'Listing updated.' : 'Listing created.');
      reset();
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (listing) => {
    const message = adminMode
      ? `Permanently delete "${listing.title}" at ${listing.company}? Existing application history will be retained.`
      : `Remove "${listing.title}" at ${listing.company}?`;
    if (!window.confirm(message)) return;
    try {
      if (adminMode) {
        await api.permanentlyDeleteListing(listing._id);
        setNotice('Job listing permanently deleted; applications remain in user history.');
      } else {
        await api.deleteListing(listing._id);
        setNotice('Listing deactivated.');
      }
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const toggleActive = async (listing) => {
    try {
      await api.updateListing(listing._id, { active: !listing.active });
      setNotice(listing.active ? 'Job listing deactivated.' : 'Job listing activated.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const markExpired = async (listing) => {
    try {
      await api.updateListing(listing._id, { expired: !listing.expired });
      setNotice(listing.expired ? 'Job listing marked as open again.' : 'Job listing marked as expired.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const listingCategories = [...new Set([
    ...categories.map((category) => category.name),
    ...listings.map((listing) => listing.category),
  ].filter(Boolean))];

  return (
    <section className={adminMode ? 'admin-page-content' : 'page-content'}>
      <div className={adminMode ? 'admin-page-heading' : 'page-heading'}>
        <div><h2>{adminMode ? 'Job Management' : 'Manage Job Listings'}</h2><p>Add, edit, filter, activate, expire, or remove published opportunities.</p></div>
      </div>
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}

      <form className="panel admin-listing-form" onSubmit={submit}>
        <h2>{editingId ? 'Edit listing' : 'Add a listing'}</h2>
        <div className={adminMode ? 'admin-form-grid' : 'profile-form-grid'}>
          <label>Job title<input name="title" value={form.title} onChange={setField} required maxLength={120} /></label>
          <label>Company<input name="company" value={form.company} onChange={setField} required maxLength={120} /></label>
          <label>Company record
            <select
              name="companyId"
              value={form.companyId}
              onChange={(event) => {
                const company = companies.find((item) => item._id === event.target.value);
                setForm((current) => ({ ...current, companyId: event.target.value, ...(company ? { company: company.name } : {}) }));
              }}
            >
              <option value="">Match by company name or leave unlinked</option>
              {companies.map((company) => <option value={company._id} key={company._id}>{company.name}</option>)}
            </select>
          </label>
          <label>Location<input name="location" value={form.location} onChange={setField} maxLength={120} /></label>
          <label>Category<input name="category" value={form.category} onChange={setField} required maxLength={100} placeholder="Campus placement, Engineering…" /></label>
          <label>Managed category
            <select
              name="categoryId"
              value={form.categoryId}
              onChange={(event) => {
                const category = categories.find((item) => item._id === event.target.value);
                setForm((current) => ({ ...current, categoryId: event.target.value, ...(category ? { category: category.name } : {}) }));
              }}
            >
              <option value="">Match by category name or leave unlinked</option>
              {categories.map((category) => <option value={category._id} key={category._id}>{category.name}</option>)}
            </select>
          </label>
          <label>Experience level
            <select name="experienceLevel" value={form.experienceLevel} onChange={setField}>
              {['Student', 'Fresher', 'Experienced'].map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label>Job type
            <select name="jobType" value={form.jobType} onChange={setField}>
              {['Internship', 'Full-time', 'Part-time'].map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label>Work mode
            <select name="workMode" value={form.workMode} onChange={setField}>
              {['Remote', 'Hybrid', 'On-site'].map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label>Salary minimum<input type="number" min="0" name="salaryMin" value={form.salaryMin} onChange={setField} /></label>
          <label>Salary maximum<input type="number" min="0" name="salaryMax" value={form.salaryMax} onChange={setField} /></label>
          <label>Required skills (comma-separated)<input name="requiredSkills" value={form.requiredSkills} onChange={setField} /></label>
          <label>Minimum CGPA<input type="number" min="0" max="10" step="0.01" name="minCgpa" value={form.minCgpa} onChange={setField} /></label>
          <label>Minimum experience (years)<input type="number" min="0" name="minExperienceYears" value={form.minExperienceYears} onChange={setField} /></label>
          <label>Qualification criteria<input name="qualification" value={form.qualification} onChange={setField} maxLength={200} /></label>
          <label>Application deadline<input type="date" name="applicationDeadline" value={form.applicationDeadline} onChange={setField} /></label>
          <label>Application link<input type="url" name="applicationUrl" value={form.applicationUrl} onChange={setField} required placeholder="https://" /></label>
          <label>Listing status
            <select name="active" value={String(form.active)} onChange={(event) => setForm((current) => ({ ...current, active: event.target.value === 'true' }))}>
              <option value="true">Active</option><option value="false">Inactive</option>
            </select>
          </label>
          <label className="admin-checkbox"><input type="checkbox" checked={Boolean(form.expired)} onChange={(event) => setForm((current) => ({ ...current, expired: event.target.checked }))} /> Mark expired</label>
        </div>
        <label>Company details<textarea name="companyDetails" value={form.companyDetails} onChange={setField} rows="2" maxLength={2000} /></label>
        <label>Job description<textarea name="description" value={form.description} onChange={setField} rows="5" required maxLength={10000} /></label>
        <div className="modal-actions">
          {editingId && <button type="button" className="btn" onClick={reset}>Cancel edit</button>}
          <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Update listing' : 'Publish listing'}</button>
        </div>
      </form>

      <div className="admin-filter-bar">
        <input name="q" value={filters.q} onChange={setFilter} placeholder="Search title or company" aria-label="Search jobs" />
        <input name="location" value={filters.location} onChange={setFilter} placeholder="Filter location" aria-label="Filter by location" />
        <select name="category" value={filters.category} onChange={setFilter} aria-label="Filter by category">
          <option value="">All categories</option>
          {listingCategories.map((category) => <option key={category}>{category}</option>)}
        </select>
        <select name="jobType" value={filters.jobType} onChange={setFilter} aria-label="Filter by job type">
          <option value="">All job types</option>
          {['Internship', 'Full-time', 'Part-time'].map((type) => <option key={type}>{type}</option>)}
        </select>
        <select name="state" value={filters.state} onChange={setFilter} aria-label="Filter by listing state">
          <option value="">All listing states</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="expired">Expired</option>
        </select>
      </div>

      <section className={adminMode ? 'admin-panel admin-listing-table' : 'panel admin-listing-table'}>
        <h2>All listings ({totalListings})</h2>
        {listings.length === 0 ? <p className="muted">No listings match these filters.</p> : listings.map((listing) => {
          const deadlineExpired = listing.applicationDeadline && new Date(listing.applicationDeadline) < new Date();
          const expired = listing.expired || deadlineExpired;
          return (
          <article className="admin-listing-row" key={listing._id}>
            <div>
              <strong>{listing.title}</strong><span>{listing.company} · {listing.category}</span>
              <small>{!listing.active ? 'Inactive' : expired ? 'Expired' : 'Active'} · {listing.jobType} · {listing.location || 'Location not set'}</small>
            </div>
            <div className="interview-actions">
              <button className="btn small" onClick={() => { setEditingId(listing._id); setForm(toForm(listing)); }}>Edit</button>
              <button className="btn small" onClick={() => toggleActive(listing)}>{listing.active ? 'Deactivate' : 'Activate'}</button>
              <button className="btn small" onClick={() => markExpired(listing)}>{listing.expired ? 'Reopen' : 'Mark expired'}</button>
              <button className="btn small danger" onClick={() => remove(listing)}>{adminMode ? 'Delete' : 'Deactivate'}</button>
            </div>
          </article>
          );
        })}
        {pages > 1 && (
          <div className="admin-pagination">
            <button className="btn small" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
            <span>Page {page} of {pages}</span>
            <button className="btn small" disabled={page >= pages} onClick={() => setPage((current) => current + 1)}>Next</button>
          </div>
        )}
      </section>
    </section>
  );
}
