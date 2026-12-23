import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HomePage from './pages/HomePage';
import VehicleDetailsPage from './pages/VehicleDetailsPage';
import BookingFormPage from './pages/BookingFormPage';
import MyBookingsPage from './pages/MyBookingsPage';
import PaymentHistoryPage from './pages/PaymentHistoryPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';
import DashboardPage from './pages/admin/DashboardPage';
import ManageVehiclesPage from './pages/admin/ManageVehiclesPage';
import ManageBookingsPage from './pages/admin/ManageBookingsPage';
import ManageCategoriesPage from './pages/admin/ManageCategoriesPage';
import ManageCustomersPage from './pages/admin/ManageCustomersPage';
import ManagePaymentsPage from './pages/admin/ManagePaymentsPage';

export default function App() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/vehicles/:id" element={<VehicleDetailsPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          <Route element={<ProtectedRoute roles={['customer']} />}>
            <Route path="/book/:vehicleId" element={<BookingFormPage />} />
            <Route path="/my-bookings" element={<MyBookingsPage />} />
            <Route path="/payments" element={<PaymentHistoryPage />} />
          </Route>

          <Route path="/admin" element={<ProtectedRoute roles={['admin']} />}>
            <Route index element={<DashboardPage />} />
            <Route path="vehicles" element={<ManageVehiclesPage />} />
            <Route path="bookings" element={<ManageBookingsPage />} />
            <Route path="payments" element={<ManagePaymentsPage />} />
            <Route path="categories" element={<ManageCategoriesPage />} />
            <Route path="customers" element={<ManageCustomersPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  );
}
