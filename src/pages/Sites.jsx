import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { sitesApi } from '../api/sitesApi';
import { getErrorMessage } from '../utils/getErrorMessage';
import AppHeader from '../components/AppHeader';
import SiteModal from '../components/SiteModal';
import DeleteSiteModal from '../components/DeleteSiteModal';
import Alert from '../components/Alert';
import Loader from '../components/Loader';

const formatDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

// Lists every website on this account. From here the user adds a site,
// opens one to edit its banner, pauses it or deletes it.
export default function Sites() {
  const navigate = useNavigate();
  const [sites, setSites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadFailed, setLoadFailed] = useState(false); // the list itself couldn't be loaded
  const [isAdding, setIsAdding] = useState(false);
  const [editingSite, setEditingSite] = useState(null);
  const [deletingSite, setDeletingSite] = useState(null);
  const [busyId, setBusyId] = useState(null); // site with a pause/resume in flight

  const loadSites = async () => {
    setIsLoading(true);
    setError('');
    setLoadFailed(false);
    try {
      const { data } = await sitesApi.list();
      setSites(data?.data?.sites ?? []);
    } catch (err) {
      setError(getErrorMessage(err));
      setLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSites();
  }, []);

  // Straight into the new site: the next thing the user needs is its snippet.
  const handleCreated = (site) => {
    setIsAdding(false);
    navigate(`/sites/${site.id}`);
  };

  const handleToggleStatus = async (site) => {
    setError('');
    setBusyId(site.id);
    try {
      const status = site.status === 'paused' ? 'active' : 'paused';
      const { data } = await sitesApi.update(site.id, { status });
      const updated = data?.data?.site ?? { ...site, status };
      setSites((current) => current.map((s) => (s.id === site.id ? updated : s)));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleEdited = (updated) => {
    setEditingSite(null);
    setSites((current) => current.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleDeleted = () => {
    const id = deletingSite.id;
    setDeletingSite(null);
    setSites((current) => current.filter((s) => s.id !== id));
  };

  return (
    <div className="app-shell">
      <AppHeader />

      {isLoading ? (
        <main className="cookie-dashboard page-loading">
          <Loader label="Loading your websites…" />
        </main>
      ) : (
      <main className="cookie-dashboard">
        <div className="sites-head">
          <div>
            <h1 className="sites-title">Your websites</h1>
            <p className="auth-subtitle" style={{ margin: 0 }}>
              Each website gets its own Site ID and its own consent banner.
            </p>
          </div>
          {sites.length > 0 && !loadFailed && (
            <button className="btn-blue" onClick={() => setIsAdding(true)}>
              + Add website
            </button>
          )}
        </div>

        <Alert message={error} />

        {loadFailed ? (
          // Not "Add your first website": the sites exist, we just couldn't load them.
          <div className="sites-empty">
            <h2>We couldn't load your websites</h2>
            <p>Check your connection and try again.</p>
            <button className="btn-blue" onClick={loadSites}>
              Try again
            </button>
          </div>
        ) : sites.length === 0 ? (
          <div className="sites-empty">
            <h2>Add your first website</h2>
            <p>Enter its address and we'll create a Site ID and a banner for it.</p>
            <button className="btn-blue" onClick={() => setIsAdding(true)}>
              + Add website
            </button>
          </div>
        ) : (
          <ul className="site-list">
            {sites.map((site) => (
              <li key={site.id} className={`site-card ${site.status === 'paused' ? 'paused' : ''}`}>
                <Link to={`/sites/${site.id}`} className="site-card-main">
                  <span className="site-avatar" aria-hidden="true">
                    {(site.name || site.domain || '?').charAt(0).toUpperCase()}
                  </span>
                  <span className="site-card-text">
                    <span className="site-card-title">
                      <span className="site-card-name">{site.name}</span>
                      <span className={`status-pill ${site.status}`}>{site.status === 'paused' ? 'Paused' : 'Active'}</span>
                    </span>
                    {/* The name defaults to the domain: only show the domain when it adds something. */}
                    {site.domain !== site.name && (
                      <span className="site-card-domain">{site.domain || 'No domain set'}</span>
                    )}
                    <span className="site-card-meta">
                      <span className="site-card-meta-item">
                        Site ID <code className="site-id-chip">{site.publicId}</code>
                      </span>
                      <span className="site-card-meta-item">Added {formatDate(site.createdAt)}</span>
                    </span>
                  </span>
                </Link>
                <div className="site-card-actions">
                  <Link to={`/sites/${site.id}`} className="btn-secondary">
                    Edit banner
                  </Link>
                  <button className="btn-outline" onClick={() => setEditingSite(site)}>
                    Edit
                  </button>
                  <button className="btn-outline" disabled={busyId === site.id} onClick={() => handleToggleStatus(site)}>
                    {site.status === 'paused' ? 'Resume' : 'Pause'}
                  </button>
                  <button className="btn-danger" disabled={busyId === site.id} onClick={() => setDeletingSite(site)}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
      )}

      {isAdding && <SiteModal onCancel={() => setIsAdding(false)} onSaved={handleCreated} />}
      {editingSite && <SiteModal site={editingSite} onCancel={() => setEditingSite(null)} onSaved={handleEdited} />}
      {deletingSite && (
        <DeleteSiteModal site={deletingSite} onCancel={() => setDeletingSite(null)} onDeleted={handleDeleted} />
      )}
    </div>
  );
}
