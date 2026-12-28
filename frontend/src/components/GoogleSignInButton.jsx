import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { GOOGLE_CLIENT_ID } from '../lib/api';

// Global singleton state so Google Identity Services is initialized only once
// even with React StrictMode or multiple mounted buttons (Hero + Modal).
let gsiInitializedClientId = null;
let activeCredentialHandler = null;
let activeErrorHandler = null;

function ensureGsiInitialized(clientId) {
  const google = window.google;
  if (!google?.accounts?.id) return false;

  if (gsiInitializedClientId !== clientId) {
    google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => {
        if (response?.credential) {
          activeCredentialHandler?.(response.credential);
        } else {
          activeErrorHandler?.('Google did not return an ID token.');
        }
      },
      auto_select: false,
      cancel_on_tap_outside: true,
    });
    gsiInitializedClientId = clientId;
  }

  return true;
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

/**
 * Renders Google's official Identity Services Sign-In button when
 * VITE_GOOGLE_CLIENT_ID is configured, sending the returned `credential`
 * (idToken) to `onToken(idToken)`. Shows a clear, actionable setup notice
 * if the Client ID has not been set yet.
 */
export default function GoogleSignInButton({
  onToken,
  onError,
  loading = false,
  variant = 'hero',
  label = 'Sign in with Google',
}) {
  const gsiContainerRef = useRef(null);
  const [gsiReady, setGsiReady] = useState(false);
  const [configWarning, setConfigWarning] = useState(false);

  const isConfigured =
    Boolean(GOOGLE_CLIENT_ID) &&
    !GOOGLE_CLIENT_ID.includes('your-google-client-id');

  // Always point the singleton callback at the latest mounted handlers
  useEffect(() => {
    activeCredentialHandler = onToken;
    activeErrorHandler = onError;
  }, [onToken, onError]);

  useEffect(() => {
    if (!isConfigured) return;

    let cancelled = false;
    let attempts = 0;

    const tryRender = () => {
      if (cancelled) return;
      if (gsiContainerRef.current && ensureGsiInitialized(GOOGLE_CLIENT_ID)) {
        gsiContainerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(gsiContainerRef.current, {
          theme: 'filled_black',
          size: 'large',
          type: 'standard',
          shape: 'pill',
          text: 'signin_with',
          width: variant === 'modal' ? 320 : 240,
          logo_alignment: 'left',
        });
        setGsiReady(true);
        return;
      }

      attempts += 1;
      if (attempts < 40) {
        setTimeout(tryRender, 150);
      } else {
        onError?.('Google Sign-In script failed to load. Check your network connection.');
      }
    };

    tryRender();
    return () => {
      cancelled = true;
    };
  }, [isConfigured, variant, onError]);

  const handleFallbackClick = () => {
    if (!isConfigured) {
      setConfigWarning(true);
      onError?.(
        'Set VITE_GOOGLE_CLIENT_ID in frontend/.env and GOOGLE_CLIENT_ID in backend/.env to enable live Google Sign-In.'
      );
      return;
    }

    if (window.google?.accounts?.id) {
      ensureGsiInitialized(GOOGLE_CLIENT_ID);
      window.google.accounts.id.prompt();
    } else {
      onError?.('Google Identity Services is still loading. Please try again in a moment.');
    }
  };

  if (isConfigured) {
    return (
      <div className="gsi-wrapper">
        <div
          ref={gsiContainerRef}
          className={`gsi-mount ${gsiReady ? 'is-ready' : 'is-hidden'}`}
          aria-busy={loading}
        />
        {!gsiReady && (
          <button
            type="button"
            className={`btn-google ${variant === 'modal' ? 'btn-google-full' : ''}`}
            onClick={handleFallbackClick}
            disabled={loading}
          >
            {loading ? <Loader2 size={18} className="spin" /> : <GoogleMark />}
            <span>{loading ? 'Signing in...' : label}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="gsi-fallback-group">
      <button
        type="button"
        className={`btn-google ${variant === 'modal' ? 'btn-google-full' : ''}`}
        onClick={handleFallbackClick}
        disabled={loading}
      >
        {loading ? <Loader2 size={18} className="spin" /> : <GoogleMark />}
        <span>{loading ? 'Signing in...' : label}</span>
      </button>
      {configWarning && variant === 'modal' && (
        <p className="inline-hint">
          <AlertCircle size={14} />
          <span>
            Add <code>VITE_GOOGLE_CLIENT_ID</code> to <code>frontend/.env</code> (matching{' '}
            <code>GOOGLE_CLIENT_ID</code> in <code>backend/.env</code>) to activate Google OAuth.
          </span>
        </p>
      )}
    </div>
  );
}
