import { useEffect, useState } from 'react';
import { api } from '../api';

const STAGES = ['Student', 'Fresher', 'Experienced'];

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ q: '', careerStage: '', active: '' });
  const [page, setPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      const params = Object.fromEntries(Object.entries({ ...filters, page }).filter(([, value]) => value !== ''));
      const result = await api.getAdminUsers(params);
      setUsers(result.items);
      setTotalUsers(result.total);
      setTotalPages(result.pages);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(load, 200);
    return () => clearTimeout(timer);
  }, [filters, page]);

  const updateFilter = (event) => {
    setPage(1);
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const viewUser = async (id) => {
    try {
      setError('');
      setSelectedUser(await api.getAdminUser(id));
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const toggleActive = async (user) => {
    try {
      const updated = await api.updateAdminUserStatus(user.id, !user.active);
      setUsers((current) => current.map((item) => item.id === user.id ? { ...item, active: updated.active } : item));
      if (selectedUser?.id === user.id) setSelectedUser((current) => ({ ...current, active: updated.active }));
      setNotice(updated.active ? 'User account activated.' : 'User account deactivated.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const deleteUser = async (user) => {
    if (!window.confirm(`Permanently delete ${user.name} and their applications, interviews, saved jobs, and resumes?`)) return;
    try {
      await api.deleteAdminUser(user.id);
      setUsers((current) => current.filter((item) => item.id !== user.id));
      setTotalUsers((current) => Math.max(0, current - 1));
      if (users.length === 1 && page > 1) setPage((current) => current - 1);
      if (selectedUser?.id === user.id) setSelectedUser(null);
      setNotice('User account and associated private data deleted.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section className="admin-page-content">
      <div className="admin-page-heading">
        <div><h2>User Management</h2><p>Review account status and limited profile information.</p></div>
        <span>{totalUsers.toLocaleString()} accounts</span>
      </div>
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}
      <div className="admin-filter-bar">
        <input name="q" value={filters.q} onChange={updateFilter} placeholder="Search name or email" aria-label="Search users" />
        <select name="careerStage" value={filters.careerStage} onChange={updateFilter} aria-label="Filter by career stage">
          <option value="">All career stages</option>
          {STAGES.map((stage) => <option key={stage}>{stage}</option>)}
        </select>
        <select name="active" value={filters.active} onChange={updateFilter} aria-label="Filter by account status">
          <option value="">All account statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      <section className="admin-panel">
        {loading ? <p className="muted">Loading user accounts…</p> : users.length === 0 ? <p className="muted">No matching user accounts.</p> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Email</th><th>Career stage</th><th>Applications</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{user.careerStage}</td>
                    <td>{user.applicationCount}</td>
                    <td><span className={`admin-status ${user.active ? 'is-active' : 'is-inactive'}`}>{user.active ? 'Active' : 'Inactive'}</span></td>
                    <td>
                      <div className="admin-row-actions">
                        <button className="btn small" onClick={() => viewUser(user.id)}>View details</button>
                        <button className="btn small" onClick={() => toggleActive(user)}>{user.active ? 'Deactivate' : 'Activate'}</button>
                        <button className="btn small danger" onClick={() => deleteUser(user)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {totalPages > 1 && (
          <div className="admin-pagination">
            <button className="btn small" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn small" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)}>Next</button>
          </div>
        )}
      </section>

      {selectedUser && (
        <div className="overlay" onClick={() => setSelectedUser(null)}>
          <section className="modal admin-user-modal" onClick={(event) => event.stopPropagation()}>
            <div className="admin-modal-heading">
              <div><h2>{selectedUser.name}</h2><p>{selectedUser.email} · {selectedUser.careerStage}</p></div>
              <button className="btn small" onClick={() => setSelectedUser(null)}>Close</button>
            </div>
            <p><strong>Account:</strong> {selectedUser.active ? 'Active' : 'Inactive'} · Joined {new Date(selectedUser.createdAt).toLocaleDateString()}</p>
            <h3>Education</h3>
            <p>{[selectedUser.education.degree, selectedUser.education.department, selectedUser.education.school].filter(Boolean).join(' · ') || 'No education details provided.'}</p>
            <p>Graduation: {selectedUser.education.graduationYear || '—'} · CGPA: {selectedUser.education.cgpa ?? '—'} · Percentage: {selectedUser.education.percentage ?? '—'}</p>
            <h3>Skills</h3>
            <p>{selectedUser.skills || 'No skills provided.'}</p>
            <h3>Resume metadata</h3>
            {selectedUser.resumes.length ? (
              <ul className="admin-detail-list">
                {selectedUser.resumes.map((resume) => (
                  <li key={resume._id}>
                    {resume.originalName} · {Math.max(1, Math.round(resume.size / 1024))} KB · Uploaded {new Date(resume.createdAt).toLocaleDateString()}
                    {resume.isPreferred ? ' · Preferred' : ''}
                  </li>
                ))}
              </ul>
            ) : <p>No resumes stored.</p>}
            <h3>Application statistics</h3>
            <div className="admin-status-counts">
              {Object.entries(selectedUser.applicationStats).map(([status, count]) => (
                <span key={status}>{status}: <strong>{count}</strong></span>
              ))}
              <span>Total applications: <strong>{selectedUser.totalApplications}</strong></span>
            </div>
            <p className="muted">Resume files and private application details are not available in this admin view.</p>
          </section>
        </div>
      )}
    </section>
  );
}
