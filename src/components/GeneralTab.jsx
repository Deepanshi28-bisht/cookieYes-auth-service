import { useEffect, useMemo, useState } from 'react';
import BannerPreview from './BannerPreview';
import { CONSENT_TEMPLATES, GEO_TARGETS, MIN_EXPIRY_DAYS, MAX_EXPIRY_DAYS } from '../data/bannerContent';
import { COUNTRIES, countryName } from '../data/countries';
import { getErrorMessage } from '../utils/getErrorMessage';

const DEVICES = [
  { value: 'desktop', label: 'Desktop', icon: '🖥' },
  { value: 'tablet', label: 'Tablet', icon: '▭' },
  { value: 'mobile', label: 'Mobile', icon: '▯' },
];

const REGIONS = [
  { value: 'eu', label: 'EU visitor (GDPR)' },
  { value: 'us', label: 'US visitor (US State Laws)' },
];

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const sameCountries = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

export default function GeneralTab({ publishedGeneral, layout, colors, content, categories, cookies, onPublish, onDirtyChange }) {
  // consentExpiryDays is kept as typed text while editing, so the box can be cleared.
  const [draft, setDraft] = useState({
    ...publishedGeneral,
    geoCountries: publishedGeneral.geoCountries ?? [],
    consentExpiryDays: String(publishedGeneral.consentExpiryDays ?? ''),
    // ?? false: an older server doesn't send this field yet.
    googleConsentMode: publishedGeneral.googleConsentMode ?? false,
    respectGpc: publishedGeneral.respectGpc ?? true,
  });
  const [showAdvanced, setShowAdvanced] = useState(publishedGeneral.reloadOnConsent);
  const [countrySearch, setCountrySearch] = useState('');
  const [region, setRegion] = useState('eu');
  const [device, setDevice] = useState('desktop');
  const [isPublishing, setIsPublishing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }

  const template = CONSENT_TEMPLATES.find((t) => t.value === draft.consentTemplate) || CONSENT_TEMPLATES[0];
  const usesOptOut = draft.consentTemplate !== 'gdpr';

  const expiryDays = Number(draft.consentExpiryDays);
  const isExpiryValid =
    /^\d+$/.test(draft.consentExpiryDays) && expiryDays >= MIN_EXPIRY_DAYS && expiryDays <= MAX_EXPIRY_DAYS;
  const isGeoValid = draft.geoTarget !== 'countries' || draft.geoCountries.length > 0;

  const hasChanges =
    draft.consentTemplate !== publishedGeneral.consentTemplate ||
    draft.geoTarget !== publishedGeneral.geoTarget ||
    !sameCountries(draft.geoCountries, publishedGeneral.geoCountries ?? []) ||
    draft.showBanner !== publishedGeneral.showBanner ||
    expiryDays !== publishedGeneral.consentExpiryDays ||
    draft.reloadOnConsent !== publishedGeneral.reloadOnConsent ||
    draft.googleConsentMode !== (publishedGeneral.googleConsentMode ?? false) ||
    draft.respectGpc !== (publishedGeneral.respectGpc ?? true);

  useEffect(() => {
    onDirtyChange?.(hasChanges);
  }, [hasChanges, onDirtyChange]);

  const dnsSnippet = `<a href='javascript:void(0)' onclick='revisitCkyConsent()'>${escapeHtml(content?.optOut?.linkLabel ?? '')}</a>`;

  const matchingCountries = useMemo(() => {
    const query = countrySearch.trim().toLowerCase();
    if (!query) return COUNTRIES;
    return COUNTRIES.filter((c) => c.name.toLowerCase().includes(query) || c.code.toLowerCase() === query);
  }, [countrySearch]);

  const update = (changes) => {
    setMessage(null);
    setDraft((current) => ({ ...current, ...changes }));
  };

  const toggleCountry = (code) => {
    const selected = draft.geoCountries.includes(code)
      ? draft.geoCountries.filter((c) => c !== code)
      : [...draft.geoCountries, code];
    update({ geoCountries: selected });
  };

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(dnsSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMessage({ type: 'error', text: 'Could not copy. Select the code and copy it manually.' });
    }
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    setMessage(null);
    // Read before publishing: afterwards publishedGeneral already has the new value.
    const gcmChanged = draft.googleConsentMode !== (publishedGeneral.googleConsentMode ?? false);
    try {
      await onPublish({ ...draft, consentExpiryDays: expiryDays });
      // banner.js reads Google Consent Mode from the snippet's data-gcm, so
      // this one only reaches the website once the owner swaps in the new code.
      const text = gcmChanged
        ? `Settings published. Google Consent Mode is now ${draft.googleConsentMode ? 'on' : 'off'}: copy the updated install code at the top of this page and replace the old code on your website.`
        : 'Settings published. Your live banner now uses them.';
      setMessage({ type: 'success', text });
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="layout-tab">
      <aside className="layout-settings">
        <section className="layout-card general-template-card">
          <div className="general-template-row">
            <label htmlFor="general-template">Consent Template</label>
            <select
              id="general-template"
              className="general-select"
              value={draft.consentTemplate}
              onChange={(e) => update({ consentTemplate: e.target.value })}
            >
              {CONSENT_TEMPLATES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <p className="general-template-description">{template.description}</p>
          {draft.consentTemplate === 'gdpr_us' && (
            <p className="content-hint general-template-hint">
              The visitor's region is worked out from their browser's time zone. Add{' '}
              <code>data-region="us"</code> or <code>data-region="eu"</code> to the script tag to force one.
            </p>
          )}
        </section>

        <section className="layout-card">
          <h3>Geo-target banner</h3>
          <div className="general-radios" role="radiogroup" aria-label="Geo-target banner">
            {GEO_TARGETS.map((target) => (
              <label key={target.value} className="layout-radio general-radio">
                <input
                  type="radio"
                  name="geo-target"
                  value={target.value}
                  checked={draft.geoTarget === target.value}
                  onChange={() => update({ geoTarget: target.value })}
                />
                {target.label}
              </label>
            ))}
          </div>

          {draft.geoTarget === 'countries' && (
            <div className="country-picker">
              {draft.geoCountries.length > 0 && (
                <ul className="country-chips" aria-label="Selected countries">
                  {draft.geoCountries.map((code) => (
                    <li key={code} className="country-chip">
                      {countryName(code)}
                      <button type="button" aria-label={`Remove ${countryName(code)}`} onClick={() => toggleCountry(code)}>
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <input
                type="search"
                className="country-search"
                placeholder="Search countries"
                aria-label="Search countries"
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
              />
              <div className="country-list">
                {matchingCountries.length === 0 ? (
                  <p className="content-hint country-empty">No country matches "{countrySearch}".</p>
                ) : (
                  matchingCountries.map((c) => (
                    <label key={c.code} className="country-option">
                      <input
                        type="checkbox"
                        checked={draft.geoCountries.includes(c.code)}
                        onChange={() => toggleCountry(c.code)}
                      />
                      {c.name}
                    </label>
                  ))
                )}
              </div>
            </div>
          )}

          {draft.geoTarget !== 'worldwide' && (
            <p className="content-hint general-geo-hint">
              Only visitors in {draft.geoTarget === 'us' ? 'the United States' : 'the selected countries'} see the
              banner. Their location is worked out from their browser's time zone. Add{' '}
              <code>data-country="DE"</code> to the script tag to test as a visitor from another country.
            </p>
          )}
        </section>

        <section className="layout-card">
          <label className="layout-toggle-row general-toggle">
            <span>Show banner</span>
            <input
              type="checkbox"
              className="toggle-switch"
              checked={draft.showBanner}
              onChange={(e) => update({ showBanner: e.target.checked })}
            />
          </label>
          {!draft.showBanner && (
            <p className="content-hint general-toggle-hint">
              The banner and the revisit button are hidden on your website.
            </p>
          )}
        </section>

        <section className="layout-card">
          <label className="layout-toggle-row general-toggle">
            <span>
              Google Consent Mode
              <span
                className="layout-help"
                title="Uses Google Consent Mode v2: Analytics maps to analytics_storage, Advertisement to ad_storage, ad_user_data and ad_personalization, Functional to functionality_storage and personalization_storage."
              >
                ?
              </span>
            </span>
            <input
              type="checkbox"
              className="toggle-switch"
              checked={draft.googleConsentMode}
              onChange={(e) => update({ googleConsentMode: e.target.checked })}
            />
          </label>
          <p className="content-hint general-toggle-hint">
            Tells Google tags (Analytics, Ads, Tag Manager) what each visitor agreed to, so they only collect what is
            allowed.
          </p>
        </section>

        {usesOptOut && (
          <section className="layout-card">
            <label className="layout-toggle-row general-toggle">
              <span>
                Respect Global Privacy Control
                <span
                  className="layout-help"
                  title="Global Privacy Control (GPC) is a 'do not sell or share my data' signal sent by some browsers and extensions. Firefox has it built in."
                >
                  ?
                </span>
              </span>
              <input
                type="checkbox"
                className="toggle-switch"
                checked={draft.respectGpc}
                onChange={(e) => update({ respectGpc: e.target.checked })}
              />
            </label>
            <p className="content-hint general-toggle-hint">
              US visitors whose browser sends the GPC signal are opted out automatically, and it's recorded in the
              Consent Log. Visitors can still opt back in.
            </p>
          </section>
        )}

        {usesOptOut && (
          <section className="layout-card">
            <h3>
              “Do Not Sell” link
              <span
                className="layout-help"
                title="Lets US visitors open the opt-out dialog at any time, as US state laws require."
              >
                ?
              </span>
            </h3>
            <p className="content-hint">Add the DNS link to your website footer using the following HTML code.</p>
            <div className="dns-snippet">
              <button type="button" className="dns-copy" onClick={copySnippet}>
                {copied ? 'Copied' : 'Copy'}
              </button>
              <code>{dnsSnippet}</code>
            </div>
          </section>
        )}

        <section className="layout-card">
          <h3>Consent expiry</h3>
          <div className="content-field">
            <label htmlFor="general-expiry">Remember the visitor's choice for</label>
            <div className="expiry-input">
              <input
                id="general-expiry"
                type="number"
                inputMode="numeric"
                min={MIN_EXPIRY_DAYS}
                max={MAX_EXPIRY_DAYS}
                step={1}
                value={draft.consentExpiryDays}
                onChange={(e) => update({ consentExpiryDays: e.target.value })}
              />
              <span>days</span>
            </div>
            <p className="content-hint">After this the banner appears again. Default: 365 days.</p>
          </div>

          <div className={`colour-section ${showAdvanced ? 'open' : ''}`}>
            <button
              type="button"
              className="colour-section-toggle"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              Advanced settings
              <span className="colour-chevron" aria-hidden="true" />
            </button>
            {showAdvanced && (
              <label className="layout-toggle-row content-toggle">
                <span>
                  Reload page on consent
                  <span
                    className="layout-help"
                    title="Reloads the page after the visitor saves their choice, so scripts load (or stop loading) straight away."
                  >
                    ?
                  </span>
                </span>
                <input
                  type="checkbox"
                  className="toggle-switch"
                  checked={draft.reloadOnConsent}
                  onChange={(e) => update({ reloadOnConsent: e.target.checked })}
                />
              </label>
            )}
          </div>
        </section>

        {message && <div className={`alert ${message.type}`}>{message.text}</div>}
        {!isExpiryValid && (
          <div className="alert error">
            Consent expiry must be a whole number of days between {MIN_EXPIRY_DAYS} and {MAX_EXPIRY_DAYS}.
          </div>
        )}
        {!isGeoValid && <div className="alert error">Select at least one country for the geo-targeted banner.</div>}

        <button
          className="btn-publish"
          onClick={handlePublish}
          disabled={!hasChanges || !isExpiryValid || !isGeoValid || isPublishing}
        >
          {isPublishing ? 'Publishing...' : 'Publish Changes'}
        </button>

        <div className="device-switch" role="radiogroup" aria-label="Preview device">
          {DEVICES.map((d) => (
            <button
              key={d.value}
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

      <section className="layout-preview layout-preview-stack">
        {!draft.showBanner && (
          <p className="preview-off-note">Show banner is off, so visitors won't see this banner.</p>
        )}
        {draft.consentTemplate === 'gdpr_us' && (
          <div className="preview-region" role="radiogroup" aria-label="Preview as">
            {REGIONS.map((r) => (
              <button
                key={r.value}
                className={`device-button preview-region-button ${region === r.value ? 'active' : ''}`}
                aria-pressed={region === r.value}
                onClick={() => setRegion(r.value)}
              >
                {r.label}
              </button>
            ))}
          </div>
        )}
        <BannerPreview
          layout={layout}
          colors={colors}
          content={content}
          general={{ ...draft, consentExpiryDays: expiryDays }}
          categories={categories}
          cookies={cookies}
          device={device}
          region={region}
        />
      </section>
    </div>
  );
}
