import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { categoriesApi } from '../api/categoriesApi';
import { cookiesApi } from '../api/cookiesApi';
import EmptyCookieIcon from '../components/EmptyCookieIcon';
import EditCategoryModal from '../components/EditCategoryModal';
import AddCookieModal from '../components/AddCookieModal';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [cookies, setCookies] = useState([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [activeTab, setActiveTab] = useState('cookie-list'); // 'cookie-list' | 'scan-history'
  const [activeCategoryId, setActiveCategoryId] = useState(null);
  const [isEditingCategory, setIsEditingCategory] = useState(false);
  const [isAddingCookie, setIsAddingCookie] = useState(false);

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

  useEffect(() => {
    Promise.all([loadCategories(), loadCookies()]).finally(() => setIsLoadingCategories(false));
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

  const handleLogout = async () => {
    await logout();
    navigate('/login');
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
          <button
            className={`tab ${activeTab === 'cookie-list' ? 'active' : ''}`}
            onClick={() => setActiveTab('cookie-list')}
          >
            Cookie List
          </button>
          <button
            className={`tab ${activeTab === 'scan-history' ? 'active' : ''}`}
            onClick={() => setActiveTab('scan-history')}
          >
            Scan History
          </button>
        </div>

        {isLoadingCategories ? (
          <p className="auth-subtitle">Loading categories...</p>
        ) : activeTab === 'cookie-list' ? (
          <>
            <div className="toolbar-row">
              <select className="language-select" defaultValue="en">
                <option value="en">English [Default]</option>
              </select>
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
        ) : (
          <div className="empty-state" style={{ marginTop: '60px' }}>
            <p>No scan history yet.</p>
          </div>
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
