import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from './Loader';
import ConnectionError from './ConnectionError';

// Pages that need a logged-in user. Not logged in → the login page.
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading, connectionError, retry } = useAuth();

  if (isLoading) {
    return <Loader label="Checking your session…" fullPage />;
  }

  // The server couldn't be reached: the user may well still be logged in,
  // so don't throw them out to the login page.
  if (connectionError) {
    return <ConnectionError onRetry={retry} />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
