import { Fragment, useEffect, useState } from 'react';
import { consentLogsApi } from '../api/consentLogsApi';
import { getErrorMessage } from '../utils/getErrorMessage';
import Alert from './Alert';
import Loader from './Loader';

const PAGE_SIZE = 20;
// While the tab is open, fetch the current page again this often.
const AUTO_REFRESH_MS = 30000;

const STATUSES = [
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'partial', label: 'Partially accepted' },
];
const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.value, s.label]));

const ACTION_LABEL = {
  'accept-all': 'Clicked "Accept All"',
  'reject-all': 'Clicked "Reject All"',
  save: 'Saved preferences',
  close: 'Closed the banner',
  optout: 'Used "Do Not Sell" opt-out',
  gpc: 'Opted out by browser signal (GPC)',
};

const NO_FILTERS = { status: '', from: '', to: '', search: '' };

// <input type="date"> gives "2026-12-01". The API wants an instant, so turn
// it into the start / end of that day in the owner's own time zone.
// ("2026-12-01T00:00" without a Z is read as local time.)
const dayStart = (day) => (day ? new Date(`${day}T00:00:00`).toISOString() : '');
const dayEnd = (day) => (day ? new Date(`${day}T23:59:59.999`).toISOString() : '');

const formatDateTime = (iso) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

// Turns the user agent into something short like "Chrome on macOS".
function shortBrowser(userAgent = '') {
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /OPR\//.test(userAgent)
      ? 'Opera'
      : /Firefox\//.test(userAgent)
        ? 'Firefox'
        : /Chrome\//.test(userAgent)
          ? 'Chrome'
          : /Safari\//.test(userAgent)
            ? 'Safari'
            : 'Other browser';
  const os = /Windows/.test(userAgent)
    ? 'Windows'
    : /iPhone|iPad/.test(userAgent)
      ? 'iOS'
      : /Android/.test(userAgent)
        ? 'Android'
        : /Mac OS X/.test(userAgent)
          ? 'macOS'
          : /Linux/.test(userAgent)
            ? 'Linux'
            : '';
  return os ? `${browser} on ${os}` : browser;
}

