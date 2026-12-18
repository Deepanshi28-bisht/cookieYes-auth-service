import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SiteSwitcher from './SiteSwitcher';

// The bar at the top of every logged-in page. On a site's dashboard it
// also shows "All websites" and the site switcher.
export default function AppHeader({ currentSiteId }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="app-header">
      <div className="app-header-left">
        <Link to="/sites" className="logo">
          <span className="dot" />
          CookieYes
        </Link>
        {currentSiteId && (
          <>
            <Link to="/sites" className="header-link">
              ← All websites
            </Link>
            <SiteSwitcher currentSiteId={currentSiteId} />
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
