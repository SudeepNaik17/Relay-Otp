import { useState } from 'react';
import { Loader2, Menu, Radio, X } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'docs', label: 'Docs' },
  { id: 'support', label: 'Support' },
  { id: 'about', label: 'About' },
];

export default function Navbar({ activeSection, onNavigate, user, authChecking = false, onOpenAuth }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button
          type="button"
          className="brand"
          onClick={() => handleNav('home')}
          aria-label="RelayOTP Home"
        >
          <span className="brand-icon" aria-hidden="true">
            <Radio size={17} />
          </span>
          <span className="brand-text">
            Relay<span className="brand-accent">OTP</span>
          </span>
        </button>

        <nav className="nav-links" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${activeSection === item.id ? 'is-active' : ''}`}
              onClick={() => handleNav(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          {authChecking && !user ? (
            <button type="button" className="btn-secondary btn-sm" disabled>
              <Loader2 size={14} className="spin" />
              <span>Checking...</span>
            </button>
          ) : user ? (
            <button type="button" className="user-pill" onClick={onOpenAuth}>
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="user-pill-avatar"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="user-pill-fallback">
                  {(user.name || user.email || 'U').slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="user-pill-name">{user.name?.split(' ')[0] || 'Account'}</span>
            </button>
          ) : (
            <button type="button" className="btn-primary btn-sm" onClick={onOpenAuth}>
              Sign in
            </button>
          )}

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-link ${activeSection === item.id ? 'is-active' : ''}`}
              onClick={() => handleNav(item.id)}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className="btn-primary mobile-nav-cta"
            onClick={() => {
              setMobileOpen(false);
              onOpenAuth();
            }}
          >
            {user ? `Account (${user.name?.split(' ')[0] || 'Signed in'})` : 'Sign in with Google'}
          </button>
        </div>
      )}
    </header>
  );
}
