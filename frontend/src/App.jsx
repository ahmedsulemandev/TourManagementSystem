
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthProvider';
import AuthLayout from './components/AuthLayout';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import TourDetailsPage from './pages/TourDetailsPage';
import BookingPage from './pages/BookingPage';
import MyBookingsPage from './pages/MyBookingsPage';
import ProfilePage from './pages/ProfilePage';
import MyReviewsPage from './pages/MyReviewsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import StaffDashboardPage from './pages/StaffDashboardPage';
import AdminToursPage from './pages/AdminToursPage';
import AdminDestinationsPage from './pages/AdminDestinationsPage';
import AdminBookingsPage from './pages/AdminBookingsPage';
import AdminCustomersPage from './pages/AdminCustomersPage';
import AdminReviewsPage from './pages/AdminReviewsPage';
import AdminPaymentsPage from './pages/AdminPaymentsPage';
import CustomerPaymentHistoryPage from './pages/CustomerPaymentHistoryPage';
import StaffBookingsPage from './pages/StaffBookingsPage';
import StaffReviewsPage from './pages/StaffReviewsPage';
import { AdminLayout, StaffLayout } from './components/WorkspaceLayout';
import ProtectedRoute from './routes/ProtectedRoute';

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<AuthLayout variant="login"><LoginPage /></AuthLayout>} />
      <Route path="/register" element={<AuthLayout variant="register"><RegisterPage /></AuthLayout>} />
      <Route path="/tours/:tourId" element={<TourDetailsPage />} />
      <Route path="/booking/tours/:tourId" element={<ProtectedRoute requiredRole="Customer"><BookingPage /></ProtectedRoute>} />
      <Route path="/my-bookings" element={<ProtectedRoute requiredRole="Customer"><MyBookingsPage /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute requiredRole="Customer"><ProfilePage /></ProtectedRoute>} />
      <Route path="/my-reviews" element={<ProtectedRoute requiredRole="Customer"><MyReviewsPage /></ProtectedRoute>} />
      <Route path="/payment-history" element={<ProtectedRoute requiredRole="Customer"><CustomerPaymentHistoryPage /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute requiredRole="Admin"><AdminLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="tours" element={<AdminToursPage />} />
        <Route path="destinations" element={<AdminDestinationsPage />} />
        <Route path="bookings" element={<AdminBookingsPage />} />
        <Route path="customers" element={<AdminCustomersPage />} />
        <Route path="reviews" element={<AdminReviewsPage />} />
        <Route path="payments" element={<AdminPaymentsPage />} />
      </Route>
      <Route path="/staff" element={<ProtectedRoute requiredRole="Staff"><StaffLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<StaffDashboardPage />} />
        <Route path="bookings" element={<StaffBookingsPage />} />
        <Route path="reviews" element={<StaffReviewsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider><AppRoutes /></AuthProvider>
    </BrowserRouter>
  );
}

export { ProtectedRoute };
