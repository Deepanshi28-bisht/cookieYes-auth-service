import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Sites from './pages/Sites';
import Dashboard from './pages/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';

// The key makes React throw away the old site's Dashboard (and all its
// state: categories, cookies, unsaved tab edits) when the site changes,
// instead of reusing it and briefly showing one site's data on another.
function SiteDashboard() {
  const { siteId } = useParams();
  return <Dashboard key={siteId} siteId={siteId} />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route
        path="/sites"
        element={
          <ProtectedRoute>
            <Sites />
          </ProtectedRoute>
        }
      />
      <Route
        path="/sites/:siteId"
        element={
          <ProtectedRoute>
            <SiteDashboard />
          </ProtectedRoute>
        }
      />
      {/* Old single-site address — bookmarks still land somewhere useful. */}
      <Route path="/dashboard" element={<Navigate to="/sites" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
