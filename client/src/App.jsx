import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ReadingListProvider } from './context/ReadingListContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import HomePage from './pages/HomePage';
import BookDetail from './pages/BookDetail';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import SpaceBookingPage from './pages/SpaceBookingPage';
import ReadingListPage from './pages/ReadingListPage';
import AdminBorrowRequestsPage from './pages/AdminBorrowRequestsPage';
import AdminBookingsPage from './pages/AdminBookingsPage';

export default function App() {
  return (
    <AuthProvider>
      <ReadingListProvider>
        <div className="app-container">
          <Navbar />

          <main className="main-content">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/books/:id" element={<BookDetail />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/reading-list" element={<ReadingListPage />} />
              <Route
                path="/borrow"
                element={
                  <ProtectedRoute>
                    <ReadingListPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/spaces"
                element={
                  <ProtectedRoute>
                    <SpaceBookingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/borrow-requests"
                element={
                  <AdminRoute>
                    <AdminBorrowRequestsPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/bookings"
                element={
                  <AdminRoute>
                    <AdminBookingsPage />
                  </AdminRoute>
                }
              />
            </Routes>
          </main>

          <footer className="footer">
            <p>&copy; {new Date().getFullYear()} Library Management System. All rights reserved.</p>
          </footer>
        </div>
      </ReadingListProvider>
    </AuthProvider>
  );
}
