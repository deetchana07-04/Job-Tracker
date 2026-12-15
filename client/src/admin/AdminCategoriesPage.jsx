import { useEffect, useState } from 'react';
import { api } from '../api';

const EMPTY_FORM = { name: '', description: '' };

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setError('');
      setCategories(await api.getCategories());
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
      if (editingId) await api.updateCategory(editingId, form);
      else await api.createCategory(form);
      setNotice(editingId ? 'Category updated.' : 'Category added.');
      reset();
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (category) => {
    if (!window.confirm(`Delete category "${category.name}"?`)) return;
    try {
      await api.deleteCategory(category._id);
      setNotice('Category deleted.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section className="admin-page-content">
      <div className="admin-page-heading">
        <div><h2>Job Categories</h2><p>Organize job listings by the career areas candidates search.</p></div>
      </div>
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}
      <form className="admin-panel admin-form" onSubmit={submit}>
        <h2>{editingId ? 'Edit category' : 'Add category'}</h2>
        <div className="admin-form-grid">
          <label>Category name<input name="name" value={form.name} onChange={update} required maxLength={100} /></label>
          <label>Description<input name="description" value={form.description} onChange={update} maxLength={500} /></label>
        </div>
        <div className="admin-form-actions">
          {editingId && <button type="button" className="btn" onClick={reset}>Cancel</button>}
          <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save category' : 'Add category'}</button>
        </div>
      </form>

      <div className="admin-category-grid">
        {categories.map((category) => (
          <article className="admin-panel" key={category._id}>
            <header className="admin-category-header">
              <div><h3>{category.name}</h3><span>{category.jobCount} associated jobs</span></div>
              <div className="admin-row-actions">
                <button className="btn small" onClick={() => { setEditingId(category._id); setForm({ name: category.name, description: category.description || '' }); }}>Edit</button>
                <button className="btn small danger" onClick={() => remove(category)}>Delete</button>
              </div>
            </header>
            {category.description && <p>{category.description}</p>}
            {category.jobs.length ? (
              <ul className="admin-recent-list">
                {category.jobs.map((job) => (
                  <li key={job._id}><div><strong>{job.title}</strong><span>{job.company} · {job.jobType}</span></div><small>{job.active ? 'Active' : 'Inactive'}</small></li>
                ))}
              </ul>
            ) : <p className="muted">No listings use this category.</p>}
          </article>
        ))}
        {categories.length === 0 && <p className="admin-panel muted">No categories have been created.</p>}
      </div>
    </section>
  );
}
