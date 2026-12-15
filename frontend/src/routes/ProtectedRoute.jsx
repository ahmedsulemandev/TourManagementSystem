import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function ProtectedRoute({ children, requiredRole }) {
  const { isAuthenticated, isLoading, user, sessionRestoreError, retrySessionRestore, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (isLoading) {
    return <main className="auth-loading" aria-live="polite">Restoring your MountainMate session…</main>;
  }
  if (sessionRestoreError) {
    return <main className="auth-loading" role="alert"><div><p>{sessionRestoreError}</p><button type="button" onClick={retrySessionRestore}>Retry session check</button><button type="button" onClick={() => { logout(); navigate('/login', { replace: true, state: { from: location } }); }}>Return to login</button></div></main>;
  }
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;
  if (requiredRole && user?.role !== requiredRole) return <Navigate to="/" replace />;
  return children;
}
