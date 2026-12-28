import { useState } from 'react';
import { colorsToCssVars } from '../data/colorThemes';
import CookieIcon from './CookieIcon';
import { UI_TEXT } from '../data/languages';

// Privacy overviews longer than this are cut short behind "Show more"
// (same as OVERVIEW_PREVIEW_LENGTH in server/public/banner.js).
const OVERVIEW_PREVIEW_LENGTH = 200;

// A mock web page with the consent banner drawn on top, laid out, coloured
// and worded the same way server/public/banner.js does it on a real site.
//
// initialView: what to show first — 'notice', 'preferences' (preference
// centre open), 'optout' (US "Do Not Sell" dialog open) or 'revisit'
// (visitor already chose: only the revisit button). Remount with a new
// `key` to switch it.
//
// lang: the language shown, for the banner's built-in text ("Always
// Active", "Close"…). `content` and `categories` arrive already translated.
//
// region: with the "GDPR & US State Laws" template, which visitor to
// preview as — 'eu' (GDPR banner) or 'us' (opt-out banner).
export default function BannerPreview({
  layout,
  colors,
  content,
  general,
  categories = [],
  cookies = [],
  device,
  lang = 'en',
  initialView = 'notice',
  region = 'eu',
}) {
  const template = general?.consentTemplate;
  const mode = template === 'us' || (template === 'gdpr_us' && region === 'us') ? 'us' : 'gdpr';
  const showRevisit = initialView === 'revisit';
  const ui = UI_TEXT[lang] ?? UI_TEXT.en;
  const [poweredBefore, poweredAfter = ''] = ui.poweredBy.split('{brand}');
  // Each content section may be missing (e.g. an older server): treat it as empty.
  const notice = content?.notice ?? {};
  const preference = content?.preference ?? {};
  const cookieList = content?.cookieList ?? {};
  const optOut = content?.optOut ?? {};
  const revisit = content?.revisit ?? {};

  // An open panel ('preferences' | 'optout') is "open for" one notice
  // layout: change the notice and it closes, so the user sees the first
  // layer they configured.
  const noticeKey = `${mode}|${layout.noticeType}|${layout.position}|${layout.categoriesOnFirstLayer}`;
  const firstPanel =
    initialView === 'preferences' || initialView === 'optout' ? (mode === 'us' ? 'optout' : 'preferences') : null;
  const [panel, setPanel] = useState({ name: firstPanel, key: noticeKey });
  const openPanel = panel.key === noticeKey ? panel.name : null;
  const setOpenPanel = (name) => setPanel({ name, key: noticeKey });

  const isPreferenceOpen = openPanel === 'preferences';
  const isOptOutOpen = openPanel === 'optout';
  const togglePreferences = () => setOpenPanel(isPreferenceOpen ? null : 'preferences');
  const openFromRevisit = () => setOpenPanel(mode === 'us' ? 'optout' : 'preferences');

  // Push-down needs the notice on screen; from the revisit button the
  // preference centre opens as a centred dialog instead.
  const isPushdown = layout.preferenceCenter === 'pushdown' && !showRevisit;
  const preferenceStyle = layout.preferenceCenter === 'sidebar' ? 'sidebar' : 'center';
  // A push-down preference centre expands inside the notice instead of
  // opening on top of the page, so the notice stays visible.
  const showNotice = !showRevisit && !isOptOutOpen && (!isPreferenceOpen || isPushdown);
  const showOverlay =
    (!showRevisit && layout.noticeType === 'popup') || isOptOutOpen || (isPreferenceOpen && !isPushdown);
  // A US notice has no buttons, so it always gets the [X] to dismiss it.
  const hasClose = mode === 'us' || notice.closeButton;

  const cookiesByCategory = (categoryId) => cookies.filter((cookie) => cookie.category === categoryId);

  return (
    <div className={`preview-frame preview-${device}`} lang={lang} style={colors ? colorsToCssVars(colors) : undefined}>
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
        <div
          className={`cky-notice cky-${layout.noticeType} cky-pos-${layout.position} ${hasClose ? 'cky-has-close' : ''}`}
        >
          {hasClose && (
            <button className="cky-close cky-notice-close" aria-label={ui.close}>
              ×
            </button>
          )}
          <h3 className="cky-title">{notice.title}</h3>

          {mode === 'us' ? (
            <div className="cky-notice-body">
              <p className="cky-text">
                {notice.message}
                <PolicyLink notice={notice} />
                <br />
                <button className="cky-dns" onClick={() => setOpenPanel('optout')}>
                  {optOut.linkLabel}
                </button>
              </p>
            </div>
          ) : (
            <>
              <div className="cky-notice-body">
                <p className="cky-text">
                  {notice.message}
                  <PolicyLink notice={notice} />
                </p>
                <NoticeButtons
                  content={content}
                  categoriesOnFirstLayer={layout.categoriesOnFirstLayer}
                  onCustomise={togglePreferences}
                />
              </div>

              {layout.categoriesOnFirstLayer && notice.customiseEnabled && !isPreferenceOpen && (
                <div className="cky-first-layer-categories">
                  {categories.map((category) => (
                    <label key={category._id} className="cky-inline-category">
                      <input
                        type="checkbox"
                        defaultChecked={category.key === 'necessary'}
                        disabled={category.key === 'necessary'}
                      />
                      {category.label}
                    </label>
                  ))}
                </div>
              )}

              {isPushdown && isPreferenceOpen && (
                <div className="cky-pushdown-body">
                  <Overview preference={preference} />
                  <CategoryList categories={categories} cookiesByCategory={cookiesByCategory} cookieList={cookieList} ui={ui} />
                  <PreferenceFooter content={content} />
                </div>
              )}
            </>
          )}

          <div className="cky-powered">
            {poweredBefore}
            <strong>CookieYes</strong>
            {poweredAfter}
          </div>
        </div>
      )}

      {isPreferenceOpen && !isPushdown && (
        <div className={`cky-preference cky-pref-${preferenceStyle}`}>
          <div className="cky-pref-header">
            <h3 className="cky-title">{preference.title}</h3>
            <button className="cky-close" aria-label={ui.close} onClick={() => setOpenPanel(null)}>
              ×
            </button>
          </div>
          <div className="cky-pref-body">
            <Overview preference={preference} />
            <CategoryList categories={categories} cookiesByCategory={cookiesByCategory} cookieList={cookieList} ui={ui} />
          </div>
          <PreferenceFooter content={content} />
        </div>
      )}

      {isOptOutOpen && (
        <div className="cky-preference cky-pref-center">
          <div className="cky-pref-header">
            <h3 className="cky-title">{optOut.title}</h3>
            <button className="cky-close" aria-label={ui.close} onClick={() => setOpenPanel(null)}>
              ×
            </button>
          </div>
          <div className="cky-pref-body">
            <p className="cky-overview">
              {optOut.description}
              <PolicyLink notice={notice} />
            </p>
            <label className="cky-optout-check">
              <input type="checkbox" />
              {optOut.linkLabel}
            </label>
          </div>
          <div className="cky-pref-footer">
            <button className="cky-btn cky-btn-reject" onClick={() => setOpenPanel(null)}>
              {optOut.cancelLabel}
            </button>
            <button className="cky-btn cky-btn-save">{preference.saveLabel}</button>
          </div>
        </div>
      )}

      {showRevisit &&
        (revisit.enabled ? (
          <button
            className={`cky-revisit cky-revisit-${revisit.position}`}
            data-tooltip={revisit.hoverText}
            aria-label={revisit.hoverText}
            onClick={() => (openPanel ? setOpenPanel(null) : openFromRevisit())}
          >
            <CookieIcon />
          </button>
        ) : (
          !openPanel && <p className="preview-note">The revisit consent button is turned off.</p>
        ))}
    </div>
  );
}

