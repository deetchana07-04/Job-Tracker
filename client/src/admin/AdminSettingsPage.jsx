import { useEffect, useState } from 'react';
import { api } from '../api';

export default function AdminSettingsPage({ user, onUserUpdated, onLogout }) {
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    currentPassword: '',
    notificationPreferences: { inApp: true, email: false },
  });
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api.getAdminSettings()
      .then((settings) => setForm((current) => ({ ...current, ...settings, currentPassword: '' })))
      .catch((requestError) => setError(requestError.message));
  }, []);

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const updatePreference = (event) => {
    const { name, checked } = event.target;
    setForm((current) => ({
      ...current,
      notificationPreferences: { ...current.notificationPreferences, [name]: checked },
    }));
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const { currentPassword, ...settings } = form;
      const updated = await api.updateAdminSettings({
        ...settings,
        ...(form.email.trim().toLowerCase() !== user.email.toLowerCase() ? { currentPassword } : {}),
      });
      onUserUpdated({ ...user, ...updated });
      setForm((current) => ({ ...current, ...updated, currentPassword: '' }));
      setNotice('Admin profile and preferences saved.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }
    try {
      await api.updateAdminPassword({ currentPassword: password, newPassword });
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice('Admin password changed.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section className="admin-page-content">
      <div className="admin-page-heading">
        <div><h2>Admin Settings</h2><p>Update your administrator account and notification preferences.</p></div>
      </div>
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}
      <div className="admin-settings-grid">
        <form className="admin-panel admin-form" onSubmit={saveSettings}>
          <h2>Admin profile</h2>
          <label>Name<input name="name" value={form.name} onChange={update} required minLength={2} maxLength={80} /></label>
          <label>Email address<input name="email" type="email" value={form.email} onChange={update} required maxLength={254} /></label>
          {form.email.trim().toLowerCase() !== user.email.toLowerCase() && (
            <label>Current password (required to change email)
              <input type="password" autoComplete="current-password" value={form.currentPassword} onChange={(event) => setForm((current) => ({ ...current, currentPassword: event.target.value }))} required />
            </label>
          )}
          <h3>Notification preferences</h3>
          <label className="admin-checkbox"><input type="checkbox" name="inApp" checked={form.notificationPreferences.inApp} onChange={updatePreference} /> In-app notifications</label>
          <label className="admin-checkbox"><input type="checkbox" name="email" checked={form.notificationPreferences.email} onChange={updatePreference} /> Email notifications preference</label>
          <p className="muted">Email delivery is not configured in this deployment.</p>
          <button className="btn primary">Save settings</button>
        </form>

        <form className="admin-panel admin-form" onSubmit={changePassword}>
          <h2>Change password</h2>
          <label>Current password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          <label>New password<input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></label>
          <label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label>
          <button className="btn primary">Update password</button>
          <div className="admin-privacy-note">
            <h3>Privacy & access</h3>
            <p>Admin views show aggregate application trends and limited candidate profile metadata. Resume files and private application notes are not exposed.</p>
          </div>
          <button className="btn danger" type="button" onClick={onLogout}>Logout</button>
        </form>
      </div>
    </section>
  );
}
