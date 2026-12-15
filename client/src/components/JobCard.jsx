import { STATUSES } from '../api';

export default function JobCard({ job, onEdit, onDelete, onStatus }) {
  const date = job.appliedDate ? new Date(job.appliedDate).toLocaleDateString() : '';
  return (
    <article className="card">
      <div className="card-top">
        <div>
          <h3>{job.role}</h3>
          <p className="company">{job.company}</p>
        </div>
        <span className={`badge ${job.status}`}>{job.status}</span>
      </div>

      <ul className="meta">
        {job.location && <li>📍 {job.location}</li>}
        {job.salary != null && <li>💰 {job.salary.toLocaleString()}</li>}
        {date && <li>📅 {date}</li>}
      </ul>

      {job.notes && <p className="notes">{job.notes}</p>}
      {job.followUpDate && (
        <p className="follow-up-date">
          Follow up: {new Date(job.followUpDate).toLocaleDateString()}
        </p>
      )}
      {job.link && (
        <a href={job.link} target="_blank" rel="noreferrer" className="link">View posting ↗</a>
      )}
      {job.timeline?.length > 0 && (
        <details className="application-timeline">
          <summary>Application history ({job.timeline.length})</summary>
          <ol>
            {job.timeline.slice().reverse().map((event, index) => (
              <li key={`${event.status}-${event.changedAt}-${index}`}>
                <strong>{event.status}</strong>
                <time dateTime={event.changedAt}>{new Date(event.changedAt).toLocaleString()}</time>
                {event.note && <span>{event.note}</span>}
              </li>
            ))}
          </ol>
        </details>
      )}

      <div className="card-actions">
        <select value={job.status} onChange={(e) => onStatus(job, e.target.value)} aria-label="Change status">
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="btn small" onClick={() => onEdit(job)}>Edit</button>
        <button className="btn small danger" onClick={() => onDelete(job)}>Delete</button>
      </div>
    </article>
  );
}
