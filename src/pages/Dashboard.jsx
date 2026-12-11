import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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

const TABS = [
  { value: 'cookie-list', label: 'Cookie List' },
  { value: 'layout', label: 'Layout' },
  { value: 'colours', label: 'Colours' },
  { value: 'content', label: 'Content' },
  { value: 'general', label: 'General' },
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [cookies, setCookies] = useState([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [activeTab, setActiveTab] = useState('cookie-list'); // one of TABS' values
  const [activeCategoryId, setActiveCategoryId] = useState(null);
  const [isEditingCategory, setIsEditingCategory] = useState(false);
  const [isAddingCookie, setIsAddingCookie] = useState(false);
  const [siteIdCopied, setSiteIdCopied] = useState(false);
  const [layout, setLayout] = useState(null); // last published banner layout
  const [colors, setColors] = useState(null); // last published banner colours
  const [content, setContent] = useState(null); // last published banner text
  const [general, setGeneral] = useState(null); // last published consent template, expiry, reload

  // Loads (and, on a brand-new account, seeds) this user's categories from the server.
  const loadCategories = async () => {
    const { data } = await categoriesApi.getCategories();
    setCategories(data.data.categories);
    setActiveCategoryId((current) => current ?? data.data.categories[0]?._id);
  };

  const loadCookies = async () => {
    const { data } = await cookiesApi.getCookies();
    setCookies(data.data.cookies);
  };

  const loadBannerSettings = async () => {
    const { data } = await bannerSettingsApi.getSettings();
    setLayout(data.data.layout);
    setColors(data.data.colors);
    setContent(data.data.content);
    setGeneral(data.data.general);
  };

  useEffect(() => {
    // allSettled: a failed banner-settings load shouldn't keep the cookie list from showing.
    Promise.allSettled([loadCategories(), loadCookies(), loadBannerSettings()]).finally(() => setIsLoadingCategories(false));
  }, []);

  const activeCategory = categories.find((category) => category._id === activeCategoryId);
  const activeCategoryCookies = cookies.filter((cookie) => cookie.category === activeCategoryId);

  const handleSaveCategory = async (updatedCategory) => {
    await categoriesApi.updateCategory(updatedCategory._id, {
      name: updatedCategory.label,
      description: updatedCategory.description,
    });
    await loadCategories(); // re-fetch so the list reflects exactly what the server saved
    setIsEditingCategory(false);
  };

  const handleCreateCookie = async (newCookie) => {
    await cookiesApi.createCookie(newCookie);
    await loadCookies(); // re-fetch so the list reflects exactly what the server saved
    setIsAddingCookie(false);
  };

  // Throws on failure so the Layout tab can show the server's message.
  const handlePublishLayout = async (newLayout) => {
    const { data } = await bannerSettingsApi.updateLayout(newLayout);
    setLayout(data.data.layout);
  };

  const handlePublishColors = async (newColors) => {
    const { data } = await bannerSettingsApi.updateColors(newColors);
    setColors(data.data.colors);
  };

  // Returns what the server stored, so the Content tab can show the trimmed text.
  const handlePublishContent = async (newContent) => {
    const { data } = await bannerSettingsApi.updateContent(newContent);
    setContent(data.data.content);
    return data.data.content;
  };

  const handlePublishGeneral = async (newGeneral) => {
    const { data } = await bannerSettingsApi.updateGeneral(newGeneral);
    setGeneral(data.data.general);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleCopySiteId = async () => {
    await navigator.clipboard.writeText(user.publicId);
    setSiteIdCopied(true);
    setTimeout(() => setSiteIdCopied(false), 1500);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="logo">
          <span className="dot" />
          CookieYes
        </div>
        <div className="app-header-user">
          <span className="auth-subtitle" style={{ margin: 0 }}>
            {user.name} ({user.email})
          </span>
          <button className="btn-secondary" onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </header>

      <main className="cookie-dashboard">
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

        {isLoadingCategories ? (
          <p className="auth-subtitle">Loading categories...</p>
        ) : activeTab === 'cookie-list' ? (
          <>
            <div className="toolbar-row">
              <div className="toolbar-row-left">
                <select className="language-select" defaultValue="en">
                  <option value="en">English [Default]</option>
                </select>
                <div className="site-id-box">
                  <span className="site-id-label">Site ID</span>
                  <code className="site-id-value">{user.publicId}</code>
                  <button className="icon-button" title="Copy site ID" aria-label="Copy site ID" onClick={handleCopySiteId}>
                    {siteIdCopied ? '✓' : '⧉'}
                  </button>
                </div>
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
            </div>
          </>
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

      {isEditingCategory && (
        <EditCategoryModal
          category={activeCategory}
          onCancel={() => setIsEditingCategory(false)}
          onSave={handleSaveCategory}
        />
      )}

      {isAddingCookie && (
        <AddCookieModal
          categoryId={activeCategoryId}
          onCancel={() => setIsAddingCookie(false)}
          onSave={handleCreateCookie}
        />
      )}
    </div>
  );
}
