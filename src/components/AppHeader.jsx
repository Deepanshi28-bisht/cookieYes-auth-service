import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SiteSwitcher from './SiteSwitcher';

// The bar at the top of every logged-in page. On a site's dashboard it
// also shows "All websites" and the site switcher.
// confirmLeave(): returns false to cancel leaving the page (the dashboard
// uses it to warn about unpublished banner changes). Defaults to "go".
export default function AppHeader({ currentSiteId, confirmLeave = () => true }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const guardLink = (e) => {
    if (!confirmLeave()) e.preventDefault();
  };

  const handleLogout = async () => {
    if (!confirmLeave()) return;
    await logout();
    navigate('/login');
  };

  return (
    <header className="app-header">
      <div className="app-header-left">
        <Link to="/sites" className="logo" onClick={guardLink}>
          <span className="dot" />
          CookieYes
        </Link>
        {currentSiteId && (
          <>
            <Link to="/sites" className="header-link" onClick={guardLink}>
              ← All websites
            </Link>
            <SiteSwitcher currentSiteId={currentSiteId} confirmLeave={confirmLeave} />
          </>
        )}
      </div>
      <div className="app-header-user">
        <span className="auth-subtitle" style={{ margin: 0 }}>
          {user?.name} {user?.email && `(${user.email})`}
        </span>
        <button className="btn-secondary" onClick={handleLogout}>
          Log Out
        </button>
      </div>
    </header>
  );
}
