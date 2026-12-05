import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="screen-state" aria-live="polite">
        Restoring your session...
      </main>
    );
  }

  return user ? children : <Navigate to="/login" replace />;
}