import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import JobListingCard from './JobListingCard.jsx';

export default function SavedJobsPage() {
  const [savedJobs, setSavedJobs] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    try {
      setError('');
      setSavedJobs(await api.getSavedJobs());
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  useEffect(() => { load(); }, []);

  const categories = useMemo(() => (
    [...new Set(savedJobs.map((saved) => saved.listing?.category).filter(Boolean))]
  ), [savedJobs]);

  const filtered = savedJobs.filter(({ listing }) => {
    if (!listing) return false;
    const text = `${listing.title} ${listing.company} ${listing.category}`.toLowerCase();
    return text.includes(search.toLowerCase()) && (!category || listing.category === category);
  });

  const remove = async (job) => {
    try {
      await api.removeSavedJob(job._id);
      setSavedJobs((current) => current.filter((saved) => saved.listing?._id !== job._id));
      setNotice('Job removed from Saved Jobs.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const apply = async (job) => {
    try {
      await api.applyToSavedJob(job._id);
      setSavedJobs((current) => current.filter((saved) => saved.listing?._id !== job._id));
      setNotice('Moved to My Applications. Open the listing link to complete the application.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section className="page-content">
      <div className="page-heading">
        <div><h1>Saved Jobs</h1><p>Review and manage the opportunities you bookmarked.</p></div>
      </div>
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}
      <div className="toolbar application-toolbar">
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search saved jobs" />
        <select value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="">All categories</option>
          {categories.map((value) => <option key={value}>{value}</option>)}
        </select>
      </div>
      {filtered.length === 0 ? <p className="empty inline-empty">No saved jobs match your search.</p> : (
        <div className="listing-grid">
          {filtered.map(({ listing }) => (
            <JobListingCard
              key={listing._id}
              job={listing}
              saved
              onSave={remove}
              onApply={apply}
            />
          ))}
        </div>
      )}
    </section>
  );
}
