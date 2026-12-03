import { createContext, useContext, useReducer, useEffect, useCallback, useRef } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const STORAGE_KEY = 'readingList';

const ReadingListContext = createContext(null);

export function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK': {
      const book = action.payload;
      if (!book || state.some((item) => item.id === book.id)) {
        return state;
      }
      return [...state, book];
    }
    case 'REMOVE_BOOK': {
      const idToRemove = typeof action.payload === 'object' ? action.payload.id : action.payload;
      return state.filter((item) => item.id !== idToRemove);
    }
    case 'CLEAR_LIST':
      return [];
    case 'SET_LIST':
      return Array.isArray(action.payload) ? action.payload : [];
    default:
      return state;
  }
}

function loadInitialReadingList() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ReadingListProvider({ children }) {
  const [items, dispatch] = useReducer(readingListReducer, [], loadInitialReadingList);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  // Sync with server if logged in on initial mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    let ignore = false;
    fetch(`${API_BASE}/reading-list`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((serverBooks) => {
        if (!ignore && Array.isArray(serverBooks)) {
          dispatch({ type: 'SET_LIST', payload: serverBooks });
        }
      })
      .catch(() => {
        // Keep localStorage items if server is unreachable
      });

    return () => {
      ignore = true;
    };
  }, []);

  const addBook = useCallback((book) => {
    dispatch({ type: 'ADD_BOOK', payload: book });
    const token = localStorage.getItem('token');
    if (token && book?.id) {
      fetch(`${API_BASE}/reading-list`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bookId: book.id }),
      }).catch(() => {});
    }
  }, []);

  const removeBook = useCallback((bookId) => {
    dispatch({ type: 'REMOVE_BOOK', payload: bookId });
    const token = localStorage.getItem('token');
    if (token && bookId) {
      fetch(`${API_BASE}/reading-list/${bookId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
  }, []);

  const clearList = useCallback(() => {
    dispatch({ type: 'CLEAR_LIST' });
    const token = localStorage.getItem('token');
    if (token) {
      fetch(`${API_BASE}/reading-list`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
  }, []);

  const mergeGuestList = useCallback(async (token) => {
    if (!token) return;
    const storedItems = loadInitialReadingList();
    const combined = [...itemsRef.current, ...storedItems];
    const bookIds = Array.from(new Set(combined.map((book) => book?.id).filter(Boolean)));

    try {
      const res = await fetch(`${API_BASE}/reading-list/merge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bookIds }),
      });

      if (res.ok) {
        const merged = await res.json();
        if (Array.isArray(merged)) {
          dispatch({ type: 'SET_LIST', payload: merged });
        }
      }
    } catch {
      // Retain local items if merge request fails
    }
  }, []);

  const isInList = useCallback(
    (bookId) => items.some((item) => item.id === bookId),
    [items],
  );

  return (
    <ReadingListContext.Provider
      value={{
        items,
        count: items.length,
        dispatch,
        addBook,
        removeBook,
        clearList,
        mergeGuestList,
        isInList,
      }}
    >
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  const ctx = useContext(ReadingListContext);
  if (!ctx) {
    throw new Error('useReadingList must be used within a ReadingListProvider');
  }
  return ctx;
}
