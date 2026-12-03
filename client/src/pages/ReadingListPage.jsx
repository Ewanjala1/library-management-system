import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useReadingList } from '../context/ReadingListContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function ReadingListPage() {
  const { isAuthenticated, token: contextToken } = useAuth();
  const token = contextToken || localStorage.getItem('token');
  const { items, removeBook, clearList } = useReadingList();
  const navigate = useNavigate();

  const [borrows, setBorrows] = useState([]);
  const [loadingBorrows, setLoadingBorrows] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchBorrows = useCallback(async () => {
    if (!token) return;
    setLoadingBorrows(true);
    try {
      const res = await fetch(`${API_BASE}/borrow`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setBorrows(Array.isArray(data) ? data : []);
      }
    } catch {
      // Ignore
    } finally {
      setLoadingBorrows(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchBorrows();
    }
  }, [token, fetchBorrows]);

  const handleBorrowAll = async () => {
    if (!token) {
      navigate('/borrow');
      return;
    }

    if (items.length === 0) return;

    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_BASE}/borrow`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bookIds: items.map((b) => b.id) }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message;
        throw new Error(msg || 'Failed to borrow books');
      }

      clearList();
      setSuccess(`Successfully borrowed ${Array.isArray(data) ? data.length : items.length} book(s)!`);
      await fetchBorrows();
    } catch (err) {
      setError(err.message || 'Unable to complete borrow request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturnBook = async (recordId) => {
    try {
      const res = await fetch(`${API_BASE}/borrow/${recordId}/return`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await fetchBorrows();
      }
    } catch {
      // Ignore
    }
  };

  return (
    <div className="reading-list-page">
      <div className="page-header reading-list-header">
        <div>
          <h1 className="page-title">Your Reading List ({items.length})</h1>
          <p className="page-subtitle">
            Save books to borrow together. Guest lists automatically merge when you sign in.
          </p>
        </div>

        {items.length > 0 && (
          <div className="header-actions">
            <button type="button" className="secondary-outline-btn" onClick={clearList}>
              Clear List
            </button>
            {isAuthenticated ? (
              <button
                type="button"
                className="primary-btn"
                onClick={handleBorrowAll}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : `Submit Borrow Request (${items.length})`}
              </button>
            ) : (
              <Link to="/borrow" className="primary-btn">
                Sign In to Borrow
              </Link>
            )}
          </div>
        )}
      </div>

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

      {items.length === 0 ? (
        <div className="state-message empty-state">
          <span className="state-icon">📚</span>
          <h3>Your reading list is empty</h3>
          <p>Browse the catalog and add books you&apos;d like to read or borrow.</p>
          <Link to="/" className="primary-btn">
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div className="reading-list-items">
          {items.map((book) => (
            <div key={book.id} className="reading-list-item">
              <div className="reading-list-item-info">
                <Link to={`/books/${book.id}`} className="reading-list-item-title">
                  {book.title}
                </Link>
                <p className="reading-list-item-author">by {book.author}</p>
                {book.genre?.name && (
                  <span className="genre-pill">{book.genre.name}</span>
                )}
              </div>
              <button
                type="button"
                className="danger-outline-btn"
                onClick={() => removeBook(book.id)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {isAuthenticated && (
        <section className="borrows-history-section">
          <h2>Borrowed Books</h2>
          {loadingBorrows ? (
            <p className="muted-text">Loading borrow records...</p>
          ) : borrows.length === 0 ? (
            <p className="muted-text">You haven&apos;t borrowed any books yet.</p>
          ) : (
            <div className="reading-list-items">
              {borrows.map((record) => (
                <div key={record.id} className="reading-list-item">
                  <div className="reading-list-item-info">
                    <Link to={`/books/${record.bookId}`} className="reading-list-item-title">
                      {record.book?.title || `Book #${record.bookId}`}
                    </Link>
                    <p className="reading-list-item-author">
                      Status: <strong>{record.status}</strong> &bull; Due:{' '}
                      {new Date(record.dueAt).toLocaleDateString()}
                    </p>
                  </div>
                  {record.status === 'BORROWED' && (
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      onClick={() => handleReturnBook(record.id)}
                    >
                      Return Book
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
