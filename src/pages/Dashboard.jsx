import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { sitesApi } from '../api/sitesApi';
import { categoriesApi } from '../api/categoriesApi';
import { cookiesApi } from '../api/cookiesApi';
import { bannerSettingsApi } from '../api/bannerSettingsApi';
import { getErrorMessage } from '../utils/getErrorMessage';
import EmptyCookieIcon from '../components/EmptyCookieIcon';
import EditCategoryModal from '../components/EditCategoryModal';
import CookieModal from '../components/CookieEntryForm';
import LayoutTab from '../components/LayoutTab';
import ColoursTab from '../components/ColoursTab';
import ContentTab from '../components/ContentTab';
import GeneralTab from '../components/GeneralTab';
import AppHeader from '../components/AppHeader';
import InstallSnippet from '../components/InstallSnippet';
import ConsentLogTab from '../components/ConsentLogTab';
import Loader from '../components/Loader';
import Alert from '../components/Alert';

const TABS = [
  { value: 'cookie-list', label: 'Cookie List' },
  { value: 'layout', label: 'Layout' },
  { value: 'colours', label: 'Colours' },
  { value: 'content', label: 'Content' },
  { value: 'general', label: 'General' },
  { value: 'consent-log', label: 'Consent Log' },
];
const EDITOR_TABS = ['layout', 'colours', 'content', 'general']; // the ones with a draft and "Publish"
const TAB_LABEL = Object.fromEntries(TABS.map((t) => [t.value, t.label]));

