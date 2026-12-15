import { useEffect, useState } from 'react';
import { api } from '../api';

function formatSize(bytes) {
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function ResumesPage() {
  const [resumes, setResumes] = useState([]);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    try {
      setError('');
      setResumes(await api.getResumes());
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  useEffect(() => { load(); }, []);

  const upload = async (event) => {
    event.preventDefault();
    if (!file) {
      setError('Choose a PDF file to upload.');
      return;
    }
    const formData = new FormData();
    formData.append('resume', file);
    formData.append('preferred', resumes.length === 0 ? 'true' : 'false');
    setUploading(true);
    setError('');
    try {
      await api.uploadResume(formData);
      setFile(null);
      event.target.reset();
      setNotice('Resume uploaded.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUploading(false);
    }
  };

  const prefer = async (resume) => {
    try {
      await api.setPreferredResume(resume._id);
      setNotice('Preferred resume updated.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const remove = async (resume) => {
    if (!window.confirm(`Delete "${resume.originalName}"?`)) return;
    try {
      await api.deleteResume(resume._id);
      setNotice('Resume deleted.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section className="page-content">
      <div className="page-heading">
        <div><h1>Resume Manager</h1><p>Keep multiple PDF versions and choose the resume you prefer to use.</p></div>
      </div>
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}

      <form className="panel resume-upload-form" onSubmit={upload}>
        <label>Upload or update a PDF resume (maximum 10 MB; uploads are kept as versions)
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => setFile(event.target.files[0] || null)}
          />
        </label>
        <button className="btn primary" disabled={uploading}>{uploading ? 'Uploading…' : 'Upload resume'}</button>
      </form>

      {resumes.length === 0 ? <p className="empty inline-empty">No resumes uploaded yet.</p> : (
        <div className="resume-list">
          {resumes.map((resume) => (
            <article className="resume-row" key={resume._id}>
              <div>
                <h2>{resume.originalName}</h2>
                <p>{formatSize(resume.size)} · Uploaded {new Date(resume.createdAt).toLocaleDateString()}</p>
                {resume.isPreferred && <span className="resume-preferred">Preferred resume</span>}
              </div>
              <div className="resume-actions">
                <a className="btn small" href={`/api/resumes/${resume._id}/download`}>Download</a>
                {!resume.isPreferred && <button className="btn small" onClick={() => prefer(resume)}>Set preferred</button>}
                <button className="btn small danger" onClick={() => remove(resume)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
