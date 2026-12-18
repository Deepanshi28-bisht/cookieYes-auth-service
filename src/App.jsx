import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Sites from './pages/Sites';
import Dashboard from './pages/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';

// The key makes React throw away the old site's Dashboard (and all its
// state: categories, cookies, unsaved tab edits) when the site changes,
// instead of reusing it and briefly showing one site's data on another.
function SiteDashboard() {
  const { siteId } = useParams();
  return <Dashboard key={siteId} siteId={siteId} />;
}

const publicOnly = (page) => <PublicOnlyRoute>{page}</PublicOnlyRoute>;
const protectedPage = (page) => <ProtectedRoute>{page}</ProtectedRoute>;

function App() {
  return (
    <Routes>
      {/* Logged in → your websites; logged out → ProtectedRoute sends you to log in. */}
      <Route path="/" element={<Navigate to="/sites" replace />} />
      <Route path="/login" element={publicOnly(<Login />)} />
      <Route path="/register" element={publicOnly(<Register />)} />
      <Route path="/forgot-password" element={publicOnly(<ForgotPassword />)} />
      {/* Not public-only: someone logged in may still open a reset link from their email. */}
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/sites" element={protectedPage(<Sites />)} />
      <Route path="/sites/:siteId" element={protectedPage(<SiteDashboard />)} />
      {/* Old single-site address — bookmarks still land somewhere useful. */}
      <Route path="/dashboard" element={<Navigate to="/sites" replace />} />
      <Route path="*" element={<Navigate to="/sites" replace />} />
    </Routes>
  );
}

export default App;
