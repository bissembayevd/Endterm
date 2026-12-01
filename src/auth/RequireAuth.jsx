import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function RequireAuth() {
  const { user, loading } = useAuth();
  if (loading) return <p role="status">Restoring your session…</p>;
  return user ? <Outlet key={user.uid} /> : <Navigate to="/login" replace />;
}
