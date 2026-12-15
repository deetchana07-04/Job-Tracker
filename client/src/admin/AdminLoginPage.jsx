import { useEffect, useState } from 'react';
import { api } from '../api';

export default function AdminLoginPage({ navigate, onAuthenticated, onBackToJobSeeker }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [signupAvailable, setSignupAvailable] = useState(false);
  const [signupAvailabilityError, setSignupAvailabilityError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api.getAdminSignupAvailability()
      .then(({ available }) => {
        if (active) setSignupAvailable(available);
      })
      .catch((requestError) => {
        if (active) setSignupAvailabilityError(requestError.message);
      });
    return () => { active = false; };
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { user } = await api.adminLogin({ email, password });
      onAuthenticated(user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page admin-login-page">
      <section className="auth-card" aria-labelledby="admin-login-title">
        <header className="auth-header">
          <h1 className="auth-brand">JobTrack Admin</h1>
          <p className="auth-tagline">Platform administration</p>
        </header>
        <h2 id="admin-login-title">Administrator sign in</h2>
        <form className="auth-form" onSubmit={submit}>
          <label className="auth-field">
            <span>Email address</span>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <p className="auth-field-action">
            <button
              className="auth-link"
              type="button"
              onClick={() => setEmail('admin@gmail.com')}
            >
              Fill test email
            </button>
          </p>
          <label className="auth-field">
            <span>Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          {signupAvailabilityError && <p className="auth-error" role="alert">{signupAvailabilityError}</p>}
          <button className="btn primary auth-submit" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
        {signupAvailable && (
          <p className="auth-switch">
            First time?{' '}
            <button type="button" onClick={() => navigate('/admin/signup')}>
              Create the first admin account
            </button>
          </p>
        )}
        <div className="auth-role-switch" role="group" aria-label="Sign-in role">
          <button type="button" onClick={onBackToJobSeeker}>Job Seeker</button>
          <button type="button" aria-current="page" disabled>Admin</button>
        </div>
      </section>
    </main>
  );
}
