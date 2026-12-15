import { useEffect, useState } from 'react';
import { api } from '../api';

export default function SettingsPage({ onLogout }) {
  const [preferences, setPreferences] = useState({ inApp: true, email: false });
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api.getProfile()
      .then((user) => setPreferences(user.notificationPreferences || { inApp: true, email: false }))
      .catch((requestError) => setError(requestError.message));
  }, []);

  const savePreferences = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const result = await api.updateNotifications(preferences);
      setPreferences(result.notificationPreferences);
      setNotice('Notification preferences saved.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const updatePassword = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice('Password updated.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section className="page-content">
      <div className="page-heading"><div><h1>Settings</h1><p>Manage your account and notification preferences.</p></div></div>
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}

      <div className="settings-grid">
        <form className="panel settings-form" onSubmit={savePreferences}>
          <h2>Notifications</h2>
          <label className="setting-toggle">
            <input
              type="checkbox"
              checked={preferences.inApp}
              onChange={(event) => setPreferences((current) => ({ ...current, inApp: event.target.checked }))}
            />
            <span>In-app reminders</span>
          </label>
          <label className="setting-toggle">
            <input
              type="checkbox"
              checked={preferences.email}
              onChange={(event) => setPreferences((current) => ({ ...current, email: event.target.checked }))}
            />
            <span>Email notification preference</span>
          </label>
          <p className="muted">Email delivery is not configured; follow-up and interview reminders appear in the app.</p>
          <button className="btn primary" type="submit">Save preferences</button>
        </form>

        <form className="panel settings-form" onSubmit={updatePassword}>
          <h2>Change password</h2>
          <label>Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></label>
          <label>New password<input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></label>
          <label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label>
          <button className="btn primary" type="submit">Update password</button>
        </form>

        <section className="panel settings-form">
          <h2>Privacy</h2>
          <p>Your profile and application history are visible only to you. Admins can manage job listings but cannot access private applications.</p>
        </section>

        <section className="panel settings-form">
          <h2>Account</h2>
          <button className="btn danger" onClick={onLogout}>Sign out</button>
        </section>
      </div>
    </section>
  );
}
