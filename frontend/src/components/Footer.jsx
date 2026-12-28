import { Radio } from 'lucide-react';

export default function Footer({ onNavigate, onOpenAuth }) {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <div className="brand">
            <span className="brand-icon" aria-hidden="true">
              <Radio size={15} />
            </span>
            <span className="brand-text">
              Relay<span className="brand-accent">OTP</span>
            </span>
          </div>
          <p className="footer-copy">
            Self-relayed OTP infrastructure powered by Express 5, MongoDB, Redis, SMTP, and Google
            OAuth.
          </p>
        </div>

        <div className="footer-links">
          <button type="button" onClick={() => onNavigate('home')}>Home</button>
          <button type="button" onClick={() => onNavigate('docs')}>Docs</button>
          <button type="button" onClick={() => onNavigate('support')}>Support</button>
          <button type="button" onClick={() => onNavigate('about')}>About</button>
          <button type="button" onClick={onOpenAuth}>Sign in</button>
        </div>

        <div className="footer-meta">
          <span>API Proxy: <code>/api → localhost:3000</code></span>
        </div>
      </div>
    </footer>
  );
}
