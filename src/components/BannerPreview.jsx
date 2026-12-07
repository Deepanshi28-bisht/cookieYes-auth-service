import { useState } from 'react';
import { colorsToCssVars } from '../data/colorThemes';
import CookieIcon from './CookieIcon';

const NOTICE_TITLE = 'We value your privacy';
const NOTICE_TEXT =
  'We use cookies to enhance your browsing experience, serve personalised ads or content, and analyse our traffic. By clicking "Accept All", you consent to our use of cookies.';

// A mock web page with the consent banner drawn on top, laid out and
// coloured the same way server/public/banner.js does it on a real site.
//
// initialView: what to show first — 'notice', 'preferences' (preference
// centre open) or 'revisit' (visitor already chose: only the revisit
// button). Remount with a new `key` to switch it.
export default function BannerPreview({ layout, colors, categories, device, initialView = 'notice' }) {
  const showRevisit = initialView === 'revisit';

  // The preference centre is "open for" one notice layout: change the
  // notice and it closes, so the user sees the first layer they configured.
  const noticeKey = `${layout.noticeType}|${layout.position}|${layout.categoriesOnFirstLayer}`;
  const [openForKey, setOpenForKey] = useState(initialView === 'preferences' ? noticeKey : null);
  const isPreferenceOpen = openForKey === noticeKey;
  const setIsPreferenceOpen = (update) => {
    const next = typeof update === 'function' ? update(isPreferenceOpen) : update;
    setOpenForKey(next ? noticeKey : null);
  };

  // Push-down needs the notice on screen; from the revisit button the
  // preference centre opens as a centred dialog instead.
  const isPushdown = layout.preferenceCenter === 'pushdown' && !showRevisit;
  const preferenceStyle = layout.preferenceCenter === 'sidebar' ? 'sidebar' : 'center';
  // A push-down preference centre expands inside the notice instead of
  // opening on top of the page, so the notice stays visible.
  const showNotice = !showRevisit && (!isPreferenceOpen || isPushdown);
  const showOverlay = (!showRevisit && layout.noticeType === 'popup') || (isPreferenceOpen && !isPushdown);

  return (
    <div className={`preview-frame preview-${device}`} style={colors ? colorsToCssVars(colors) : undefined}>
      <div className="preview-page" aria-hidden="true">
        <div className="sk sk-logo" />
        <div className="sk-nav">
          <div className="sk sk-link" />
          <div className="sk sk-link" />
          <div className="sk sk-link" />
          <div className="sk sk-link" />
        </div>
        <div className="sk sk-rule" />
        <div className="sk sk-hero" />
        <div className="sk sk-bar" />
        <div className="sk-columns">
          <div className="sk-rows">
            <div className="sk sk-row" />
            <div className="sk sk-row" />
            <div className="sk sk-row" />
          </div>
          <div className="sk sk-side" />
        </div>
      </div>

      {showOverlay && <div className="preview-overlay" />}

      {showNotice && (
        <div className={`cky-notice cky-${layout.noticeType} cky-pos-${layout.position}`}>
          <h3 className="cky-title">{NOTICE_TITLE}</h3>
          <div className="cky-notice-body">
            <p className="cky-text">{NOTICE_TEXT}</p>
            <div className="cky-buttons">
              {/* With categories on the first layer the live banner swaps
                  "Customise" for a "Save" button — mirror that here. */}
              <button
                className="cky-btn cky-btn-customise"
                onClick={layout.categoriesOnFirstLayer ? undefined : () => setIsPreferenceOpen((open) => !open)}
              >
                {layout.categoriesOnFirstLayer ? 'Save' : isPushdown && isPreferenceOpen ? 'Hide preferences' : 'Customise'}
              </button>
              <button className="cky-btn cky-btn-reject">Reject All</button>
              <button className="cky-btn cky-btn-accept">Accept All</button>
            </div>
          </div>

          {layout.categoriesOnFirstLayer && !isPreferenceOpen && (
            <div className="cky-first-layer-categories">
              {categories.map((category) => (
                <label key={category._id} className="cky-inline-category">
                  <input type="checkbox" defaultChecked={category.key === 'necessary'} disabled={category.key === 'necessary'} />
                  {category.label}
                </label>
              ))}
            </div>
          )}

          {isPushdown && isPreferenceOpen && (
            <div className="cky-pushdown-body">
              <CategoryList categories={categories} />
              <PreferenceFooter />
            </div>
          )}

          <div className="cky-powered">
            Powered by <strong>CookieYes</strong>
          </div>
        </div>
      )}

      {isPreferenceOpen && !isPushdown && (
        <div className={`cky-preference cky-pref-${preferenceStyle}`}>
          <div className="cky-pref-header">
            <h3 className="cky-title">Customise Consent Preferences</h3>
            <button className="cky-close" aria-label="Close" onClick={() => setIsPreferenceOpen(false)}>
              ×
            </button>
          </div>
          <div className="cky-pref-body">
            <CategoryList categories={categories} />
          </div>
          <PreferenceFooter />
        </div>
      )}

      {showRevisit && (
        <button
          className="cky-revisit"
          title="Consent preferences"
          aria-label="Consent preferences"
          onClick={() => setIsPreferenceOpen((open) => !open)}
        >
          <CookieIcon />
        </button>
      )}
    </div>
  );
}

function CategoryList({ categories }) {
  return (
    <div className="cky-categories">
      {categories.map((category) => {
        const isNecessary = category.key === 'necessary';
        return (
          <div key={category._id} className="cky-category">
            <div className="cky-category-head">
              <strong>{category.label}</strong>
              {isNecessary ? (
                <span className="cky-always">Always Active</span>
              ) : (
                <input
                  type="checkbox"
                  className="cky-switch"
                  defaultChecked={category.key === 'functional'}
                  aria-label={`Allow ${category.label}`}
                />
              )}
            </div>
            <p>{category.description}</p>
          </div>
        );
      })}
    </div>
  );
}

function PreferenceFooter() {
  return (
    <div className="cky-pref-footer">
      <button className="cky-btn cky-btn-reject">Reject All</button>
      <button className="cky-btn cky-btn-save">Save My Preferences</button>
      <button className="cky-btn cky-btn-accept">Accept All</button>
    </div>
  );
}
