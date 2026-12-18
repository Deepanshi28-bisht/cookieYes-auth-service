import { useEffect, useState } from 'react';
import BannerPreview from './BannerPreview';
import { COLOR_SECTIONS, THEME_PRESETS } from '../data/colorThemes';
import { getErrorMessage } from '../utils/getErrorMessage';

const THEMES = [
  { value: 'light', label: 'Light', swatch: '#b9b4f0' },
  { value: 'dark', label: 'Dark', swatch: '#212121' },
  { value: 'custom', label: 'Custom', swatch: 'conic-gradient(#1863dc, #e0457b, #f3b33d, #3a8f5e, #1863dc)' },
];

const DEVICES = [
  { value: 'desktop', label: 'Desktop', icon: '🖥' },
  { value: 'tablet', label: 'Tablet', icon: '▭' },
  { value: 'mobile', label: 'Mobile', icon: '▯' },
];

// Which part of the banner the preview shows while a section is open.
const PREVIEW_VIEW = { notice: 'notice', preference: 'preferences', revisit: 'revisit' };

const HEX = /^#[0-9a-f]{6}$/i;

export default function ColoursTab({ publishedColors, layout, content, general, categories, cookies, onPublish, onDirtyChange }) {
  const [draft, setDraft] = useState(publishedColors);
  const [openSection, setOpenSection] = useState(null); // 'notice' | 'preference' | 'revisit'
  const [device, setDevice] = useState('desktop');
  const [isPublishing, setIsPublishing] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }

  const hasChanges =
    draft.theme !== publishedColors.theme ||
    COLOR_SECTIONS.some(({ key }) =>
      Object.keys(draft[key] ?? {}).some((field) => draft[key][field] !== publishedColors[key]?.[field])
    );

  useEffect(() => {
    onDirtyChange?.(hasChanges);
  }, [hasChanges, onDirtyChange]);

  const handleThemeChange = (theme) => {
    setMessage(null);
    // Light and Dark replace every colour with the preset; Custom keeps what's
    // there and opens the first section so there's something to edit.
    if (theme === 'custom') {
      setDraft((current) => ({ ...current, theme }));
      setOpenSection((current) => current ?? 'notice');
    } else {
      setDraft({ theme, ...structuredClone(THEME_PRESETS[theme]) });
    }
  };

  // Editing any single colour makes it a custom theme. Stored lowercase, as
  // the server saves it — otherwise "#ABCDEF" vs "#abcdef" would look like an
  // unpublished change forever.
  const handleColorChange = (section, field, value) => {
    setMessage(null);
    setDraft((current) => ({
      ...current,
      theme: 'custom',
      [section]: { ...current[section], [field]: value.toLowerCase() },
    }));
  };

  const isValid = COLOR_SECTIONS.every(({ key }) => Object.values(draft[key] ?? {}).every((value) => HEX.test(value)));

  const handlePublish = async () => {
    setIsPublishing(true);
    setMessage(null);
    try {
      await onPublish(draft);
      setMessage({ type: 'success', text: 'Colours published. Your live banner now uses them.' });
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
          <div className="theme-list" role="radiogroup" aria-label="Colour theme">
            {THEMES.map((theme) => {
              const selected = draft.theme === theme.value;
              return (
                <button
                  key={theme.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`theme-option ${selected ? 'selected' : ''}`}
                  onClick={() => handleThemeChange(theme.value)}
                >
                  <span className="theme-swatch" style={{ background: theme.swatch }} />
                  {theme.label}
                  {selected && <span className="theme-check">✓</span>}
                </button>
              );
            })}
          </div>

          <h3 className="colours-heading">Customise colours</h3>
          {COLOR_SECTIONS.map((section) => {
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

                {isOpen &&
                  section.groups.map((group) => (
                    <fieldset key={group.label} className="colour-group">
                      <legend>{group.label}</legend>
                      {group.fields.map(([field, label]) => (
                        <ColourField
                          key={field}
                          id={`colour-${section.key}-${field}`}
                          label={label}
                          value={draft[section.key]?.[field] ?? ''}
                          onChange={(value) => handleColorChange(section.key, field, value)}
                        />
                      ))}
                    </fieldset>
                  ))}
              </div>
            );
          })}
        </section>

        {message && <div className={`alert ${message.type}`}>{message.text}</div>}
        {!isValid && <div className="alert error">Every colour must look like #1863dc.</div>}

        <button className="btn-publish" onClick={handlePublish} disabled={!hasChanges || !isValid || isPublishing}>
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
            the part of the banner being coloured. */}
        <BannerPreview
          key={openSection ?? 'notice'}
          layout={layout}
          colors={draft}
          content={content}
          general={general}
          categories={categories}
          cookies={cookies}
          device={device}
          initialView={PREVIEW_VIEW[openSection] ?? 'notice'}
        />
      </section>
    </div>
  );
}

// A colour well plus a hex box. The text box keeps its own value while the
// user types, so a half-typed "#18" isn't rejected mid-edit.
function ColourField({ id, label, value, onChange }) {
  const [text, setText] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    // The colour changed from outside (picker, theme switch): show it.
    setLastValue(value);
    setText(value);
  }

  return (
    <div className="colour-field">
      <label htmlFor={id}>{label}</label>
      <div className="colour-inputs">
        <input
          type="color"
          value={HEX.test(value) ? value : '#000000'}
          aria-label={`${label} colour picker`}
          onChange={(e) => onChange(e.target.value)}
        />
        <input
          id={id}
          type="text"
          className="colour-hex"
          value={text}
          maxLength={7}
          spellCheck={false}
          onChange={(e) => {
            const next = e.target.value.trim();
            setText(next);
            onChange(next.startsWith('#') ? next : `#${next}`);
          }}
        />
      </div>
    </div>
  );
}
