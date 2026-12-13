import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-stone-100 text-stone-900'
        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link to={isAdmin ? '/admin' : '/events'} className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-stone-900 text-sm font-bold text-white">
              EH
            </span>
            <span className="text-lg font-bold tracking-tight text-stone-900">EventHub</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            <NavLink to="/events" className={navLinkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin Dashboard
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-medium text-stone-800">{user?.name}</p>
            <p className="text-xs text-stone-500 capitalize">{user?.role}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 focus:outline-none focus:ring-2 focus:ring-stone-400"
          >
            Sign Out
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
          className="md:hidden rounded-md p-2 text-stone-600 hover:bg-stone-100"
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-stone-200 bg-white px-4 py-3 md:hidden space-y-2">
          <div className="flex flex-col space-y-1">
            <NavLink to="/events" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                Admin Dashboard
              </NavLink>
            )}
          </div>
          <div className="border-t border-stone-200 pt-3 flex items-center justify-between">
            <span className="text-sm text-stone-700">
              {user?.name} ({user?.role})
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