// The site's Consent Log: every choice visitors made on its banner, newest
// first, with totals, filters, pagination and CSV export.
export default function ConsentLogTab({ siteId, site }) {
  const [filters, setFilters] = useState(NO_FILTERS); // applied filters
  const [searchDraft, setSearchDraft] = useState(''); // typed, applied on Enter
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null); // { key, logs, pagination, summary }
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  // Bumped by the Refresh button and the timer. Not part of queryKey, so a
  // refresh swaps the rows in place instead of dimming the table as "loading".
  const [refreshCount, setRefreshCount] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const query = {
    page,
    limit: PAGE_SIZE,
    status: filters.status,
    from: dayStart(filters.from),
    to: dayEnd(filters.to),
    search: filters.search,
  };
  // Identifies which request the shown result belongs to: while it differs
  // from the current one, a new page is loading.
  const queryKey = JSON.stringify(query);
  const isLoading = !error && result?.key !== queryKey;

  useEffect(() => {
    let cancelled = false; // a newer request (or leaving the tab) wins
    consentLogsApi
      .list(siteId, JSON.parse(queryKey))
      .then(({ data }) => {
        if (cancelled) return;
        setError('');
        setResult({ key: queryKey, ...(data?.data ?? {}) });
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setIsRefreshing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [siteId, queryKey, refreshCount]);

  // New consents show up without leaving the tab. Skipped while the browser
  // tab is in the background, so an idle dashboard doesn't keep polling.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') setRefreshCount((n) => n + 1);
    }, AUTO_REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  const handleRefresh = () => {
    setError('');
    setIsRefreshing(true);
    setRefreshCount((n) => n + 1);
  };

  // Any filter change starts again from page 1.
  const updateFilters = (changes) => {
    setError('');
    setFilters((current) => ({ ...current, ...changes }));
    setPage(1);
  };

  const goToPage = (next) => {
    setError('');
    setPage(next);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    updateFilters({ search: searchDraft.trim() });
  };

  const handleReset = () => {
    setSearchDraft('');
    updateFilters(NO_FILTERS);
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const { status, from, to, search } = query;
      await consentLogsApi.exportCsv(siteId, { status, from, to, search });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsExporting(false);
    }
  };

  const summary = result?.summary || { total: 0, accepted: 0, rejected: 0, partial: 0 };
  const logs = result?.logs || [];
  const pagination = result?.pagination || { page: 1, pages: 1, total: 0 };
  const hasFilters = Object.values(filters).some(Boolean);

  const tiles = [
    { value: '', label: 'All consents', count: summary.total },
    ...STATUSES.map((s) => ({ ...s, count: summary[s.value] })),
  ];

  return (
    <div className="consent-log">
      <div className="consent-log-head">
        <div>
          <h2>Consent Log</h2>
          <p>Every choice visitors made on the banner of {site?.domain || site?.name || 'this website'}. IP addresses are stored anonymised.</p>
        </div>
        <div className="consent-log-actions">
          <button className="btn-outline" onClick={handleRefresh} disabled={isRefreshing}>
            {isRefreshing ? 'Refreshing…' : 'Refresh'}
          </button>
          <button className="btn-secondary" onClick={handleExport} disabled={isExporting || summary.total === 0}>
            {isExporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>
      </div>

      {/* Totals for the current date range and search; click one to filter by it. */}
      <div className="consent-tiles">
        {tiles.map((tile) => (
          <button
            key={tile.value || 'all'}
            className={`consent-tile ${tile.value || 'all'} ${filters.status === tile.value ? 'active' : ''}`}
            onClick={() => updateFilters({ status: tile.value })}
            aria-pressed={filters.status === tile.value}
          >
            <span className="consent-tile-count">{(tile.count ?? 0).toLocaleString()}</span>
            <span className="consent-tile-label">{tile.label}</span>
          </button>
        ))}
      </div>

      <div className="consent-filters">
        <form onSubmit={handleSearch} className="consent-search">
          <label htmlFor="consent-search" className="visually-hidden">
            Search by Consent ID
          </label>
          <input
            type="text"
            id="consent-search"
            placeholder="Search by Consent ID"
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
          />
          <button type="submit" className="btn-outline">
            Search
          </button>
        </form>
        <label className="consent-date">
          From
          <input type="date" id="consent-from" value={filters.from} max={filters.to || undefined} onChange={(e) => updateFilters({ from: e.target.value })} />
        </label>
        <label className="consent-date">
          To
          <input type="date" id="consent-to" value={filters.to} min={filters.from || undefined} onChange={(e) => updateFilters({ to: e.target.value })} />
        </label>
        {hasFilters && (
          <button className="link-button" onClick={handleReset}>
            Clear filters
          </button>
        )}
      </div>

      <Alert message={error} />

      {isLoading && !result ? (
        <Loader label="Loading consent log…" />
      ) : logs.length === 0 ? (
        <div className="empty-state">
          <p>
            {hasFilters
              ? 'No consents match these filters.'
              : 'No consents recorded yet. They appear here as soon as visitors accept, reject or save their preferences on your banner.'}
          </p>
        </div>
      ) : (
        <div className={`consent-table-wrap ${isLoading ? 'is-loading' : ''}`}>
          <table className="cookie-table consent-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Consent ID</th>
                <th>Status</th>
                <th>Categories accepted</th>
                <th>IP address</th>
                <th aria-label="Details" />
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => {
                const isOpen = expandedId === log.id;
                const choices = log.choices ?? [];
                const accepted = choices.filter((c) => c.granted && c.key !== 'necessary');
                return (
                  <Fragment key={log.id}>
                    <tr className={isOpen ? 'open' : ''}>
                      <td className="nowrap">{formatDateTime(log.createdAt)}</td>
                      <td>
                        <button
                          className="consent-id"
                          title="Show this visitor's history"
                          onClick={() => {
                            setSearchDraft(log.consentId);
                            updateFilters({ search: log.consentId, status: '' });
                          }}
                        >
                          {log.consentId}
                        </button>
                      </td>
                      <td>
                        <span className={`consent-status ${log.status}`}>{STATUS_LABEL[log.status]}</span>
                      </td>
                      <td>{accepted.length ? accepted.map((c) => c.label || c.key).join(', ') : 'Necessary only'}</td>
                      <td className="nowrap">{log.ipAddress || '—'}</td>
                      <td>
                        <button
                          className="icon-button"
                          aria-expanded={isOpen}
                          aria-label={isOpen ? 'Hide details' : 'Show details'}
                          onClick={() => setExpandedId(isOpen ? null : log.id)}
                        >
                          {isOpen ? '▴' : '▾'}
                        </button>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="consent-details">
                        <td colSpan={6}>
                          <dl>
                            <dt>Action</dt>
                            <dd>{ACTION_LABEL[log.action] || log.action}</dd>
                            <dt>Banner</dt>
                            <dd>{log.mode === 'us' ? 'US State Laws (opt-out)' : 'GDPR (opt-in)'}</dd>
                            <dt>Page</dt>
                            <dd>{log.pageUrl || '—'}</dd>
                            <dt>Browser</dt>
                            <dd title={log.userAgent}>{shortBrowser(log.userAgent)}</dd>
                            <dt>Categories</dt>
                            <dd className="consent-choices">
                              {choices.map((c) => (
                                <span key={c.key} className={`consent-choice ${c.granted ? 'yes' : 'no'}`}>
                                  {c.granted ? '✓' : '✕'} {c.label || c.key}
                                </span>
                              ))}
                            </dd>
                          </dl>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="consent-pager">
          <button className="btn-outline" disabled={page <= 1 || isLoading} onClick={() => goToPage(page - 1)}>
            ← Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.pages} · {(pagination.total ?? 0).toLocaleString()} consents
          </span>
          <button className="btn-outline" disabled={page >= pagination.pages || isLoading} onClick={() => goToPage(page + 1)}>
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
