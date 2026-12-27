import { Link, Route, Routes } from 'react-router-dom';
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
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:py-10">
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
      <footer className="site-footer mt-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Link to="/" className="font-semibold text-slate-800">RentWheels</Link>
          <p className="m-0">Straightforward rentals, with the details up front.</p>
          <span>© {new Date().getFullYear()} Vehicle Rental</span>
        </div>
      </footer>
    </div>
  );
}
