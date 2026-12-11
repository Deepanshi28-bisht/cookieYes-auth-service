import { useState } from 'react';
import BannerPreview from './BannerPreview';
import { CONSENT_TEMPLATES, MIN_EXPIRY_DAYS, MAX_EXPIRY_DAYS } from '../data/bannerContent';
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

export default function GeneralTab({ publishedGeneral, layout, colors, content, categories, cookies, onPublish }) {
  // consentExpiryDays is kept as typed text while editing, so the box can be cleared.
  const [draft, setDraft] = useState({ ...publishedGeneral, consentExpiryDays: String(publishedGeneral.consentExpiryDays) });
  const [showAdvanced, setShowAdvanced] = useState(publishedGeneral.reloadOnConsent);
  const [region, setRegion] = useState('eu');
  const [device, setDevice] = useState('desktop');
  const [isPublishing, setIsPublishing] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }

  const expiryDays = Number(draft.consentExpiryDays);
  const isExpiryValid =
    /^\d+$/.test(draft.consentExpiryDays) && expiryDays >= MIN_EXPIRY_DAYS && expiryDays <= MAX_EXPIRY_DAYS;

  const hasChanges =
    draft.consentTemplate !== publishedGeneral.consentTemplate ||
    expiryDays !== publishedGeneral.consentExpiryDays ||
    draft.reloadOnConsent !== publishedGeneral.reloadOnConsent;

  const update = (changes) => {
    setMessage(null);
    setDraft((current) => ({ ...current, ...changes }));
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    setMessage(null);
    try {
      await onPublish({ ...draft, consentExpiryDays: expiryDays });
      setMessage({ type: 'success', text: 'Settings published. Your live banner now uses them.' });
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="layout-tab">
      <aside className="layout-settings">
        <section className="layout-card">
          <h3>Consent template</h3>
          <div className="theme-list" role="radiogroup" aria-label="Consent template">
            {CONSENT_TEMPLATES.map((template) => {
              const selected = draft.consentTemplate === template.value;
              return (
                <button
                  key={template.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`theme-option template-option ${selected ? 'selected' : ''}`}
                  onClick={() => update({ consentTemplate: template.value })}
                >
                  <span className="template-label">{template.label}</span>
                  <span className="template-description">{template.description}</span>
                  {selected && <span className="theme-check">✓</span>}
                </button>
              );
            })}
          </div>
          {draft.consentTemplate === 'gdpr_us' && (
            <p className="content-hint">
              The visitor's region is worked out from their browser's time zone. Add{' '}
              <code>data-region="us"</code> or <code>data-region="eu"</code> to the script tag to force one.
            </p>
          )}

          <hr className="layout-divider" />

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

          <hr className="layout-divider" />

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
              <>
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
              </>
            )}
          </div>
        </section>

        {message && <div className={`alert ${message.type}`}>{message.text}</div>}
        {!isExpiryValid && (
          <div className="alert error">
            Consent expiry must be a whole number of days between {MIN_EXPIRY_DAYS} and {MAX_EXPIRY_DAYS}.
          </div>
        )}

        <button
          className="btn-publish"
          onClick={handlePublish}
          disabled={!hasChanges || !isExpiryValid || isPublishing}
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
