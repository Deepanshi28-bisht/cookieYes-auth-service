import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from './Loader';

// Login, sign-up and password pages: someone already logged in goes
// straight to their websites instead of seeing a login form.
export default function PublicOnlyRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <Loader label="Checking your session…" fullPage />;
  }

  if (isAuthenticated) {
    return <Navigate to="/sites" replace />;
  }

  return children;
}
