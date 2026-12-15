import { useState } from 'react';
import { api } from '../api';
import { getTestCredentials, testAutofillEnabled } from '../testCredentials.js';

const CAREER_STAGES = [
  {
    value: 'Student',
    description: 'Campus placement opportunities.',
    fields: [
      { name: 'school', label: 'School or college', type: 'text', maxLength: 120 },
      { name: 'degree', label: 'Degree or field of study', type: 'text', maxLength: 120 },
      { name: 'graduationYear', label: 'Expected graduation year', type: 'number', min: 1950, max: 2100 },
    ],
  },
  {
    value: 'Fresher',
    description: 'Entry-level jobs and internships.',
    fields: [
      { name: 'degree', label: 'Degree or field of study', type: 'text', maxLength: 120 },
      { name: 'graduationYear', label: 'Graduation year', type: 'number', min: 1950, max: 2100 },
      { name: 'skills', label: 'Skills (comma-separated)', type: 'text', maxLength: 500 },
    ],
  },
  {
    value: 'Experienced',
    description: 'Jobs based on your skills and experience.',
    fields: [
      { name: 'yearsExperience', label: 'Years of experience', type: 'number', min: 0, max: 60, step: 0.5 },
      { name: 'skills', label: 'Skills (comma-separated)', type: 'text', maxLength: 500 },
      { name: 'targetRole', label: 'Target role', type: 'text', maxLength: 120 },
    ],
  },
];

export default function AuthPage({
  navigate,
  initialCredentials,
  onRoleSwitch,
  onAuthenticated,
}) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(initialCredentials?.email || '');
  const [password, setPassword] = useState(initialCredentials?.password || '');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [careerStage, setCareerStage] = useState('');
  const [profile, setProfile] = useState({});
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const isRegistering = mode === 'register';
  const selectedCareerStage = CAREER_STAGES.find((stage) => stage.value === careerStage);
  const testCredentials = getTestCredentials('jobSeeker');

  const switchMode = () => {
    setMode(isRegistering ? 'login' : 'register');
    setError('');
    setFieldErrors({});
    setNotice('');
    setCareerStage('');
    setProfile({});
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');

    const errors = {};
    if (!email.trim()) errors.email = 'Enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!password) errors.password = 'Enter your password.';
    if (isRegistering && (name.trim().length < 2 || name.trim().length > 80)) {
      errors.name = 'Name must be between 2 and 80 characters.';
    }
    if (isRegistering && !careerStage) errors.careerStage = 'Choose your current career stage.';
    if (isRegistering && password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    if (isRegistering && password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const result = isRegistering
        ? await api.register({ name, email, password, careerStage, profile })
        : await api.login({ email, password });
      onAuthenticated(result.user);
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
      const { user } = await api.login(testCredentials);
      onAuthenticated(user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <header className="auth-header">
          <h1 className="auth-brand">JobTrack</h1>
          <p className="auth-tagline">Keep your job search organized.</p>
        </header>

        <h2 id="auth-title">{isRegistering ? 'Create your account' : 'Log in'}</h2>

        <form className="auth-form" onSubmit={submit} noValidate>
          {isRegistering && (
            <label className="auth-field">
              <span>Full name</span>
              <input
                type="text"
                autoComplete="name"
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                required
              />
              {fieldErrors.name && <span className="auth-field-error" id="name-error">{fieldErrors.name}</span>}
            </label>
          )}
          {isRegistering && (
            <>
              <label className="auth-field">
                <span>Career stage</span>
                <select
                  value={careerStage}
                  onChange={(event) => {
                    setCareerStage(event.target.value);
                    setProfile({});
                  }}
                  aria-invalid={Boolean(fieldErrors.careerStage)}
                  aria-describedby={fieldErrors.careerStage ? 'career-stage-error' : undefined}
                  required
                >
                  <option value="">Select your career stage</option>
                  {CAREER_STAGES.map((stage) => <option key={stage.value} value={stage.value}>{stage.value}</option>)}
                </select>
                {fieldErrors.careerStage && (
                  <span className="auth-field-error" id="career-stage-error">{fieldErrors.careerStage}</span>
                )}
              </label>
              {selectedCareerStage && (
                <>
                  <p className="career-stage-description">{selectedCareerStage.description}</p>
                  {selectedCareerStage.fields.map((field) => (
                    <label className="auth-field" key={field.name}>
                      <span>{field.label} <span className="optional-label">(optional)</span></span>
                      <input
                        type={field.type}
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        maxLength={field.maxLength}
                        value={profile[field.name] || ''}
                        onChange={(event) => setProfile((current) => ({
                          ...current,
                          [field.name]: event.target.value,
                        }))}
                      />
                    </label>
                  ))}
                </>
              )}
            </>
          )}
          <label className="auth-field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'email-error' : undefined}
              required
            />
            {fieldErrors.email && <span className="auth-field-error" id="email-error">{fieldErrors.email}</span>}
          </label>
          {!isRegistering && testCredentials && (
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
          {!isRegistering && !testCredentials && testAutofillEnabled && (
            <p className="auth-field-action auth-test-help">
              Configure local Job Seeker test credentials to enable autofill.
            </p>
          )}
          <label className="auth-field">
            <span>Password</span>
            <span className="auth-password-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={isRegistering ? 'new-password' : 'current-password'}
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                required
              />
              <button
                className="auth-show-password"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </span>
            {fieldErrors.password && <span className="auth-field-error" id="password-error">{fieldErrors.password}</span>}
          </label>
          {isRegistering && (
            <label className="auth-field">
              <span>Confirm password</span>
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={fieldErrors.confirmPassword ? 'confirm-password-error' : undefined}
                required
              />
              {fieldErrors.confirmPassword && (
                <span className="auth-field-error" id="confirm-password-error">{fieldErrors.confirmPassword}</span>
              )}
            </label>
          )}

          {!isRegistering && (
            <div className="auth-options">
              <label className="auth-remember">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span>Remember me</span>
              </label>
              <a
                className="auth-link"
                href="#forgot-password"
                onClick={(event) => {
                  event.preventDefault();
                  setNotice('Password reset is not available yet. Please contact your JobTrack administrator.');
                }}
              >
                Forgot password?
              </a>
            </div>
          )}

          {notice && <p className="auth-notice" role="status">{notice}</p>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="btn primary auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegistering ? 'Create account' : 'Login'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegistering ? 'Already have an account?' : "Don't have an account?"}
          {' '}
          <button type="button" onClick={switchMode}>
            {isRegistering ? 'Sign in' : 'Sign Up'}
          </button>
        </p>
        <div className="auth-role-switch" role="group" aria-label="Sign-in role">
          <button type="button" aria-current="page" disabled>Job Seeker</button>
          <button type="button" onClick={() => onRoleSwitch('admin')}>Admin</button>
        </div>
      </section>
    </main>
  );
}
