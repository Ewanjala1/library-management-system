import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function AdminBookingsPage() {
  const { token: contextToken } = useAuth();
  const token = contextToken || localStorage.getItem('token');

  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAllBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const query = statusFilter ? `?status=${statusFilter}` : '';
      const res = await fetch(`${API_BASE}/bookings${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to load bookings');
      }
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Unable to load bookings.');
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter]);

  useEffect(() => {
    fetchAllBookings();
  }, [fetchAllBookings]);

  const handleCancel = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/bookings/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const updated = await res.json();
        setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
      }
    } catch {
      // Ignore
    }
  };

  return (
    <div className="admin-page">
      <div className="page-header reading-list-header">
        <div>
          <h1 className="page-title">All Space Bookings</h1>
          <p className="page-subtitle">
            View and manage library study room and lab reservations across all patrons.
          </p>
        </div>

        <div className="filter-group">
          <label htmlFor="booking-status-filter" className="filter-label">
            Status:
          </label>
          <select
            id="booking-status-filter"
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PENDING">Pending</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {error && <div className="form-alert form-alert-error">{error}</div>}

      {loading ? (
        <p className="muted-text">Loading space bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="state-message empty-state">
          <h3>No bookings found</h3>
          <p>No space bookings match the current filter.</p>
        </div>
      ) : (
        <div className="admin-list">
          {bookings.map((b) => (
            <div key={b.id} className="admin-card">
              <div className="admin-card-main">
                <div className="booking-title-row">
                  <h3>{b.space?.name || `Space #${b.spaceId}`}</h3>
                  <span className={`status-badge status-${(b.status || 'CONFIRMED').toLowerCase()}`}>
                    {b.status || 'CONFIRMED'}
                  </span>
                </div>
                <p className="admin-meta">
                  Patron: <strong>{b.user?.name}</strong> ({b.user?.email})
                </p>
                <p className="admin-meta">
                  {b.date} &bull; {b.startTime} &ndash; {b.endTime}
                  {b.purpose && ` • ${b.purpose}`}
                </p>
              </div>

              <div className="admin-card-actions">
                {b.status !== 'CANCELLED' && (
                  <button
                    type="button"
                    className="danger-outline-btn"
                    onClick={() => handleCancel(b.id)}
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
