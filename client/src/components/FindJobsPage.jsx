import { useEffect, useState } from 'react';
import { api } from '../api';
import JobListingCard from './JobListingCard.jsx';

const EMPTY_FILTERS = {
  q: '',
  location: '',
  salaryMin: '',
  salaryMax: '',
  experienceLevel: '',
  jobType: '',
  workMode: '',
  category: '',
  skills: '',
};

export default function FindJobsPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      setJobs(await api.getListings(filters));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [filters]);

  const updateFilter = (event) => {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const toggleSaved = async (job) => {
    try {
      if (job.isSaved) await api.removeSavedJob(job._id);
      else await api.saveJob(job._id);
      setJobs((current) => current.map((item) => (
        item._id === job._id ? { ...item, isSaved: !job.isSaved } : item
      )));
      setNotice(job.isSaved ? 'Removed from Saved Jobs.' : 'Job saved.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const trackApplication = async (job) => {
    try {
      await api.applyToListing(job._id);
      setNotice('Added to My Applications. Open the application link to complete your application.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section className="page-content">
      <div className="page-heading">
        <div>
          <h1>Find Jobs</h1>
          <p>Search current listings managed by JobTrack administrators.</p>
        </div>
      </div>
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}

      <form className="job-search-filters" onSubmit={(event) => event.preventDefault()}>
        <label>Job title, company or keyword
          <input name="q" value={filters.q} onChange={updateFilter} placeholder="e.g. Frontend Developer" />
        </label>
        <label>Location
          <input name="location" value={filters.location} onChange={updateFilter} placeholder="City or region" />
        </label>
        <label>Minimum salary
          <input type="number" min="0" name="salaryMin" value={filters.salaryMin} onChange={updateFilter} />
        </label>
        <label>Maximum salary
          <input type="number" min="0" name="salaryMax" value={filters.salaryMax} onChange={updateFilter} />
        </label>
        <label>Experience level
          <select name="experienceLevel" value={filters.experienceLevel} onChange={updateFilter}>
            <option value="">All levels</option>
            <option>Student</option>
            <option>Fresher</option>
            <option>Experienced</option>
          </select>
        </label>
        <label>Job type
          <select name="jobType" value={filters.jobType} onChange={updateFilter}>
            <option value="">All types</option>
            <option>Internship</option>
            <option>Full-time</option>
            <option>Part-time</option>
          </select>
        </label>
        <label>Work mode
          <select name="workMode" value={filters.workMode} onChange={updateFilter}>
            <option value="">All modes</option>
            <option>Remote</option>
            <option>Hybrid</option>
            <option>On-site</option>
          </select>
        </label>
        <label>Category
          <input name="category" value={filters.category} onChange={updateFilter} placeholder="e.g. Engineering" />
        </label>
        <label>Required skills
          <input name="skills" value={filters.skills} onChange={updateFilter} placeholder="Comma-separated" />
        </label>
        <button type="button" className="btn" onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</button>
      </form>

      <div className="results-heading">
        <h2>Open opportunities</h2>
        <span>{jobs.length} {jobs.length === 1 ? 'result' : 'results'}</span>
      </div>
      {loading ? <p className="muted">Searching listings…</p> : jobs.length === 0 ? (
        <p className="empty inline-empty">No active listings match these filters.</p>
      ) : (
        <div className="listing-grid">
          {jobs.map((job) => (
            <JobListingCard key={job._id} job={job} onSave={toggleSaved} onApply={trackApplication} />
          ))}
        </div>
      )}
    </section>
  );
}
