import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useReadingList } from '../context/ReadingListContext';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { items, dispatch } = useReadingList();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    dispatch({ type: 'CLEAR_LIST' });
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="nav-content">
        <Link to="/" className="brand">
          <span className="brand-icon">📚</span>
          <span className="brand-title">Library Catalog</span>
        </Link>

        <nav className="nav-links">
          <Link to="/" className="nav-link">
            Catalog
          </Link>
          <Link to="/spaces" className="nav-link">
            Book a Space
          </Link>
          <Link to="/reading-list" className="nav-link reading-list-link">
            Reading List
            <span className="reading-list-badge" aria-label="Reading list count">
              {items.length}
            </span>
          </Link>

          {user?.role === 'LIBRARIAN' && (
            <>
              <Link to="/admin/borrow-requests" className="nav-link nav-admin-link">
                Manage Requests
              </Link>
              <Link to="/admin/bookings" className="nav-link nav-admin-link">
                All Bookings
              </Link>
            </>
          )}

          {isAuthenticated ? (
            <div className="nav-user-group">
              <span className="nav-user-name" title={user?.email || ''}>
                {user?.name || user?.email || 'Member'}
              </span>
              <button type="button" className="nav-logout-btn" onClick={handleLogout}>
                Logout
              </button>
            </div>
          ) : (
            <div className="nav-auth-links">
              <Link to="/login" className="nav-link">
                Login
              </Link>
              <Link to="/register" className="nav-register-btn">
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
