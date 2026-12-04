import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AdminRoute({ children }) {
  const { token: contextToken, user } = useAuth();
  const location = useLocation();
  const token = contextToken || localStorage.getItem('token');

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user?.role !== 'LIBRARIAN') {
    return <Navigate to="/" replace />;
  }

  return children ? children : <Outlet />;
}
