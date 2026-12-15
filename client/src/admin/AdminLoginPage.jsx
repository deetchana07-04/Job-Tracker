import { useEffect, useState } from 'react';
import { api } from '../api';
import { getTestCredentials, testAutofillEnabled } from '../testCredentials.js';

export default function AdminLoginPage({
  navigate,
  initialCredentials,
  onRoleSwitch,
  onAuthenticated,
}) {
  const [email, setEmail] = useState(initialCredentials?.email || '');
  const [password, setPassword] = useState(initialCredentials?.password || '');
  const [error, setError] = useState('');
  const [signupAvailable, setSignupAvailable] = useState(false);
  const [signupAvailabilityError, setSignupAvailabilityError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const testCredentials = getTestCredentials('admin');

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

  const autoLogin = async () => {
    if (!testCredentials) return;
    setEmail(testCredentials.email);
    setPassword(testCredentials.password);
    setError('');
    setSubmitting(true);
    try {
      const { user } = await api.adminLogin(testCredentials);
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
          {testCredentials && (
            <p className="auth-field-action">
              <button
                className="auth-link"
                type="button"
                onClick={autoLogin}
                disabled={submitting}
              >
                Auto Login
              </button>
            </p>
          )}
          {!testCredentials && testAutofillEnabled && (
            <p className="auth-field-action auth-test-help">
              Configure local Admin test credentials to enable autofill.
            </p>
          )}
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
          <button type="button" onClick={() => onRoleSwitch('jobSeeker')}>Job Seeker</button>
          <button type="button" aria-current="page" disabled>Admin</button>
        </div>
      </section>
    </main>
  );
}
