import { useEffect, useState } from 'react';
import BannerPreview from './BannerPreview';
import ConfirmModal from './ConfirmModal';
import Dropdown from './Dropdown';
import { TEXT_LIMITS, findContentError } from '../data/bannerContent';
import { DEFAULT_LANGUAGES, LANGUAGES, LANGUAGE_NAMES, translateCategory, translateContent } from '../data/languages';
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

const sameText = (a, b) => JSON.stringify(a ?? {}) === JSON.stringify(b ?? {});

// The banner's text in every language. The default language's text
// (`publishedContent`) also holds the switches, the policy URL and the
// revisit position, which every language shares. Other languages only
// translate the text fields; a blank one shows the default language's text.
export default function ContentTab({
  publishedContent,
  languages = DEFAULT_LANGUAGES,
  publishedTranslations = {},
  layout,
  colors,
  general,
  categories,
  cookies,
  onPublish,
  onPublishTranslation,
  onUpdateLanguages,
  onDirtyChange,
}) {
  const [draft, setDraft] = useState(publishedContent);
  const [translationDrafts, setTranslationDrafts] = useState(publishedTranslations); // { fr: { notice: {…} } }
  const [selectedLang, setSelectedLang] = useState(languages.default);
  const [showLanguageSettings, setShowLanguageSettings] = useState(false);
  const [addLang, setAddLang] = useState('');
  const [isSavingLanguages, setIsSavingLanguages] = useState(false);
  // A language change waiting for the owner to confirm it in a dialog:
  // { next, title, message, confirmLabel, busyLabel?, danger }.
  const [pendingLanguageChange, setPendingLanguageChange] = useState(null);
  const [openSection, setOpenSection] = useState('notice');
  const [device, setDevice] = useState('desktop');
  const [isPublishing, setIsPublishing] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }

  // A language that was just removed (or a changed default) falls back to the default.
  const lang = languages.enabled.includes(selectedLang) ? selectedLang : languages.default;
  const isDefaultLang = lang === languages.default;
  const defaultName = LANGUAGE_NAMES[languages.default];
  const otherLangs = languages.enabled.filter((code) => code !== languages.default);
  const addableLangs = LANGUAGES.filter(({ code }) => !languages.enabled.includes(code));

  // Drafts survive switching language, so one "Publish" sends every edit.
  const contentChanged = !sameText(draft, publishedContent);
  const changedLangs = otherLangs.filter((code) => !sameText(translationDrafts[code], publishedTranslations[code]));
  const hasChanges = contentChanged || changedLangs.length > 0;
  const isLangChanged = (code) => (code === languages.default ? contentChanged : changedLangs.includes(code));
  const error = findContentError(draft); // translations may be blank; only the default text must be complete

  // Lets the Dashboard warn before unpublished edits are thrown away.
  useEffect(() => {
    onDirtyChange?.(hasChanges);
  }, [hasChanges, onDirtyChange]);
  const usesUsTemplate = general?.consentTemplate !== 'gdpr';
  // Sections may be missing in what the server sent (e.g. an older server).
  const notice = draft.notice ?? {};
  const revisit = draft.revisit ?? {};

  // Text being edited: the default draft, or the selected language's translation.
  const textValue = (section, field) =>
    (isDefaultLang ? draft[section]?.[field] : translationDrafts[lang]?.[section]?.[field]) ?? '';

  const update = (section, changes) => {
    setMessage(null);
    setDraft((current) => ({ ...current, [section]: { ...current[section], ...changes } }));
  };

  const updateText = (section, field, value) => {
    if (isDefaultLang) {
      update(section, { [field]: value });
      return;
    }
    setMessage(null);
    setTranslationDrafts((current) => ({
      ...current,
      [lang]: { ...current[lang], [section]: { ...current[lang]?.[section], [field]: value } },
    }));
  };

  // In another language a blank field shows the default text: say so, and
  // show that text as the placeholder.
  const translationProps = (section, field) =>
    isDefaultLang ? {} : { placeholder: draft[section]?.[field] ?? '' };

  // A text input or textarea bound to the selected language's text.
  const textField = (section, field, label, { multiline = false, hint } = {}) => {
    const id = `content-${section}-${field}`;
    const props = {
      id,
      value: textValue(section, field),
      maxLength: TEXT_LIMITS[section][field],
      onChange: (e) => updateText(section, field, e.target.value),
      ...translationProps(section, field),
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
      if (contentChanged) setDraft(await onPublish(draft));
      for (const code of changedLangs) {
        const saved = await onPublishTranslation(code, translationDrafts[code]);
        setTranslationDrafts((current) => ({ ...current, [code]: saved }));
      }
      setMessage({ type: 'success', text: 'Content published. Your live banner now uses it.' });
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setIsPublishing(false);
    }
  };

  // Language changes are saved straight away. They're blocked while there
  // are unpublished edits, so a removed language can't take a draft with it.
  const saveLanguages = async (next) => {
    setIsSavingLanguages(true);
    setMessage(null);
    try {
      // Adding a language brings starter text, so take the server's translations.
      setTranslationDrafts(await onUpdateLanguages(next));
      setMessage({ type: 'success', text: 'Languages saved. Your live banner now offers them.' });
      return true;
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
      return false;
    } finally {
      setIsSavingLanguages(false);
    }
  };

  const handleAddLanguage = async () => {
    if (!addLang) return;
    const added = addLang;
    // Keep the server's order: default first, then the others in list order.
    const enabled = LANGUAGES.map(({ code }) => code).filter((code) => languages.enabled.includes(code) || code === added);
    if (await saveLanguages({ default: languages.default, enabled })) {
      setAddLang('');
      setSelectedLang(added); // straight to translating it
    }
  };

  // Removing a language and changing the default are asked about first.
  const handleRemoveLanguage = (code) =>
    setPendingLanguageChange({
      next: { default: languages.default, enabled: languages.enabled.filter((c) => c !== code) },
      title: `Remove ${LANGUAGE_NAMES[code]}?`,
      message: (
        <p>
          It stops showing on your live banner straight away. Its text is kept, so it comes back if you add{' '}
          {LANGUAGE_NAMES[code]} again later.
        </p>
      ),
      confirmLabel: `Remove ${LANGUAGE_NAMES[code]}`,
      busyLabel: 'Removing…',
      danger: true,
    });

  const handleDefaultChange = (code) =>
    setPendingLanguageChange({
      next: { default: code, enabled: languages.enabled },
      title: `Make ${LANGUAGE_NAMES[code]} the default language?`,
      message: (
        <>
          <p>
            Choose the language your main banner text is written in. That text is treated as {LANGUAGE_NAMES[code]} and
            shown to visitors whose language you haven't added.
          </p>
          <p>No text is moved or translated.</p>
        </>
      ),
      confirmLabel: `Make ${LANGUAGE_NAMES[code]} default`,
      danger: false,
    });

  const confirmLanguageChange = async () => {
    await saveLanguages(pendingLanguageChange.next); // success or error shows in the tab
    setPendingLanguageChange(null);
  };

  const languageLocked = hasChanges || isSavingLanguages;

  const languageCard = (
    <section className="layout-card">
      <div className="content-field">
        <label id="content-language-label" htmlFor="content-language">
          Language
        </label>
        <Dropdown
          id="content-language"
          labelId="content-language-label"
          value={lang}
          options={languages.enabled.map((code) => ({
            value: code,
            label: LANGUAGE_NAMES[code],
            note: [code === languages.default && 'Default', isLangChanged(code) && 'Unpublished'].filter(Boolean).join(' · '),
          }))}
          onChange={(code) => {
            setMessage(null);
            setSelectedLang(code);
          }}
        />
        {!isDefaultLang && (
          <p className="content-hint">
            Leave a field empty to show the {defaultName} text. Switches, the privacy policy URL and the revisit
            button position are shared by all languages: change them in {defaultName}.
          </p>
        )}
      </div>

      <button
        type="button"
        className="link-button"
        aria-expanded={showLanguageSettings}
        onClick={() => setShowLanguageSettings((open) => !open)}
      >
        {showLanguageSettings ? 'Hide language settings' : 'Manage languages'}
      </button>

      {showLanguageSettings && (
        <div className="language-settings">
          {hasChanges && <p className="content-hint">Publish your changes before changing languages.</p>}

          <div className="content-field">
            <label id="content-default-language-label" htmlFor="content-default-language">
              Default language
            </label>
            <Dropdown
              id="content-default-language"
              labelId="content-default-language-label"
              value={languages.default}
              disabled={languageLocked}
              options={languages.enabled.map((code) => ({ value: code, label: LANGUAGE_NAMES[code] }))}
              onChange={handleDefaultChange}
            />
            <p className="content-hint">The language your main banner text is written in.</p>
          </div>

          {otherLangs.length > 0 && (
            <ul className="language-list">
              {otherLangs.map((code) => (
                <li key={code}>
                  {LANGUAGE_NAMES[code]}
                  <button
                    type="button"
                    className="link-button danger"
                    disabled={languageLocked}
                    onClick={() => handleRemoveLanguage(code)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}

          {addableLangs.length > 0 && (
            <div className="language-add">
              <Dropdown
                id="content-add-language"
                ariaLabel="Language to add"
                placeholder="Add a language…"
                value={addLang}
                disabled={languageLocked}
                options={addableLangs.map(({ code, name }) => ({ value: code, label: name }))}
                onChange={setAddLang}
              />
              <button
                type="button"
                className="btn-outline btn-small"
                disabled={!addLang || languageLocked}
                onClick={handleAddLanguage}
              >
                {isSavingLanguages ? 'Saving…' : 'Add'}
              </button>
            </div>
          )}
          <p className="content-hint">
            Visitors see the first of these you've added: the <code>data-lang</code> on your script tag, your page's{' '}
            <code>&lt;html lang&gt;</code>, their browser's languages, then the default.
          </p>
        </div>
      )}
    </section>
  );

  const sharedHint = (text) => isDefaultLang && <p className="content-hint">{text}</p>;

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
                disabled={!isDefaultLang}
                onChange={(e) => update('notice', { privacyLinkUrl: e.target.value })}
              />
              {sharedHint('Leave empty to hide the link.')}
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
                    disabled={!isDefaultLang}
                    onChange={(e) => update('notice', { [`${key}Enabled`]: e.target.checked })}
                  />
                </label>
                <input
                  type="text"
                  aria-label={`${label} label`}
                  value={textValue('notice', `${key}Label`)}
                  maxLength={TEXT_LIMITS.notice[`${key}Label`]}
                  disabled={!notice[`${key}Enabled`]}
                  onChange={(e) => updateText('notice', `${key}Label`, e.target.value)}
                  {...translationProps('notice', `${key}Label`)}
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
              disabled={!isDefaultLang}
              onChange={(e) => update('notice', { closeButton: e.target.checked })}
            />
          </label>
          {sharedHint('Required if you are based in Italy or France.')}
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
          {!isDefaultLang && (
            <p className="content-hint">Translate category names and descriptions from the Cookie List tab.</p>
          )}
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
              disabled={!isDefaultLang}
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
                      disabled={!isDefaultLang}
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

  // The preview shows the selected language the way the live banner would.
  const previewContent = isDefaultLang ? draft : translateContent(draft, translationDrafts[lang]);
  const previewCategories = isDefaultLang ? categories : (categories ?? []).map((c) => translateCategory(c, lang));

  return (
    <div className="layout-tab">
      <aside className="layout-settings">
        {languageCard}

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
            {(openSection !== error.section || !isDefaultLang) && (
              <button
                type="button"
                className="link-button alert-action"
                onClick={() => {
                  setSelectedLang(languages.default); // the problem is always in the default text
                  setOpenSection(error.section);
                }}
              >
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
          content={previewContent}
          general={general}
          categories={previewCategories}
          cookies={cookies}
          device={device}
          lang={lang}
          initialView={PREVIEW_VIEW[openSection] ?? 'notice'}
          region={openSection === 'optOut' ? 'us' : 'eu'}
        />
      </section>

      {pendingLanguageChange && (
        <ConfirmModal
          title={pendingLanguageChange.title}
          message={pendingLanguageChange.message}
          confirmLabel={pendingLanguageChange.confirmLabel}
          busyLabel={pendingLanguageChange.busyLabel}
          danger={pendingLanguageChange.danger}
          busy={isSavingLanguages}
          onConfirm={confirmLanguageChange}
          onCancel={() => setPendingLanguageChange(null)}
        />
      )}
    </div>
  );
}
