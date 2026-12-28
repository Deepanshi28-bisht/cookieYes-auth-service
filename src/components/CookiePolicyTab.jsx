import { useEffect, useMemo, useState } from 'react';
import { cookiePolicyApi } from '../api/cookiePolicyApi';
import { COOKIE_POLICY_LIMITS, findPolicyError } from '../data/policyLimits';
import { generateCookiePolicy } from '../utils/policyGenerator';
import { getErrorMessage } from '../utils/getErrorMessage';
import Loader from './Loader';

const DEVICES = [
  { value: 'desktop', label: 'Desktop', icon: '🖥' },
  { value: 'mobile', label: 'Mobile (375 px)', icon: '▯' },
];

const EMPTY = { companyName: '', contactEmail: '', effectiveDate: '' };

// Generates a cookie policy page from the owner's details and their Cookie
// List. The details are saved per site; the page itself is rebuilt from the
// current Cookie List every time, so the preview always shows the latest cookies.
export default function CookiePolicyTab({ siteId, site, categories, cookies, onDirtyChange, onGoToContent }) {
  const [saved, setSaved] = useState(null); // last saved details (null while loading)
  const [draft, setDraft] = useState(EMPTY);
  const [loadError, setLoadError] = useState('');
  const [device, setDevice] = useState('desktop');
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState(null); // { type, text }

  const load = async () => {
    try {
      const { data } = await cookiePolicyApi.get(siteId);
      const policy = { ...EMPTY, ...data?.data?.policy };
      setSaved(policy);
      setDraft(policy);
    } catch (err) {
      setLoadError(getErrorMessage(err));
    }
  };

  // "Try again" after a failed load: back to the loading state first.
  const retry = () => {
    setLoadError('');
    setSaved(null);
    load();
  };

  useEffect(() => {
    load();
    // Runs once per site: this tab is remounted for another site (see Dashboard's key).
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasChanges = saved !== null && JSON.stringify(draft) !== JSON.stringify(saved);
  const error = findPolicyError(draft);

  useEffect(() => {
    onDirtyChange?.(hasChanges);
  }, [hasChanges, onDirtyChange]);

  const update = (field) => (e) => {
    setMessage(null);
    setDraft((current) => ({ ...current, [field]: e.target.value }));
  };

  // The finished page: what's copied and downloaded.
  const html = useMemo(
    () => generateCookiePolicy({ ...draft, siteName: site?.domain || site?.name, categories, cookies }),
    [draft, site, categories, cookies]
  );
  // The preview fills in placeholders, so the page can be seen before the form is complete.
  const previewHtml = useMemo(
    () =>
      generateCookiePolicy({
        companyName: draft.companyName.trim() || '[Your company name]',
        contactEmail: draft.contactEmail.trim() || '[your contact email]',
        effectiveDate: draft.effectiveDate || '[effective date]',
        siteName: site?.domain || site?.name,
        categories,
        cookies,
      }),
    [draft, site, categories, cookies]
  );

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage(null);
    try {
      const { data } = await cookiePolicyApi.update(siteId, draft);
      const policy = { ...EMPTY, ...data?.data?.policy };
      setSaved(policy);
      setDraft(policy); // shows what the server stored (trimmed)
      setMessage({ type: 'success', text: 'Details saved.' });
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(html);
      setMessage({ type: 'success', text: 'HTML copied. Paste it into a new page on your website.' });
    } catch {
      setMessage({ type: 'error', text: "Couldn't copy to the clipboard. Use Download instead." });
    }
  };

  const handleDownload = () => {
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cookie-policy.html';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  if (loadError) {
    return (
      <div className="empty-state">
        <p>Could not load the cookie policy details. {loadError}</p>
        <button className="btn-blue" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }

  if (saved === null) {
    return (
      <div className="page-loading">
        <Loader label="Loading the cookie policy…" />
      </div>
    );
  }

  return (
    <div className="layout-tab">
      <aside className="layout-settings">
        <form className="layout-card" onSubmit={handleSave} noValidate>
          <h3>Your details</h3>
          <div className="content-field">
            <label htmlFor="policy-company">Company name</label>
            <input
              id="policy-company"
              type="text"
              maxLength={COOKIE_POLICY_LIMITS.companyName}
              value={draft.companyName}
              onChange={update('companyName')}
            />
          </div>
          <div className="content-field">
            <label htmlFor="policy-email">Contact email</label>
            <input
              id="policy-email"
              type="email"
              maxLength={COOKIE_POLICY_LIMITS.contactEmail}
              placeholder="privacy@example.com"
              value={draft.contactEmail}
              onChange={update('contactEmail')}
            />
          </div>
          <div className="content-field">
            <label htmlFor="policy-date">Effective date</label>
            <input id="policy-date" type="date" value={draft.effectiveDate} onChange={update('effectiveDate')} />
          </div>

          {hasChanges && error && <div className="alert error">{error}</div>}
          <button type="submit" className="btn-publish" disabled={!hasChanges || !!error || isSaving}>
            {isSaving ? 'Saving…' : 'Save details'}
          </button>
        </form>

        {cookies.length === 0 && (
          <div className="alert info">
            Your Cookie List has no cookies yet, so the policy has no cookie tables. Add your cookies in the Cookie List
            tab first.
          </div>
        )}

        <section className="layout-card">
          <h3>Use it on your website</h3>
          <div className="policy-actions">
            <button type="button" className="btn-outline" onClick={handleCopy} disabled={!!error}>
              Copy HTML
            </button>
            <button type="button" className="btn-outline" onClick={handleDownload} disabled={!!error}>
              Download
            </button>
          </div>
          {error && <p className="content-hint">Fill in your details to copy or download the page.</p>}
          <p className="content-hint">
            Publish the page on your website, then add its address as the privacy policy link in the{' '}
            <button type="button" className="link-button" onClick={onGoToContent}>
              Content tab
            </button>
            .
          </p>
          <p className="content-hint">
            The policy is built from your current Cookie List. After you change your cookies, copy or download it again
            and update the page on your website.
          </p>
          <p className="content-hint policy-legal">
            This is a starting template, not legal advice. Have it reviewed before you publish.
          </p>
        </section>

        {message && <div className={`alert ${message.type}`}>{message.text}</div>}

        <div className="device-switch" role="radiogroup" aria-label="Preview device">
          {DEVICES.map((d) => (
            <button
              key={d.value}
              type="button"
              className={`device-button ${device === d.value ? 'active' : ''}`}
              title={d.label}
              aria-label={d.label}
              aria-pressed={device === d.value}
              onClick={() => setDevice(d.value)}
            >
              {d.icon}
            </button>
          ))}
        </div>
      </aside>

      <section className="layout-preview">
        {/* sandbox="": no scripts and its own origin, so the page's styles and
            the dashboard's can't affect each other. */}
        <iframe
          className={`policy-preview policy-preview-${device}`}
          title="Cookie policy preview"
          sandbox=""
          srcDoc={previewHtml}
        />
      </section>
    </div>
  );
}
