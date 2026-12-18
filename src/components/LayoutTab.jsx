import { useEffect, useState } from 'react';
import BannerPreview from './BannerPreview';
import { getErrorMessage } from '../utils/getErrorMessage';

const NOTICE_TYPES = [
  { value: 'box', label: 'Box' },
  { value: 'banner', label: 'Banner' },
  { value: 'popup', label: 'Popup' },
];

// Kept in step with POSITIONS_BY_TYPE in server/src/models/bannerSettings.model.js.
const POSITIONS_BY_TYPE = {
  box: [
    { value: 'bottom-left', label: 'Bottom left' },
    { value: 'bottom-right', label: 'Bottom right' },
  ],
  banner: [
    { value: 'bottom', label: 'Bottom' },
    { value: 'top', label: 'Top' },
  ],
  popup: [],
};

const PREFERENCE_CENTER_TYPES = [
  { value: 'center', label: 'Center' },
  { value: 'sidebar', label: 'Sidebar' },
  { value: 'pushdown', label: 'Push down' },
];

const DEVICES = [
  { value: 'desktop', label: 'Desktop', icon: '🖥' },
  { value: 'tablet', label: 'Tablet', icon: '▭' },
  { value: 'mobile', label: 'Mobile', icon: '▯' },
];

export default function LayoutTab({ publishedLayout, colors, content, general, categories, cookies, onPublish, onDirtyChange }) {
  const [draft, setDraft] = useState(publishedLayout);
  const [device, setDevice] = useState('desktop');
  const [isPublishing, setIsPublishing] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }

  const hasChanges = Object.keys(draft).some((key) => draft[key] !== publishedLayout[key]);
  const positions = POSITIONS_BY_TYPE[draft.noticeType] ?? []; // unknown type: no positions to pick

  useEffect(() => {
    onDirtyChange?.(hasChanges);
  }, [hasChanges, onDirtyChange]);

  const update = (changes) => {
    setMessage(null);
    setDraft((current) => ({ ...current, ...changes }));
  };

  const handleNoticeTypeChange = (noticeType) => {
    // Each notice type has its own positions; keep the current one if it still fits.
    const typePositions = POSITIONS_BY_TYPE[noticeType] ?? [];
    const stillValid = typePositions.some((p) => p.value === draft.position);
    update({
      noticeType,
      position: stillValid ? draft.position : typePositions[0]?.value ?? 'center',
    });
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    setMessage(null);
    try {
      await onPublish(draft);
      setMessage({ type: 'success', text: 'Layout published. Your live banner now uses it.' });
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
          <h3>Cookie notice</h3>
          <div className="layout-options">
            {NOTICE_TYPES.map((type) => (
              <LayoutOption
                key={type.value}
                label={type.label}
                selected={draft.noticeType === type.value}
                onSelect={() => handleNoticeTypeChange(type.value)}
                thumbClass={`thumb-notice-${type.value}`}
              />
            ))}
          </div>

          {positions.length > 0 && (
            <div className="layout-radios" role="radiogroup" aria-label="Position">
              {positions.map((position) => (
                <label key={position.value} className="layout-radio">
                  <input
                    type="radio"
                    name="notice-position"
                    value={position.value}
                    checked={draft.position === position.value}
                    onChange={() => update({ position: position.value })}
                  />
                  {position.label}
                </label>
              ))}
            </div>
          )}

          <hr className="layout-divider" />

          <h3>Preference Centre</h3>
          <div className="layout-options">
            {PREFERENCE_CENTER_TYPES.map((type) => (
              <LayoutOption
                key={type.value}
                label={type.label}
                selected={draft.preferenceCenter === type.value}
                onSelect={() => update({ preferenceCenter: type.value })}
                thumbClass={`thumb-pref-${type.value}`}
              />
            ))}
          </div>

          <label className="layout-toggle-row">
            <span>
              Categories on first layer
              <span
                className="layout-help"
                title="Show the category checkboxes directly in the cookie notice, without opening the preference centre."
              >
                ?
              </span>
            </span>
            <input
              type="checkbox"
              className="toggle-switch"
              checked={draft.categoriesOnFirstLayer}
              onChange={(e) => update({ categoriesOnFirstLayer: e.target.checked })}
            />
          </label>
        </section>

        {message && <div className={`alert ${message.type}`}>{message.text}</div>}

        <button className="btn-publish" onClick={handlePublish} disabled={!hasChanges || isPublishing}>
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
        <BannerPreview
          layout={draft}
          colors={colors}
          content={content}
          general={general}
          categories={categories}
          cookies={cookies}
          device={device}
        />
      </section>
    </div>
  );
}

function LayoutOption({ label, selected, onSelect, thumbClass }) {
  return (
    <button
      type="button"
      className={`layout-option ${selected ? 'selected' : ''}`}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <span className="layout-option-label">{label}</span>
      <span className={`layout-thumb ${thumbClass}`}>
        <span className="layout-thumb-shape" />
        {selected && <span className="layout-check">✓</span>}
      </span>
    </button>
  );
}
