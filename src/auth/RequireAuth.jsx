import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p role="status">Restoring your session…</p>;
  // Remember the requested page so the login form can send the user back to it.
  return user ? <Outlet key={user.uid} /> : <Navigate to="/login" replace state={{ from: location }} />;
}
