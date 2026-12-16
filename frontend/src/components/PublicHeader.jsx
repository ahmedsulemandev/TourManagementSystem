import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, Mountain, X } from 'lucide-react';
import { useAuth } from '../context/useAuth';

const navItems = [
  { label: 'Home', href: '/#home' },
  { label: 'Destinations', href: '/#destinations' },
  { label: 'Tours', href: '/#tours' },
];

export default function PublicHeader() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="public-header">
      <Link className="public-brand" to="/" aria-label="MountainMate home" onClick={closeMenu}>
        <span className="public-brand__mark"><Mountain size={20} strokeWidth={1.6} /></span>
        <span>Mountain<span>Mate</span></span>
      </Link>

      <button
        className="mobile-menu-toggle"
        type="button"
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={menuOpen}
        aria-controls="public-navigation"
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      <nav id="public-navigation" className={`public-navigation ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
        <div className="public-navigation__links">
          {navItems.map((item) => (
            <a href={item.href} key={item.href} onClick={closeMenu}>{item.label}</a>
          ))}
        </div>
        <div className="public-navigation__account">
          {user ? (
            <>
              <span className="public-account-name">{user.name || user.email}</span>
              {user.role === 'Customer' && <Link className="public-my-bookings" to="/profile" onClick={closeMenu}>Profile</Link>}
              {user.role === 'Customer' && <Link className="public-my-bookings" to="/my-bookings" onClick={closeMenu}>My bookings</Link>}
              {user.role === 'Customer' && <Link className="public-my-bookings" to="/my-reviews" onClick={closeMenu}>My reviews</Link>}
              {user.role === 'Customer' && <Link className="public-my-bookings" to="/payment-history" onClick={closeMenu}>Payment history</Link>}
              {user.role === 'Admin' && <Link className="public-my-bookings" to="/admin/dashboard" onClick={closeMenu}>Admin workspace</Link>}
              {user.role === 'Staff' && <Link className="public-my-bookings" to="/staff/dashboard" onClick={closeMenu}>Staff workspace</Link>}
              <button className="public-signout" type="button" onClick={() => { logout(); closeMenu(); }}>Sign out</button>
            </>
          ) : (
            <>
              <Link className="public-login" to="/login" onClick={closeMenu}>Log in</Link>
              <Link className="public-signup" to="/register" onClick={closeMenu}>Sign up</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
