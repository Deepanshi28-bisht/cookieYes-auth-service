import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { sitesApi } from '../api/sitesApi';
import { categoriesApi } from '../api/categoriesApi';
import { cookiesApi } from '../api/cookiesApi';
import { bannerSettingsApi } from '../api/bannerSettingsApi';
import EmptyCookieIcon from '../components/EmptyCookieIcon';
import EditCategoryModal from '../components/EditCategoryModal';
import AddCookieModal from '../components/AddCookieModal';
import LayoutTab from '../components/LayoutTab';
import ColoursTab from '../components/ColoursTab';
import ContentTab from '../components/ContentTab';
import GeneralTab from '../components/GeneralTab';
import AppHeader from '../components/AppHeader';
import InstallSnippet from '../components/InstallSnippet';
import ConsentLogTab from '../components/ConsentLogTab';
import Loader from '../components/Loader';

const TABS = [
  { value: 'cookie-list', label: 'Cookie List' },
  { value: 'layout', label: 'Layout' },
  { value: 'colours', label: 'Colours' },
  { value: 'content', label: 'Content' },
  { value: 'general', label: 'General' },
  { value: 'consent-log', label: 'Consent Log' },
];

// One site's banner editor. Rendered as <Dashboard key={siteId} siteId={siteId} />,
// so switching sites gives a fresh component with fresh state.
export default function Dashboard({ siteId }) {
  const [site, setSite] = useState(null);
  const [siteNotFound, setSiteNotFound] = useState(false); // deleted, or not this user's
  const [categories, setCategories] = useState([]);
  const [cookies, setCookies] = useState([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [activeTab, setActiveTab] = useState('cookie-list'); // one of TABS' values
  const [activeCategoryId, setActiveCategoryId] = useState(null);
  const [isEditingCategory, setIsEditingCategory] = useState(false);
  const [isAddingCookie, setIsAddingCookie] = useState(false);
  const [layout, setLayout] = useState(null); // last published banner layout
  const [colors, setColors] = useState(null); // last published banner colours
  const [content, setContent] = useState(null); // last published banner text
  const [general, setGeneral] = useState(null); // last published consent template, expiry, reload

  const loadSite = async () => {
    try {
      const { data } = await sitesApi.get(siteId);
      setSite(data?.data?.site ?? null);
    } catch (err) {
      if (err.response?.status === 404) setSiteNotFound(true);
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

  useEffect(() => {
    // allSettled: a failed banner-settings load shouldn't keep the cookie list from showing.
    Promise.allSettled([loadSite(), loadCategories(), loadCookies(), loadBannerSettings()]).finally(() =>
      setIsLoadingCategories(false)
    );
    // siteId never changes for one Dashboard instance (see the key in App.jsx).
  }, []);

  const activeCategory = categories.find((category) => category._id === activeCategoryId);
  const activeCategoryCookies = cookies.filter((cookie) => cookie.category === activeCategoryId);

  const handleSaveCategory = async (updatedCategory) => {
    await categoriesApi.updateCategory(siteId, updatedCategory._id, {
      name: updatedCategory.label,
      description: updatedCategory.description,
    });
    await loadCategories(); // re-fetch so the list reflects exactly what the server saved
    setIsEditingCategory(false);
  };

  const handleCreateCookie = async (newCookie) => {
    await cookiesApi.createCookie(siteId, newCookie);
    await loadCookies(); // re-fetch so the list reflects exactly what the server saved
    setIsAddingCookie(false);
  };

  // Throws on failure so the Layout tab can show the server's message.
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

  return (
    <div className="app-shell">
      <AppHeader currentSiteId={siteId} />

      {isLoadingCategories ? (
        <main className="cookie-dashboard page-loading">
          <Loader label="Loading your website…" />
        </main>
      ) : (
      <main className="cookie-dashboard">
        {site && (
          <div className="site-heading">
            <h1 className="sites-title">{site.name}</h1>
            {site.status === 'paused' && (
              <span className="status-pill paused" title="The banner is not shown on this website. Resume it from All websites.">
                Paused
              </span>
            )}
          </div>
        )}

        <div className="tabs">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              className={`tab ${activeTab === tab.value ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'cookie-list' ? (
          <>
            {site && <InstallSnippet site={site} />}

            <div className="toolbar-row">
              <div className="toolbar-row-left">
                <select className="language-select" defaultValue="en">
                  <option value="en">English [Default]</option>
                </select>
              </div>
              <button className="btn-secondary" disabled title="Nothing to publish yet">
                Publish changes
              </button>
            </div>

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
                    <p>Could not load the cookie categories. Refresh the page to try again.</p>
                  </div>
                </section>
              ) : (
              <section className="category-panel">
                <div className="category-panel-header">
                  <h2>
                    {activeCategory?.label}
                    <button
                      className="icon-button"
                      title="Edit category"
                      aria-label="Edit category"
                      onClick={() => setIsEditingCategory(true)}
                    >
                      ✎
                    </button>
                  </h2>
                  <button className="link-button" onClick={() => setIsAddingCookie(true)}>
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
                  <table className="cookie-table">
                    <thead>
                      <tr>
                        <th>Cookie ID</th>
                        <th>Domain</th>
                        <th>Duration</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeCategoryCookies.map((cookie) => (
                        <tr key={cookie._id}>
                          <td>{cookie.cookieId}</td>
                          <td>{cookie.domain}</td>
                          <td>{cookie.duration}</td>
                          <td>{cookie.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
              )}
            </div>
          </>
        ) : activeTab === 'consent-log' ? (
          <ConsentLogTab siteId={siteId} site={site} />
        ) : !layout || !colors || !content || !general ? (
          <p className="auth-subtitle">Could not load the banner settings. Refresh the page to try again.</p>
        ) : activeTab === 'layout' ? (
          <LayoutTab
            publishedLayout={layout}
            colors={colors}
            content={content}
            general={general}
            categories={categories}
            cookies={cookies}
            onPublish={handlePublishLayout}
          />
        ) : activeTab === 'colours' ? (
          <ColoursTab
            publishedColors={colors}
            layout={layout}
            content={content}
            general={general}
            categories={categories}
            cookies={cookies}
            onPublish={handlePublishColors}
          />
        ) : activeTab === 'content' ? (
          <ContentTab
            publishedContent={content}
            layout={layout}
            colors={colors}
            general={general}
            categories={categories}
            cookies={cookies}
            onPublish={handlePublishContent}
          />
        ) : (
          <GeneralTab
            publishedGeneral={general}
            layout={layout}
            colors={colors}
            content={content}
            categories={categories}
            cookies={cookies}
            onPublish={handlePublishGeneral}
          />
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

      {isAddingCookie && activeCategoryId && (
        <AddCookieModal
          categoryId={activeCategoryId}
          onCancel={() => setIsAddingCookie(false)}
          onSave={handleCreateCookie}
        />
      )}
    </div>
  );
}
