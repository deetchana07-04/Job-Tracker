import { useEffect, useState } from 'react';
import { api } from '../api';

export default function AdminSignupPage({ navigate }) {
  const [account, setAccount] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [signupAvailable, setSignupAvailable] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api.getAdminSignupAvailability()
      .then(({ available }) => {
        if (active) setSignupAvailable(available);
      })
      .catch((requestError) => {
        if (active) {
          setSignupAvailable(false);
          setError(requestError.message);
        }
      });
    return () => { active = false; };
  }, []);

  const update = (event) => setAccount((current) => ({
    ...current,
    [event.target.name]: event.target.value,
  }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (account.password !== account.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await api.registerAdminAccount({
        name: account.name,
        email: account.email,
        password: account.password,
      });
      navigate('/admin/login', true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page admin-login-page admin-signup-page">
      <section className="auth-card" aria-labelledby="admin-signup-title">
        <header className="auth-header">
          <h1 className="auth-brand">JobTrack Admin</h1>
          <p className="auth-tagline">Platform administration</p>
        </header>
        <h2 id="admin-signup-title">Create your admin account</h2>
        {signupAvailable === null && <p className="muted">Checking admin account availability…</p>}
        {signupAvailable === false && (
          <>
            <p className="auth-intro">{error || 'An admin account already exists. Sign in to continue.'}</p>
            <p className="auth-switch">
              <button type="button" onClick={() => navigate('/admin/login')}>Admin Sign In</button>
            </p>
          </>
        )}
        {signupAvailable && <form className="auth-form" onSubmit={submit}>
          <label className="auth-field">
            <span>Full name</span>
            <input
              name="name"
              autoComplete="name"
              value={account.name}
              onChange={update}
              minLength={2}
              maxLength={80}
              required
            />
          </label>
          <label className="auth-field">
            <span>Email</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              value={account.email}
              onChange={update}
              maxLength={254}
              required
            />
          </label>
          <label className="auth-field">
            <span>Password</span>
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              value={account.password}
              onChange={update}
              minLength={8}
              required
            />
          </label>
          <label className="auth-field">
            <span>Confirm password</span>
            <input
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={account.confirmPassword}
              onChange={update}
              minLength={8}
              required
            />
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="btn primary auth-submit" disabled={submitting}>
            {submitting ? 'Please wait…' : 'Create Admin Account'}
          </button>
        </form>}
        {signupAvailable && (
          <p className="auth-switch">
            <button type="button" onClick={() => navigate('/admin/login')}>Back to Admin Sign In</button>
          </p>
        )}
      </section>
    </main>
  );
}
