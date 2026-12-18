import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sitesApi } from '../api/sitesApi';

// Dropdown in the header that jumps between this account's sites.
// The current site comes from the URL (/sites/:siteId), so switching is
// just a navigation — Dashboard remounts and loads the other site's data.
export default function SiteSwitcher({ currentSiteId, confirmLeave = () => true }) {
  const navigate = useNavigate();
  const [sites, setSites] = useState([]);

  useEffect(() => {
    sitesApi
      .list()
      .then(({ data }) => setSites(data?.data?.sites ?? []))
      .catch(() => setSites([]));
  }, []);

  // Until the list arrives (or with a single site) there's nothing to switch to.
  if (sites.length < 2) return null;

  return (
    <label className="site-switcher">
      <span className="visually-hidden">Website</span>
      {/* Controlled by the URL: if the user cancels, the select stays on this site. */}
      <select
        value={currentSiteId}
        onChange={(e) => {
          if (confirmLeave()) navigate(`/sites/${e.target.value}`);
        }}
      >
        {sites.map((site) => (
          <option key={site.id} value={site.id}>
            {site.name}
            {site.status === 'paused' ? ' (paused)' : ''}
          </option>
        ))}
      </select>
    </label>
  );
}
