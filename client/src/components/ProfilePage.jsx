import { useEffect, useState } from 'react';
import { api } from '../api';

const PROFILE_FIELDS = [
  { name: 'phone', label: 'Phone number', type: 'tel' },
  { name: 'profilePictureUrl', label: 'Profile picture URL', type: 'url' },
  { name: 'school', label: 'College or university', type: 'text' },
  { name: 'degree', label: 'Degree or qualification', type: 'text' },
  { name: 'department', label: 'Department', type: 'text' },
  { name: 'targetRole', label: 'Target role', type: 'text' },
  { name: 'graduationYear', label: 'Graduation year', type: 'number', min: 1950, max: 2100 },
  { name: 'cgpa', label: 'CGPA (out of 10)', type: 'number', min: 0, max: 10, step: 0.01 },
  { name: 'percentage', label: 'Percentage', type: 'number', min: 0, max: 100, step: 0.01 },
  { name: 'workExperience', label: 'Years of work experience', type: 'number', min: 0, max: 60, step: 0.5 },
  { name: 'internshipExperience', label: 'Internship experience', type: 'textarea' },
  { name: 'skills', label: 'Technical skills (comma-separated)', type: 'textarea' },
  { name: 'softSkills', label: 'Soft skills (comma-separated)', type: 'textarea' },
  { name: 'projects', label: 'Projects', type: 'textarea' },
  { name: 'certifications', label: 'Certifications', type: 'textarea' },
  { name: 'achievements', label: 'Achievements', type: 'textarea' },
  { name: 'preferredRoles', label: 'Preferred job roles (comma-separated)', type: 'textarea' },
  { name: 'preferredLocations', label: 'Preferred locations (comma-separated)', type: 'textarea' },
  { name: 'expectedSalary', label: 'Expected salary', type: 'number', min: 0 },
  { name: 'noticePeriod', label: 'Notice period', type: 'text' },
];

export default function ProfilePage({ user, onUserUpdated }) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [profile, setProfile] = useState(user.profile || {});
  const [completion, setCompletion] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.getProfile().then((data) => {
      setName(data.name);
      setEmail(data.email);
      setProfile(data.profile || {});
      onUserUpdated(data);
    }).catch((requestError) => setError(requestError.message));
    api.getDashboard()
      .then((data) => setCompletion(data.profileCompletion))
      .catch((requestError) => setError(requestError.message));
  }, []);

  const update = (event) => {
    const { name: field, value } = event.target;
    setProfile((current) => field === 'workExperience'
      ? { ...current, workExperience: value, yearsExperience: value }
      : { ...current, [field]: value });
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const updated = await api.updateProfile({ name, profile });
      onUserUpdated(updated);
      setNotice('Profile saved.');
      api.getDashboard()
        .then((data) => setCompletion(data.profileCompletion))
        .catch((requestError) => setError(requestError.message));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="page-content">
      <div className="page-heading">
        <div><h1>My Profile</h1><p>Keep your profile up to date for better job matches.</p></div>
        {completion != null && <span className="profile-completion">{completion}% complete</span>}
      </div>
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}
      <form className="panel profile-form" onSubmit={save}>
        <h2>Account details</h2>
        <div className="profile-form-grid">
          <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={80} /></label>
          <label>Email address<input value={email} readOnly /></label>
          <label>Career stage<input value={user.careerStage || 'Not set'} readOnly /></label>
          {PROFILE_FIELDS.map((field) => (
            <label key={field.name}>
              {field.label}
              {field.type === 'textarea' ? (
                <textarea name={field.name} rows="3" value={profile[field.name] || ''} onChange={update} />
              ) : (
                <input
                  type={field.type}
                  name={field.name}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={field.name === 'workExperience'
                    ? (profile.workExperience ?? profile.yearsExperience ?? '')
                    : (profile[field.name] ?? '')}
                  onChange={update}
                />
              )}
            </label>
          ))}
        </div>
        {profile.profilePictureUrl && (
          <img className="profile-picture-preview" src={profile.profilePictureUrl} alt="Profile preview" />
        )}
        <button className="btn primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
      </form>
    </section>
  );
}
