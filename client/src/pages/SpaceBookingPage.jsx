import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const DEFAULT_SPACES = [
  { id: 1, name: 'Quiet Study Room A', capacity: 4, location: '2nd Floor, North Wing' },
  { id: 2, name: 'Collaborative Pod B', capacity: 8, location: '1st Floor, East Wing' },
  { id: 3, name: 'Media & Research Lab', capacity: 6, location: '3rd Floor, Tech Zone' },
  { id: 4, name: 'Conference Room C', capacity: 12, location: '2nd Floor, Central Hall' },
];

export default function SpaceBookingPage() {
  const { token: contextToken } = useAuth();
  const token = contextToken || localStorage.getItem('token');

  const [spaces, setSpaces] = useState(DEFAULT_SPACES);
  const [spaceId, setSpaceId] = useState(String(DEFAULT_SPACES[0].id));
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [purpose, setPurpose] = useState('');

  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchBookings = useCallback(async () => {
    if (!token) return;
    setLoadingBookings(true);
    try {
      const res = await fetch(`${API_BASE}/bookings/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setBookings(Array.isArray(data) ? data : []);
      }
    } catch {
      // Ignore transient load error
    } finally {
      setLoadingBookings(false);
    }
  }, [token]);

  useEffect(() => {
    let ignore = false;
    fetch(`${API_BASE}/spaces`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && Array.isArray(data) && data.length > 0) {
          setSpaces(data);
          setSpaceId(String(data[0].id));
        }
      })
      .catch(() => {});

    fetchBookings();

    return () => {
      ignore = true;
    };
  }, [fetchBookings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (startTime >= endTime) {
      setError('End time must be later than start time.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          spaceId: Number(spaceId),
          date,
          startTime,
          endTime,
          purpose,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message;
        throw new Error(msg || 'Failed to reserve space');
      }

      setSuccess(`Reserved ${data.space?.name || 'space'} on ${data.date} (${data.startTime} - ${data.endTime}).`);
      setPurpose('');
      await fetchBookings();
    } catch (err) {
      setError(err.message || 'Unable to submit booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      const res = await fetch(`${API_BASE}/bookings/${bookingId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const updated = await res.json();
        setBookings((prev) =>
          prev.map((b) => (b.id === bookingId ? updated : b)),
        );
      }
    } catch {
      // Ignore
    }
  };

  return (
    <div className="booking-page">
      <div className="page-header">
        <h1 className="page-title">Book a Library Space</h1>
        <p className="page-subtitle">
          Reserve a quiet study room, collaborative pod, or research lab.
        </p>
      </div>

      <div className="booking-layout">
        <section className="booking-form-card">
          <h2>New Reservation</h2>

          {error && (
            <div className="form-alert form-alert-error" role="alert">
              {error}
            </div>
          )}
          {success && (
            <div className="form-alert form-alert-success" role="status">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="booking-form">
            <div className="form-group">
              <label htmlFor="space-select" className="form-label">
                Select Space
              </label>
              <select
                id="space-select"
                name="spaceId"
                className="form-input"
                value={spaceId}
                onChange={(e) => setSpaceId(e.target.value)}
                required
              >
                {spaces.map((space) => (
                  <option key={space.id} value={space.id}>
                    {space.name} (Capacity: {space.capacity}{space.location ? ` - ${space.location}` : ''})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="booking-date" className="form-label">
                Date
              </label>
              <input
                id="booking-date"
                name="date"
                type="date"
                className="form-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="booking-start-time" className="form-label">
                  Start Time
                </label>
                <input
                  id="booking-start-time"
                  name="startTime"
                  type="time"
                  className="form-input"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="booking-end-time" className="form-label">
                  End Time
                </label>
                <input
                  id="booking-end-time"
                  name="endTime"
                  type="time"
                  className="form-input"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="booking-purpose" className="form-label">
                Purpose (optional)
              </label>
              <input
                id="booking-purpose"
                name="purpose"
                type="text"
                className="form-input"
                placeholder="e.g., Group project meeting"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              />
            </div>

            <button type="submit" className="primary-btn full-width-btn" disabled={submitting}>
              {submitting ? 'Submitting Booking...' : 'Reserve Space'}
            </button>
          </form>
        </section>

        <section className="booking-list-card">
          <h2>Your Upcoming Bookings</h2>
          {loadingBookings ? (
            <p className="muted-text">Loading your bookings...</p>
          ) : bookings.length === 0 ? (
            <div className="empty-substate">
              <p>You have no upcoming space reservations.</p>
            </div>
          ) : (
            <div className="booking-items">
              {bookings.map((b) => (
                <div key={b.id} className="booking-item">
                  <div className="booking-item-info">
                    <div className="booking-title-row">
                      <h3>{b.space?.name || `Space #${b.spaceId}`}</h3>
                      <span className={`status-badge status-${(b.status || 'CONFIRMED').toLowerCase()}`}>
                        {b.status || 'CONFIRMED'}
                      </span>
                    </div>
                    <p className="booking-time">
                      {b.date} &bull; {b.startTime} &ndash; {b.endTime}
                    </p>
                    {b.purpose && <p className="booking-purpose">{b.purpose}</p>}
                  </div>
                  {b.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      className="danger-outline-btn"
                      onClick={() => handleCancelBooking(b.id)}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