function PolicyLink({ notice }) {
  if (!/^https?:\/\//i.test(notice?.privacyLinkUrl ?? '')) return null;
  return (
    <>
      {' '}
      <a className="cky-link" href={notice.privacyLinkUrl} target="_blank" rel="noopener noreferrer">
        {notice.privacyLinkText}
      </a>
    </>
  );
}

// Only the buttons the site owner left enabled. With categories on the
// first layer the live banner swaps "Customise" for a "Save" button.
function NoticeButtons({ content, categoriesOnFirstLayer, onCustomise }) {
  const notice = content?.notice ?? {};
  const preference = content?.preference ?? {};
  if (!notice.customiseEnabled && !notice.rejectEnabled && !notice.acceptEnabled) return null;
  return (
    <div className="cky-buttons">
      {notice.customiseEnabled && (
        <button className="cky-btn cky-btn-customise" onClick={categoriesOnFirstLayer ? undefined : onCustomise}>
          {categoriesOnFirstLayer ? preference.saveLabel : notice.customiseLabel}
        </button>
      )}
      {notice.rejectEnabled && <button className="cky-btn cky-btn-reject">{notice.rejectLabel}</button>}
      {notice.acceptEnabled && <button className="cky-btn cky-btn-accept">{notice.acceptLabel}</button>}
    </div>
  );
}

function Overview({ preference }) {
  const [expanded, setExpanded] = useState(false);
  const text = preference?.overview ?? '';
  const isLong = text.length > OVERVIEW_PREVIEW_LENGTH;
  const shown =
    isLong && !expanded ? `${text.slice(0, OVERVIEW_PREVIEW_LENGTH).replace(/\s+\S*$/, '')}…` : text;

  return (
    <p className="cky-overview">
      {shown}
      {isLong && (
        <button className="cky-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? preference?.showLessLabel : preference?.showMoreLabel}
        </button>
      )}
    </p>
  );
}

function CategoryList({ categories, cookiesByCategory, cookieList, ui }) {
  const [expanded, setExpanded] = useState({}); // { [categoryId]: true }

  return (
    <div className="cky-categories">
      {categories.map((category) => {
        const isNecessary = category.key === 'necessary';
        const isExpanded = !!expanded[category._id];
        const categoryCookies = cookiesByCategory(category._id);
        return (
          <div key={category._id} className="cky-category">
            <div className="cky-category-head">
              <button
                className="cky-cat-toggle"
                aria-expanded={isExpanded}
                onClick={() => setExpanded((current) => ({ ...current, [category._id]: !isExpanded }))}
              >
                <span className="cky-chevron" aria-hidden="true" />
                <strong>{category.label}</strong>
              </button>
              {isNecessary ? (
                <span className="cky-always">{ui.alwaysActive}</span>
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

            {isExpanded &&
              (categoryCookies.length === 0 ? (
                <div className="cky-empty">{cookieList.emptyText}</div>
              ) : (
                <div className="cky-cookies">
                  {categoryCookies.map((cookie) => (
                    <table key={cookie._id} className="cky-cookie">
                      <tbody>
                        <tr>
                          <th scope="row">{cookieList.cookieHeading}</th>
                          <td>{cookie.cookieId}</td>
                        </tr>
                        <tr>
                          <th scope="row">{cookieList.durationHeading}</th>
                          <td>{cookie.duration}</td>
                        </tr>
                        <tr>
                          <th scope="row">{cookieList.descriptionHeading}</th>
                          <td>{cookie.description}</td>
                        </tr>
                      </tbody>
                    </table>
                  ))}
                </div>
              ))}
          </div>
        );
      })}
    </div>
  );
}

function PreferenceFooter({ content }) {
  const notice = content?.notice ?? {};
  const preference = content?.preference ?? {};
  return (
    <div className="cky-pref-footer">
      <button className="cky-btn cky-btn-reject">{notice.rejectLabel}</button>
      <button className="cky-btn cky-btn-save">{preference.saveLabel}</button>
      <button className="cky-btn cky-btn-accept">{notice.acceptLabel}</button>
    </div>
  );
}
