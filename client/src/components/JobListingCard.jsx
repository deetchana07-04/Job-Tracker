function salaryLabel(job) {
  if (job.salaryMin == null && job.salaryMax == null) return 'Salary not listed';
  const format = (amount) => Number(amount).toLocaleString();
  if (job.salaryMin != null && job.salaryMax != null) return `${format(job.salaryMin)}–${format(job.salaryMax)}`;
  if (job.salaryMin != null) return `From ${format(job.salaryMin)}`;
  return `Up to ${format(job.salaryMax)}`;
}

export default function JobListingCard({ job, onSave, onApply, saved = job.isSaved }) {
  return (
    <article className="listing-card">
      <header className="listing-card-header">
        <div>
          <h3>{job.title}</h3>
          <p>{job.company}</p>
        </div>
        <span className="listing-category">{job.category}</span>
      </header>
      <ul className="listing-meta">
        <li>{job.location || 'Location flexible'}</li>
        <li>{salaryLabel(job)}</li>
        <li>{job.experienceLevel}</li>
        <li>{job.jobType}</li>
        <li>{job.workMode}</li>
      </ul>

      <div className="listing-insights">
        {job.match && job.match.percentage != null && (
          <span>Skill match: {job.match.percentage}%</span>
        )}
        {job.eligibilityCheck && (
          <span className={job.eligibilityCheck.eligible ? 'eligible' : 'not-eligible'}>
            {job.eligibilityCheck.eligible ? 'Eligibility: meets listed criteria' : 'Eligibility: review requirements'}
          </span>
        )}
      </div>
      {job.match && job.match.missingSkills.length > 0 && (
        <p className="listing-missing-skills">Skills to develop: {job.match.missingSkills.join(', ')}</p>
      )}
      {job.eligibilityCheck && job.eligibilityCheck.unmet.length > 0 && (
        <p className="listing-missing-skills">{job.eligibilityCheck.unmet.join('. ')}</p>
      )}

      <details className="listing-details">
        <summary>View description and eligibility</summary>
        {job.companyDetails && <p>{job.companyDetails}</p>}
        <p>{job.description}</p>
        {job.requiredSkills?.length > 0 && <p><strong>Required skills:</strong> {job.requiredSkills.join(', ')}</p>}
        {job.eligibility?.qualification && <p><strong>Qualification:</strong> {job.eligibility.qualification}</p>}
        {job.eligibility?.minCgpa != null && <p><strong>Minimum CGPA:</strong> {job.eligibility.minCgpa}</p>}
        {job.eligibility?.minExperienceYears != null && (
          <p><strong>Minimum experience:</strong> {job.eligibility.minExperienceYears} years</p>
        )}
        {job.applicationDeadline && (
          <p><strong>Apply by:</strong> {new Date(job.applicationDeadline).toLocaleDateString()}</p>
        )}
      </details>

      <footer className="listing-card-actions">
        <a href={job.applicationUrl} target="_blank" rel="noopener noreferrer">Open application link</a>
        {onApply && <button className="btn small" onClick={() => onApply(job)}>Track application</button>}
        {onSave && (
          <button className="btn small" onClick={() => onSave(job)}>
            {saved ? 'Remove saved' : 'Save job'}
          </button>
        )}
      </footer>
    </article>
  );
}
