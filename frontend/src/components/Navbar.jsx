import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const links = [{ to: '/#fleet', label: 'Vehicles', end: true }];
  if (user && !isAdmin) {
    links.push({ to: '/my-bookings', label: 'My Bookings' }, { to: '/payments', label: 'Payments' });
  }
  if (isAdmin) {
    links.push(
      { to: '/admin', label: 'Dashboard', end: true },
      { to: '/admin/vehicles', label: 'Vehicles Admin' },
      { to: '/admin/bookings', label: 'Bookings' },
      { to: '/admin/payments', label: 'Payments' },
      { to: '/admin/categories', label: 'Categories' },
      { to: '/admin/customers', label: 'Customers' }
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-blue-700">
          <img src="/car.svg" alt="" className="h-7 w-7" /> RentWheels
        </Link>

        <button
          type="button"
          className="btn-secondary btn-sm md:hidden"
          aria-expanded={open}
          aria-controls="primary-navigation"
          onClick={() => setOpen((v) => !v)}
        >
          Menu
        </button>

        <nav id="primary-navigation" aria-label="Primary navigation" className={`${open ? 'flex' : 'hidden'} absolute left-0 right-0 top-full max-h-[calc(100vh-4rem)] flex-col gap-1 overflow-y-auto border-b border-slate-200 bg-white p-3 shadow-lg md:static md:flex md:max-h-none md:flex-row md:items-center md:overflow-visible md:border-0 md:bg-transparent md:p-0 md:shadow-none`}>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={linkClass} onClick={() => setOpen(false)}>
              {link.label}
            </NavLink>
          ))}
          {user ? (
            <div className="flex items-center gap-2 md:ml-3">
              <NavLink to="/profile" className={linkClass} onClick={() => setOpen(false)}>
                {user.name.split(' ')[0]}
              </NavLink>
              <button type="button" className="btn-secondary btn-sm" onClick={handleLogout}>Logout</button>
            </div>
          ) : (
            <div className="flex items-center gap-2 md:ml-3">
              <NavLink to="/login" className={linkClass} onClick={() => setOpen(false)}>Login</NavLink>
              <Link to="/register" className="btn-primary btn-sm" onClick={() => setOpen(false)}>Register</Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
