import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import AuthPage from './components/AuthPage.jsx';
import DashboardPage from './components/DashboardPage.jsx';
import FindJobsPage from './components/FindJobsPage.jsx';
import ApplicationsPage from './components/ApplicationsPage.jsx';
import SavedJobsPage from './components/SavedJobsPage.jsx';
import ResumesPage from './components/ResumesPage.jsx';
import InterviewsPage from './components/InterviewsPage.jsx';
import PreparationPage from './components/PreparationPage.jsx';
import AnalyticsPage from './components/AnalyticsPage.jsx';
import ProfilePage from './components/ProfilePage.jsx';
import SettingsPage from './components/SettingsPage.jsx';
import AdminListingsPage from './components/AdminListingsPage.jsx';
import AdminLoginPage from './admin/AdminLoginPage.jsx';
import AdminSignupPage from './admin/AdminSignupPage.jsx';
import AdminApp from './admin/AdminApp.jsx';
import { getTestCredentials } from './testCredentials.js';

const NAVIGATION = [
  ['dashboard', 'Dashboard'],
  ['find-jobs', 'Find Jobs'],
  ['applications', 'My Applications'],
  ['saved-jobs', 'Saved Jobs'],
  ['resumes', 'Resume Manager'],
  ['interviews', 'Interview Calendar'],
  ['preparation', 'Interview Preparation'],
  ['analytics', 'Career Analytics'],
  ['profile', 'My Profile'],
  ['settings', 'Settings'],
];
const isAdminPath = (path) => path === '/admin' || path.startsWith('/admin/');

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [authAttempt, setAuthAttempt] = useState(0);
  const [page, setPage] = useState('dashboard');
  const [logoutError, setLogoutError] = useState('');
  const [initialLoginCredentials, setInitialLoginCredentials] = useState(null);
  const [pathname, setPathname] = useState(window.location.pathname);

  const navigate = useCallback((path, replace = false) => {
    if (window.location.pathname !== path) {
      if (replace) window.history.replaceState({}, '', path);
      else window.history.pushState({}, '', path);
    }
    setPathname(path);
  }, []);

  const selectAuthRole = useCallback((role) => {
    setInitialLoginCredentials(getTestCredentials(role));
    navigate(role === 'admin' ? '/admin/login' : '/');
  }, [navigate]);

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    let active = true;
    api.getCurrentUser()
      .then(({ user: currentUser }) => {
        if (active) {
          setUser(currentUser);
          setAuthError('');
        }
      })
      .catch((e) => {
        if (!active) return;
        if (e.status === 401) {
          setUser(null);
          setAuthError('');
        } else {
          setAuthError(e.message);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => { active = false; };
  }, [authAttempt]);

  useEffect(() => {
    if (authLoading) return;
    if (user?.role === 'admin' && pathname === '/admin/login') navigate('/admin', true);
    else if (user?.role === 'admin' && !isAdminPath(pathname)) navigate('/admin', true);
    else if (user && user.role !== 'admin' && isAdminPath(pathname)) navigate('/', true);
  }, [authLoading, navigate, pathname, user]);

  const signOut = async () => {
    try {
      setLogoutError('');
      await api.logout();
      setUser(null);
    } catch (error) {
      setLogoutError(error.message);
    }
  };

  const renderPage = () => {
    switch (page) {
      case 'find-jobs': return <FindJobsPage />;
      case 'applications': return <ApplicationsPage />;
      case 'saved-jobs': return <SavedJobsPage />;
      case 'resumes': return <ResumesPage />;
      case 'interviews': return <InterviewsPage />;
      case 'preparation': return <PreparationPage />;
      case 'analytics': return <AnalyticsPage />;
      case 'profile': return <ProfilePage user={user} onUserUpdated={setUser} />;
      case 'settings': return <SettingsPage onLogout={signOut} />;
      case 'admin-listings': return <AdminListingsPage />;
      default: return <DashboardPage user={user} />;
    }
  };

  if (authLoading) {
    return <main className="auth-page"><p className="muted">Checking your session…</p></main>;
  }

  if (authError) {
    return (
      <main className="auth-page">
        <section className="auth-card" role="alert">
          <h1>Can’t connect to JobTrack</h1>
          <p className="auth-intro">{authError}</p>
          <button className="btn primary auth-submit" onClick={() => {
            setAuthLoading(true);
            setAuthAttempt((attempt) => attempt + 1);
          }}>
            Try again
          </button>
        </section>
      </main>
    );
  }

  const isAdminRoute = isAdminPath(pathname);
  if (user?.role === 'admin' && !isAdminRoute) {
    return <main className="auth-page"><p className="muted">Opening the Admin Dashboard…</p></main>;
  }
  if (user && user.role !== 'admin' && isAdminRoute) {
    return <main className="auth-page"><p className="muted">Returning to your Job Seeker Dashboard…</p></main>;
  }
  if (isAdminRoute && user?.role === 'admin') {
    return (
      <AdminApp
        user={user}
        pathname={pathname}
        navigate={navigate}
        onUserUpdated={setUser}
        onLogout={signOut}
        logoutError={logoutError}
      />
    );
  }
  if (isAdminRoute && !user) {
    if (pathname === '/admin/signup') {
      return <AdminSignupPage navigate={navigate} />;
    }
    return (
      <AdminLoginPage
        navigate={navigate}
        initialCredentials={initialLoginCredentials}
        onRoleSwitch={selectAuthRole}
        onBackToJobSeeker={() => navigate('/')}
        onAuthenticated={(authenticatedUser) => {
          setInitialLoginCredentials(null);
          setUser(authenticatedUser);
          navigate(authenticatedUser.role === 'admin' ? '/admin' : '/');
        }}
      />
    );
  }
  if (!user) return <AuthPage
    navigate={navigate}
    initialCredentials={initialLoginCredentials}
    onRoleSwitch={selectAuthRole}
    onAuthenticated={(authenticatedUser) => {
      setInitialLoginCredentials(null);
    setUser(authenticatedUser);
    setPage('dashboard');
    navigate(authenticatedUser.role === 'admin' ? '/admin' : '/');
  }} />;

  return (
    <div className="platform-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <strong>JobTrack</strong>
          <span>Job search workspace</span>
        </div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAVIGATION.map(([id, label]) => (
            <button
              key={id}
              className={page === id ? 'active' : ''}
              aria-current={page === id ? 'page' : undefined}
              onClick={() => setPage(id)}
            >
              {label}
            </button>
          ))}
          {user.role === 'admin' && (
            <button
              className={page === 'admin-listings' ? 'active' : ''}
              aria-current={page === 'admin-listings' ? 'page' : undefined}
              onClick={() => setPage('admin-listings')}
            >
              Manage Job Listings
            </button>
          )}
        </nav>
        <div className="sidebar-account">
          <strong>{user.name}</strong>
          <span>{user.careerStage || user.email}</span>
          <button className="sidebar-signout" onClick={signOut}>Sign out</button>
        </div>
      </aside>
      <main className="platform-main">
        {logoutError && <div className="alert">{logoutError}</div>}
        {renderPage()}
      </main>
    </div>
  );
}
