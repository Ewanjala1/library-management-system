import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function AdminBorrowRequestsPage() {
  const { token: contextToken } = useAuth();
  const token = contextToken || localStorage.getItem('token');

  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [returnDateMap, setReturnDateMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const fetchAllRequests = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const query = statusFilter ? `?status=${statusFilter}` : '';
      const res = await fetch(`${API_BASE}/borrow-requests${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to load borrow requests');
      }
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Unable to load borrow requests.');
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter]);

  useEffect(() => {
    fetchAllRequests();
  }, [fetchAllRequests]);

  const handleStatusUpdate = async (id, status) => {
    setError('');
    setFeedback('');
    try {
      const payload = { status };
      if (status === 'RETURNED' && returnDateMap[id]) {
        payload.returnDate = returnDateMap[id];
      }

      const res = await fetch(`${API_BASE}/borrow-requests/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const updated = await res.json();
      if (!res.ok) {
        throw new Error(updated.message || 'Failed to update status');
      }

      setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
      const fineNote =
        updated.status === 'RETURNED' && updated.fineAmount > 0
          ? ` (Late fine calculated: $${Number(updated.fineAmount).toFixed(2)})`
          : '';
      setFeedback(`Request #${id} updated to ${updated.status}${fineNote}.`);
    } catch (err) {
      setError(err.message || 'Could not update borrow request.');
    }
  };

  return (
    <div className="admin-page">
      <div className="page-header reading-list-header">
        <div>
          <h1 className="page-title">Manage Borrow Requests</h1>
          <p className="page-subtitle">
            Approve, check out, reject, or process book returns with automatic overdue fine calculation.
          </p>
        </div>

        <div className="filter-group">
          <label htmlFor="admin-status-filter" className="filter-label">
            Status:
          </label>
          <select
            id="admin-status-filter"
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="BORROWED">Borrowed</option>
            <option value="RETURNED">Returned</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {error && <div className="form-alert form-alert-error">{error}</div>}
      {feedback && <div className="form-alert form-alert-success">{feedback}</div>}

      {loading ? (
        <p className="muted-text">Loading borrow requests...</p>
      ) : requests.length === 0 ? (
        <div className="state-message empty-state">
          <h3>No borrow requests found</h3>
          <p>No requests match the selected status filter.</p>
        </div>
      ) : (
        <div className="admin-list">
          {requests.map((req) => (
            <div key={req.id} className="admin-card">
              <div className="admin-card-main">
                <div className="booking-title-row">
                  <h3>{req.book?.title || `Book #${req.bookId}`}</h3>
                  <span className={`status-badge status-${req.status.toLowerCase()}`}>
                    {req.status}
                  </span>
                  {req.fineAmount > 0 && (
                    <span className="fine-badge">
                      Fine: ${Number(req.fineAmount).toFixed(2)}
                    </span>
                  )}
                </div>
                <p className="admin-meta">
                  Patron: <strong>{req.user?.name}</strong> ({req.user?.email})
                </p>
                <p className="admin-meta">
                  Requested: {new Date(req.requestedAt).toLocaleDateString()} &bull; Due:{' '}
                  {new Date(req.dueDate).toLocaleDateString()}
                  {req.returnDate &&
                    ` • Returned: ${new Date(req.returnDate).toLocaleDateString()}`}
                </p>
              </div>

              <div className="admin-card-actions">
                {req.status === 'PENDING' && (
                  <>
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => handleStatusUpdate(req.id, 'APPROVED')}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      onClick={() => handleStatusUpdate(req.id, 'BORROWED')}
                    >
                      Mark Borrowed
                    </button>
                    <button
                      type="button"
                      className="danger-outline-btn"
                      onClick={() => handleStatusUpdate(req.id, 'REJECTED')}
                    >
                      Reject
                    </button>
                  </>
                )}

                {(req.status === 'APPROVED' || req.status === 'BORROWED') && (
                  <div className="return-action-group">
                    <input
                      type="date"
                      className="form-input return-date-input"
                      aria-label={`Return date for request ${req.id}`}
                      value={
                        returnDateMap[req.id] ||
                        new Date().toISOString().slice(0, 10)
                      }
                      onChange={(e) =>
                        setReturnDateMap((prev) => ({
                          ...prev,
                          [req.id]: e.target.value,
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => handleStatusUpdate(req.id, 'RETURNED')}
                    >
                      Mark Returned
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
