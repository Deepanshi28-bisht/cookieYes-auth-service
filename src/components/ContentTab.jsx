import { useEffect, useState } from 'react';
import BannerPreview from './BannerPreview';
import { TEXT_LIMITS, findContentError } from '../data/bannerContent';
import { getErrorMessage } from '../utils/getErrorMessage';

const DEVICES = [
  { value: 'desktop', label: 'Desktop', icon: '🖥' },
  { value: 'tablet', label: 'Tablet', icon: '▭' },
  { value: 'mobile', label: 'Mobile', icon: '▯' },
];

// Which part of the banner the preview shows while a section is open.
const PREVIEW_VIEW = {
  notice: 'notice',
  preference: 'preferences',
  cookieList: 'preferences',
  optOut: 'optout',
  revisit: 'revisit',
};

const NOTICE_BUTTONS = [
  { key: 'accept', label: '"Accept All" button' },
  { key: 'reject', label: '"Reject All" button' },
  { key: 'customise', label: '"Customise" button' },
];

export default function ContentTab({ publishedContent, layout, colors, general, categories, cookies, onPublish, onDirtyChange }) {
  const [draft, setDraft] = useState(publishedContent);
  const [openSection, setOpenSection] = useState('notice');
  const [device, setDevice] = useState('desktop');
  const [isPublishing, setIsPublishing] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }

  const hasChanges = JSON.stringify(draft) !== JSON.stringify(publishedContent);
  const error = findContentError(draft);

  // Lets the Dashboard warn before unpublished edits are thrown away.
  useEffect(() => {
    onDirtyChange?.(hasChanges);
  }, [hasChanges, onDirtyChange]);
  const usesUsTemplate = general?.consentTemplate !== 'gdpr';
  // Sections may be missing in what the server sent (e.g. an older server).
  const notice = draft.notice ?? {};
  const revisit = draft.revisit ?? {};

  const update = (section, changes) => {
    setMessage(null);
    setDraft((current) => ({ ...current, [section]: { ...current[section], ...changes } }));
  };

  // A text input or textarea bound to draft[section][field].
  const textField = (section, field, label, { multiline = false, hint } = {}) => {
    const id = `content-${section}-${field}`;
    const props = {
      id,
      value: draft[section]?.[field] ?? '',
      maxLength: TEXT_LIMITS[section][field],
      onChange: (e) => update(section, { [field]: e.target.value }),
    };
    return (
      <div className="content-field">
        <label htmlFor={id}>{label}</label>
        {multiline ? <textarea rows={5} {...props} /> : <input type="text" {...props} />}
        {hint && <p className="content-hint">{hint}</p>}
      </div>
    );
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    setMessage(null);
    try {
      // Show what the server stored (it trims whitespace), so the tab isn't left "changed".
      setDraft(await onPublish(draft));
      setMessage({ type: 'success', text: 'Content published. Your live banner now uses it.' });
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setIsPublishing(false);
    }
  };

  const sections = [
    {
      key: 'notice',
      label: 'Cookie Notice',
      body: (
        <>
          {textField('notice', 'title', 'Title')}
          {textField('notice', 'message', 'Message', { multiline: true })}

          <fieldset className="colour-group">
            <legend>Privacy policy link</legend>
            {textField('notice', 'privacyLinkText', 'Link text')}
            <div className="content-field">
              <label htmlFor="content-notice-privacyLinkUrl">URL</label>
              <input
                id="content-notice-privacyLinkUrl"
                type="url"
                placeholder="https://example.com/cookie-policy"
                value={notice.privacyLinkUrl ?? ''}
                onChange={(e) => update('notice', { privacyLinkUrl: e.target.value })}
              />
              <p className="content-hint">Leave empty to hide the link.</p>
            </div>
          </fieldset>

          <fieldset className="colour-group">
            <legend>Buttons</legend>
            {general?.consentTemplate === 'us' && (
              <p className="content-hint">
                The US State Laws template shows the "Do Not Sell" link instead of these buttons.
              </p>
            )}
            {NOTICE_BUTTONS.map(({ key, label }) => (
              <div key={key} className="content-button-row">
                <label className="layout-toggle-row content-toggle">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    className="toggle-switch"
                    checked={!!notice[`${key}Enabled`]}
                    onChange={(e) => update('notice', { [`${key}Enabled`]: e.target.checked })}
                  />
                </label>
                <input
                  type="text"
                  aria-label={`${label} label`}
                  value={notice[`${key}Label`] ?? ''}
                  maxLength={TEXT_LIMITS.notice[`${key}Label`]}
                  disabled={!notice[`${key}Enabled`]}
                  onChange={(e) => update('notice', { [`${key}Label`]: e.target.value })}
                />
              </div>
            ))}
          </fieldset>

          <label className="layout-toggle-row content-toggle">
            <span>
              Close [X] button
              <span
                className="layout-help"
                title="Closing the notice with [X] counts as rejecting non-necessary cookies."
              >
                ?
              </span>
            </span>
            <input
              type="checkbox"
              className="toggle-switch"
              checked={!!notice.closeButton}
              onChange={(e) => update('notice', { closeButton: e.target.checked })}
            />
          </label>
          <p className="content-hint">Required if you are based in Italy or France.</p>
        </>
      ),
    },
    {
      key: 'preference',
      label: 'Preference Centre',
      body: (
        <>
          {textField('preference', 'title', 'Title')}
          {textField('preference', 'overview', 'Privacy overview', {
            multiline: true,
            hint: 'Long overviews are cut short with a "Show more" link.',
          })}
          {textField('preference', 'saveLabel', '"Save My Preferences" button')}
          {textField('preference', 'showMoreLabel', '"Show more" link')}
          {textField('preference', 'showLessLabel', '"Show less" link')}
          <p className="content-hint">"Accept All" and "Reject All" use the labels from the Cookie Notice.</p>
        </>
      ),
    },
    {
      key: 'cookieList',
      label: 'Cookie List',
      body: (
        <>
          {textField('cookieList', 'cookieHeading', '"Cookie" heading')}
          {textField('cookieList', 'durationHeading', '"Duration" heading')}
          {textField('cookieList', 'descriptionHeading', '"Description" heading')}
          {textField('cookieList', 'emptyText', 'Text when a category has no cookies')}
          <p className="content-hint">Open a category in the preview to see its cookie list.</p>
        </>
      ),
    },
    usesUsTemplate && {
      key: 'optOut',
      label: 'Do Not Sell (US State Laws)',
      body: (
        <>
          {textField('optOut', 'linkLabel', '"Do Not Sell" link and checkbox')}
          {textField('optOut', 'title', 'Opt-out dialog title')}
          {textField('optOut', 'description', 'Opt-out dialog description', { multiline: true })}
          {textField('optOut', 'cancelLabel', '"Cancel" button')}
        </>
      ),
    },
    {
      key: 'revisit',
      label: 'Revisit Consent Button',
      body: (
        <>
          <label className="layout-toggle-row content-toggle">
            <span>Show revisit consent button</span>
            <input
              type="checkbox"
              className="toggle-switch"
              checked={!!revisit.enabled}
              onChange={(e) => update('revisit', { enabled: e.target.checked })}
            />
          </label>
          {revisit.enabled ? (
            <>
              <div className="layout-radios" role="radiogroup" aria-label="Revisit button position">
                {['left', 'right'].map((position) => (
                  <label key={position} className="layout-radio">
                    <input
                      type="radio"
                      name="revisit-position"
                      checked={revisit.position === position}
                      onChange={() => update('revisit', { position })}
                    />
                    {position === 'left' ? 'Left' : 'Right'}
                  </label>
                ))}
              </div>
              {textField('revisit', 'hoverText', 'Text on hover')}
            </>
          ) : (
            <p className="content-hint">
              Visitors can still reopen their preferences from any link on your site with a{' '}
              <code>data-cky-revisit</code> attribute.
            </p>
          )}
        </>
      ),
    },
  ].filter(Boolean);

  return (
    <div className="layout-tab">
      <aside className="layout-settings">
        <section className="layout-card">
          {sections.map((section) => {
            const isOpen = openSection === section.key;
            return (
              <div key={section.key} className={`colour-section ${isOpen ? 'open' : ''}`}>
                <button
                  type="button"
                  className="colour-section-toggle"
                  aria-expanded={isOpen}
                  onClick={() => setOpenSection(isOpen ? null : section.key)}
                >
                  {section.label}
                  <span className="colour-chevron" aria-hidden="true" />
                </button>
                {isOpen && <div className="content-section-body">{section.body}</div>}
              </div>
            );
          })}
        </section>

        {message && <div className={`alert ${message.type}`}>{message.text}</div>}
        {hasChanges && error && (
          <div className="alert error">
            {error.message}
            {openSection !== error.section && (
              <button type="button" className="link-button alert-action" onClick={() => setOpenSection(error.section)}>
                Show me
              </button>
            )}
          </div>
        )}

        <button className="btn-publish" onClick={handlePublish} disabled={!hasChanges || !!error || isPublishing}>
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

      <section className="layout-preview">
        {/* Remounts when the open section changes, so the preview jumps to
            the part of the banner being edited. */}
        <BannerPreview
          key={openSection ?? 'notice'}
          layout={layout}
          colors={colors}
          content={draft}
          general={general}
          categories={categories}
          cookies={cookies}
          device={device}
          initialView={PREVIEW_VIEW[openSection] ?? 'notice'}
          region={openSection === 'optOut' ? 'us' : 'eu'}
        />
      </section>
    </div>
  );
}