// One site's banner editor. Rendered as <Dashboard key={siteId} siteId={siteId} />,
// so switching sites gives a fresh component with fresh state.
export default function Dashboard({ siteId }) {
  const [site, setSite] = useState(null);
  const [siteNotFound, setSiteNotFound] = useState(false); // deleted, or not this user's
  const [loadError, setLoadError] = useState(''); // the site itself couldn't be loaded (not a 404)
  const [categories, setCategories] = useState([]);
  const [cookies, setCookies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCategoryId, setActiveCategoryId] = useState(null);
  const [isEditingCategory, setIsEditingCategory] = useState(false);
  const [cookieModal, setCookieModal] = useState(null); // null | { cookie?: existing cookie to edit }
  const [listError, setListError] = useState(''); // e.g. a failed cookie delete
  const [deletingCookieId, setDeletingCookieId] = useState(null);
  const [isResuming, setIsResuming] = useState(false);
  const [layout, setLayout] = useState(null); // last published banner layout
  const [colors, setColors] = useState(null); // last published banner colours
  const [content, setContent] = useState(null); // last published banner text
  const [general, setGeneral] = useState(null); // last published consent template, expiry, reload

  // The open tab lives in the URL (?tab=content), so a refresh, the Back
  // button or a shared link lands on the same tab.
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = TAB_LABEL[searchParams.get('tab')] ? searchParams.get('tab') : 'cookie-list';
  const setActiveTab = (tab) => {
    setVisitedTabs((current) => (current.has(tab) ? current : new Set(current).add(tab)));
    setSearchParams(tab === 'cookie-list' ? {} : { tab }, { replace: true });
  };

  // Editor tabs stay mounted once opened (just hidden), so switching tabs
  // keeps their unpublished drafts. Each reports whether it has changes.
  const [visitedTabs, setVisitedTabs] = useState(() => new Set([activeTab]));
  const [dirtyTabs, setDirtyTabs] = useState({}); // { layout: true, … }
  const dirtyHandlers = useMemo(
    () =>
      Object.fromEntries(
        EDITOR_TABS.map((tab) => [tab, (dirty) => setDirtyTabs((current) => (current[tab] === dirty ? current : { ...current, [tab]: dirty }))])
      ),
    []
  );
  const dirtyTabNames = EDITOR_TABS.filter((tab) => dirtyTabs[tab]).map((tab) => TAB_LABEL[tab]);
  const isDirty = dirtyTabNames.length > 0;

  // Closing the browser tab or reloading with unpublished changes: the
  // browser shows its own "Leave site?" prompt.
  useEffect(() => {
    if (!isDirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  // Used by the header (All websites, site switcher, Log Out).
  const confirmLeave = useCallback(
    () =>
      !isDirty ||
      window.confirm(`You have unpublished changes in ${dirtyTabNames.join(', ')}. Leave and lose them?`),
    [isDirty, dirtyTabNames]
  );

  const loadSite = async () => {
    try {
      const { data } = await sitesApi.get(siteId);
      setSite(data?.data?.site ?? null);
    } catch (err) {
      if (err.response?.status === 404) setSiteNotFound(true);
      else setLoadError(getErrorMessage(err));
      throw err;
    }
  };

  // Loads (and, on a brand-new site, seeds) this site's categories from the server.
  const loadCategories = async () => {
    const { data } = await categoriesApi.getCategories(siteId);
    const loaded = data?.data?.categories ?? [];
    setCategories(loaded);
    setActiveCategoryId((current) => current ?? loaded[0]?._id ?? null);
  };

  const loadCookies = async () => {
    const { data } = await cookiesApi.getCookies(siteId);
    setCookies(data?.data?.cookies ?? []);
  };

  const loadBannerSettings = async () => {
    const { data } = await bannerSettingsApi.getSettings(siteId);
    const settings = data?.data ?? {};
    setLayout(settings.layout ?? null);
    setColors(settings.colors ?? null);
    setContent(settings.content ?? null);
    setGeneral(settings.general ?? null);
  };

  const loadAll = () => {
    setIsLoading(true);
    setLoadError('');
    // allSettled: a failed banner-settings load shouldn't keep the cookie list from showing.
    return Promise.allSettled([loadSite(), loadCategories(), loadCookies(), loadBannerSettings()]).finally(() =>
      setIsLoading(false)
    );
  };

  useEffect(() => {
    loadAll();
    // Runs once: siteId never changes for one Dashboard instance (see the key
    // in App.jsx), and the loaders only use siteId and state setters.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeCategory = categories.find((category) => category._id === activeCategoryId);
  const activeCategoryCookies = cookies.filter((cookie) => cookie.category === activeCategoryId);

  // Throws on failure, so the modal can show the server's message.
  const handleSaveCategory = async (updatedCategory) => {
    await categoriesApi.updateCategory(siteId, updatedCategory._id, {
      name: updatedCategory.label,
      description: updatedCategory.description,
    });
    await loadCategories(); // re-fetch so the list reflects exactly what the server saved
    setIsEditingCategory(false);
  };

  // Add or edit, depending on what the modal was opened with. Throws on failure.
  const handleSaveCookie = async (payload) => {
    const existing = cookieModal?.cookie;
    if (existing) await cookiesApi.updateCookie(siteId, existing._id, payload);
    else await cookiesApi.createCookie(siteId, payload);
    await loadCookies(); // re-fetch so the list reflects exactly what the server saved
    setCookieModal(null);
  };

  const handleDeleteCookie = async (cookie) => {
    if (!window.confirm(`Delete the cookie "${cookie.cookieId}"? It disappears from your live banner straight away.`)) return;
    setListError('');
    setDeletingCookieId(cookie._id);
    try {
      await cookiesApi.deleteCookie(siteId, cookie._id);
      setCookies((current) => current.filter((c) => c._id !== cookie._id));
    } catch (err) {
      setListError(getErrorMessage(err));
    } finally {
      setDeletingCookieId(null);
    }
  };

  const handleResume = async () => {
    setIsResuming(true);
    try {
      const { data } = await sitesApi.update(siteId, { status: 'active' });
      setSite(data?.data?.site ?? { ...site, status: 'active' });
    } catch (err) {
      setListError(getErrorMessage(err));
    } finally {
      setIsResuming(false);
    }
  };

  // Throws on failure so each tab can show the server's message.
  const handlePublishLayout = async (newLayout) => {
    const { data } = await bannerSettingsApi.updateLayout(siteId, newLayout);
    setLayout(data?.data?.layout ?? newLayout);
  };

  const handlePublishColors = async (newColors) => {
    const { data } = await bannerSettingsApi.updateColors(siteId, newColors);
    setColors(data?.data?.colors ?? newColors);
  };

  // Returns what the server stored, so the Content tab can show the trimmed text.
  const handlePublishContent = async (newContent) => {
    const { data } = await bannerSettingsApi.updateContent(siteId, newContent);
    const saved = data?.data?.content ?? newContent;
    setContent(saved);
    return saved;
  };

  const handlePublishGeneral = async (newGeneral) => {
    const { data } = await bannerSettingsApi.updateGeneral(siteId, newGeneral);
    setGeneral(data?.data?.general ?? newGeneral);
  };

  // Deleted site, someone else's site id, or a mistyped URL: back to the list.
  if (siteNotFound) {
    return <Navigate to="/sites" replace />;
  }

  const settingsLoaded = layout && colors && content && general;
  const shared = { layout, colors, content, general, categories, cookies };

  // An editor tab, mounted once visited and then only hidden.
  const editorTab = (tab, element) =>
    visitedTabs.has(tab) && (
      <div key={tab} hidden={activeTab !== tab}>
        {element}
      </div>
    );

  const cookieList = (
    <>
      {site && <InstallSnippet site={site} googleConsentMode={Boolean(general?.googleConsentMode)} />}

      <p className="content-hint cookie-list-hint">
        Changes to categories and cookies go live on your banner as soon as you save them.
      </p>
      <Alert message={listError} />

      <div className="cookie-list-grid">
        <aside className="category-sidebar">
          {categories.map((category) => {
            const count = cookies.filter((cookie) => cookie.category === category._id).length;
            return (
              <button
                key={category._id}
                className={`category-item ${category._id === activeCategoryId ? 'active' : ''}`}
                onClick={() => setActiveCategoryId(category._id)}
              >
                {category.label} <span className="category-count">({count} Cookies)</span>
              </button>
            );
          })}
        </aside>
        

        {!activeCategory ? (
          <section className="category-panel">
            <div className="empty-state">
              <p>Could not load the cookie categories.</p>
              <button className="btn-blue" onClick={loadAll}>
                Try again
              </button>
            </div>
          </section>
        ) : (
          <section className="category-panel">
            <div className="category-panel-header">
              <h2>
                {activeCategory.label}
                <button
                  className="icon-button"
                  title="Edit category"
                  aria-label="Edit category"
                  onClick={() => setIsEditingCategory(true)}
                >
                  ✎
                </button>
              </h2>
              <button className="link-button" onClick={() => setCookieModal({})}>
                + Add Cookie
              </button>
            </div>

            <p className="category-description">{activeCategory.description}</p>

            {activeCategoryCookies.length === 0 ? (
              <div className="empty-state">
                <EmptyCookieIcon />
                <p>No cookies found for this category!</p>
              </div>
            ) : (
              <div className="table-scroll">
                <table className="cookie-table">
                  <thead>
                    <tr>
                      <th>Cookie ID</th>
                      <th>Domain</th>
                      <th>Duration</th>
                      <th>Description</th>
                      <th aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {activeCategoryCookies.map((cookie) => (
                      <tr key={cookie._id}>
                        <td>{cookie.cookieId}</td>
                        <td>{cookie.domain}</td>
                        <td>{cookie.duration}</td>
                        <td>{cookie.description}</td>
                        <td className="row-actions">
                          <button className="link-button" onClick={() => setCookieModal({ cookie })}>
                            Edit
                          </button>
                          <button
                            className="link-button danger"
                            disabled={deletingCookieId === cookie._id}
                            onClick={() => handleDeleteCookie(cookie)}
                          >
                            {deletingCookieId === cookie._id ? 'Deleting…' : 'Delete'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );

  return (
    <div className="app-shell">
      <AppHeader currentSiteId={siteId} confirmLeave={confirmLeave} />

      {isLoading ? (
        <main className="cookie-dashboard page-loading">
          <Loader label="Loading your website…" />
        </main>
      ) : loadError ? (
        // Not a 404 (that goes back to the list): the server or connection failed.
        <main className="cookie-dashboard">
          <div className="sites-empty">
            <h2>We couldn't load this website</h2>
            <p>{loadError}</p>
            <button className="btn-blue" onClick={loadAll}>
              Try again
            </button>
          </div>
        </main>
      ) : (
        <main className="cookie-dashboard">
          {site && (
            <div className="site-heading">
              <h1 className="sites-title">{site.name}</h1>
              {site.status === 'paused' && (
                <>
                  <span className="status-pill paused" title="The banner is not shown on this website.">
                    Paused
                  </span>
                  <button className="btn-outline btn-small" onClick={handleResume} disabled={isResuming}>
                    {isResuming ? 'Resuming…' : 'Resume banner'}
                  </button>
                </>
              )}
            </div>
          )}

          <div className="tabs" role="tablist">
            {TABS.map((tab) => (
              <button
                key={tab.value}
                role="tab"
                aria-selected={activeTab === tab.value}
                className={`tab ${activeTab === tab.value ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.value)}
              >
                {tab.label}
                {dirtyTabs[tab.value] && (
                  <span className="tab-dirty" title="Unpublished changes" aria-label="(unpublished changes)" />
                )}
              </button>
            ))}
          </div>

          {activeTab === 'cookie-list' && cookieList}
          {activeTab === 'consent-log' && <ConsentLogTab siteId={siteId} site={site} />}

          {EDITOR_TABS.includes(activeTab) && !settingsLoaded && (
            <div className="empty-state">
              <p>Could not load the banner settings.</p>
              <button className="btn-blue" onClick={loadAll}>
                Try again
              </button>
            </div>
          )}

          {settingsLoaded && (
            <>
              {editorTab(
                'layout',
                <LayoutTab {...shared} publishedLayout={layout} onPublish={handlePublishLayout} onDirtyChange={dirtyHandlers.layout} />
              )}
              {editorTab(
                'colours',
                <ColoursTab {...shared} publishedColors={colors} onPublish={handlePublishColors} onDirtyChange={dirtyHandlers.colours} />
              )}
              {editorTab(
                'content',
                <ContentTab {...shared} publishedContent={content} onPublish={handlePublishContent} onDirtyChange={dirtyHandlers.content} />
              )}
              {editorTab(
                'general',
                <GeneralTab {...shared} publishedGeneral={general} onPublish={handlePublishGeneral} onDirtyChange={dirtyHandlers.general} />
              )}
            </>
          )}
        </main>
      )}

      {isEditingCategory && activeCategory && (
        <EditCategoryModal
          category={activeCategory}
          onCancel={() => setIsEditingCategory(false)}
          onSave={handleSaveCategory}
        />
      )}

      {cookieModal && activeCategoryId && (
        <CookieModal
          cookie={cookieModal.cookie}
          categoryId={activeCategoryId}
          categories={categories}
          onCancel={() => setCookieModal(null)}
          onSave={handleSaveCookie}
        />
      )}
    </div>
  );
}
