import { useEffect } from 'react';
import {
  CheckCircle2,
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
  X,
  AlertTriangle,
} from 'lucide-react';
import GoogleSignInButton from './GoogleSignInButton';
import { API_ENDPOINTS, GOOGLE_CLIENT_ID } from '../lib/api';

export default function AuthModal({
  open,
  onClose,
  user,
  authChecking = false,
  authLoading,
  authError,
  onGoogleToken,
  onAuthError,
  onLogout,
  onOpenDocs,
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isClientIdSet =
    Boolean(GOOGLE_CLIENT_ID) &&
    !GOOGLE_CLIENT_ID.includes('your-google-client-id');

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close sign in dialog"
        >
          <X size={18} />
        </button>

        {authChecking && !user ? (
          <div className="auth-signin">
            <div className="brand-icon brand-icon-lg" aria-hidden="true">
              <Loader2 size={22} className="spin" />
            </div>
            <h2 id="auth-modal-title" className="modal-title">Checking session...</h2>
            <p className="modal-subtitle">
              Verifying your existing login cookie with <code>GET /api/user/me</code>.
            </p>
          </div>
        ) : user ? (
          <div className="auth-profile">
            <div className="badge-pill badge-emerald">
              <CheckCircle2 size={14} />
              <span>Authenticated session</span>
            </div>

            <div className="profile-header">
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="profile-avatar" referrerPolicy="no-referrer" />
              ) : (
                <div className="profile-avatar-fallback">
                  {(user.name || user.email || 'U').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <h2 id="auth-modal-title" className="modal-title">{user.name}</h2>
                <p className="profile-email">{user.email}</p>
              </div>
            </div>

            <div className="session-meta">
              <div className="session-row">
                <span>Email verified</span>
                <span className="text-emerald">{user.isVerified ? 'Yes' : 'No'}</span>
              </div>
              <div className="session-row">
                <span>Session storage</span>
                <span className="mono">httpOnly cookie (token)</span>
              </div>
              <div className="session-row">
                <span>Source endpoint</span>
                <span className="mono">GET /api/user/me</span>
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  onClose();
                  onOpenDocs();
                }}
              >
                Read API Docs
              </button>
              <button type="button" className="btn-danger" onClick={onLogout} disabled={authLoading}>
                <LogOut size={15} />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="auth-signin">
            <div className="brand-icon brand-icon-lg" aria-hidden="true">
              <ShieldCheck size={22} />
            </div>
            <h2 id="auth-modal-title" className="modal-title">Sign in to RelayOTP</h2>
            <p className="modal-subtitle">
              Authenticate securely with Google OAuth. Your backend verifies the ID token and issues
              an <code>httpOnly</code> JWT cookie for 7 days.
            </p>

            {authError && (
              <div className="alert alert-error" role="alert">
                <AlertTriangle size={16} />
                <span>{authError}</span>
              </div>
            )}

            <div className="modal-google-slot">
              <GoogleSignInButton
                variant="modal"
                loading={authLoading}
                onToken={onGoogleToken}
                onError={onAuthError}
                label="Continue with Google"
              />
            </div>

            <div className="auth-spec-box">
              <div className="auth-spec-title">
                <Lock size={14} />
                <span>Backend auth handshake</span>
              </div>
              <ul className="auth-spec-list">
                <li>
                  <span>Endpoint</span>
                  <code>POST {API_ENDPOINTS.googleAuth}</code>
                </li>
                <li>
                  <span>Payload</span>
                  <code>{`{ idToken: string }`}</code>
                </li>
                <li>
                  <span>Google Client ID</span>
                  <span className={isClientIdSet ? 'text-emerald' : 'text-amber'}>
                    {isClientIdSet ? 'Configured' : 'Not set'}
                  </span>
                </li>
              </ul>
            </div>

            <p className="modal-footnote">
              By signing in, RelayOTP creates or updates your account in MongoDB using your verified
              Google email, name, and avatar.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
