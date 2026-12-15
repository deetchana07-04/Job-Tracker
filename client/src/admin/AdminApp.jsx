import AdminDashboardPage from './AdminDashboardPage.jsx';
import AdminUsersPage from './AdminUsersPage.jsx';
import AdminListingsPage from '../components/AdminListingsPage.jsx';
import AdminCompaniesPage from './AdminCompaniesPage.jsx';
import AdminApplicationsPage from './AdminApplicationsPage.jsx';
import AdminCategoriesPage from './AdminCategoriesPage.jsx';
import AdminAnalyticsPage from './AdminAnalyticsPage.jsx';
import AdminSettingsPage from './AdminSettingsPage.jsx';

const NAVIGATION = [
  ['dashboard', 'Dashboard'],
  ['users', 'User Management'],
  ['jobs', 'Job Management'],
  ['companies', 'Company Management'],
  ['applications', 'Application Management'],
  ['categories', 'Job Categories'],
  ['analytics', 'Reports & Analytics'],
  ['settings', 'Settings'],
];

const PAGE_TITLES = Object.fromEntries(NAVIGATION);

export default function AdminApp({ user, pathname, navigate, onUserUpdated, onLogout, logoutError }) {
  const page = pathname.replace(/^\/admin\/?/, '').split('/')[0] || 'dashboard';
  const activePage = PAGE_TITLES[page] ? page : 'dashboard';

  const renderPage = () => {
    switch (activePage) {
      case 'users': return <AdminUsersPage />;
      case 'jobs': return <AdminListingsPage adminMode />;
      case 'companies': return <AdminCompaniesPage />;
      case 'applications': return <AdminApplicationsPage />;
      case 'categories': return <AdminCategoriesPage />;
      case 'analytics': return <AdminAnalyticsPage />;
      case 'settings': return <AdminSettingsPage user={user} onUserUpdated={onUserUpdated} onLogout={onLogout} />;
      default: return <AdminDashboardPage />;
    }
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <strong>JobTrack</strong>
          <span>Administration</span>
        </div>
        <nav className="admin-nav" aria-label="Admin navigation">
          {NAVIGATION.map(([id, label]) => (
            <button
              key={id}
              className={activePage === id ? 'active' : ''}
              aria-current={activePage === id ? 'page' : undefined}
              onClick={() => navigate(id === 'dashboard' ? '/admin' : `/admin/${id}`)}
            >
              {label}
            </button>
          ))}
          <button className="admin-nav-logout" onClick={onLogout}>Logout</button>
        </nav>
        <div className="admin-sidebar-account">
          <strong>{user.name}</strong>
          <span>{user.email}</span>
          <span className="admin-role-label">Administrator</span>
        </div>
      </aside>
      <main className="admin-main">
        {logoutError && <div className="alert">{logoutError}</div>}
        <header className="admin-topbar">
          <div>
            <span className="admin-eyebrow">Platform administration</span>
            <h1>Admin Dashboard</h1>
          </div>
          <span className="admin-topbar-user">{user.name}</span>
        </header>
        {renderPage()}
      </main>
    </div>
  );
}
