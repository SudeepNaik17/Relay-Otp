import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { GOOGLE_CLIENT_ID } from '../api/client';

// Module singleton so Google Identity Services is initialized only once across routes/StrictMode
let gsiInitializedClientId = null;
let latestOnToken = null;
let latestOnError = null;

function ensureGsiInitialized(clientId) {
  const google = window.google;
  if (!google?.accounts?.id) return false;

  if (gsiInitializedClientId !== clientId) {
    google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => {
        if (response?.credential) {
          latestOnToken?.(response.credential);
        } else {
          latestOnError?.('Google did not return an ID token.');
        }
      },
      auto_select: false,
      cancel_on_tap_outside: true,
    });
    gsiInitializedClientId = clientId;
  }

  return true;
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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

export default function GoogleAuthButton({
  onToken,
  onError,
  loading = false,
  text = 'continue_with',
}) {
  const containerRef = useRef(null);
  const [ready, setReady] = useState(false);

  const isConfigured =
    Boolean(GOOGLE_CLIENT_ID) &&
    !GOOGLE_CLIENT_ID.includes('your_google_client_id') &&
    !GOOGLE_CLIENT_ID.includes('your-google-client-id');

  useEffect(() => {
    latestOnToken = onToken;
    latestOnError = onError;
  }, [onToken, onError]);

  useEffect(() => {
    if (!isConfigured) return;

    let cancelled = false;
    let attempts = 0;

    const tryMount = () => {
      if (cancelled) return;
      if (containerRef.current && ensureGsiInitialized(GOOGLE_CLIENT_ID)) {
        const width = Math.min(Math.max(containerRef.current.offsetWidth || 340, 240), 400);
        containerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: 'filled_black',
          size: 'large',
          type: 'standard',
          shape: 'rectangular',
          text,
          width,
          logo_alignment: 'left',
        });
        setReady(true);
        return;
      }

      attempts += 1;
      if (attempts < 40) {
        setTimeout(tryMount, 150);
      } else {
        onError?.('Google Identity Services failed to load. Check your network connection.');
      }
    };

    tryMount();
    return () => {
      cancelled = true;
    };
  }, [isConfigured, text, onError]);

  const handleFallback = () => {
    if (!isConfigured) {
      onError?.(
        'Set VITE_GOOGLE_CLIENT_ID in frontend/.env (matching GOOGLE_CLIENT_ID in backend/.env) to enable Google Sign-In.'
      );
      return;
    }
    if (window.google?.accounts?.id) {
      ensureGsiInitialized(GOOGLE_CLIENT_ID);
      window.google.accounts.id.prompt();
    } else {
      onError?.('Google Sign-In is still loading. Try again in a second.');
    }
  };

  if (isConfigured) {
    return (
      <div className="relative w-full">
        <div
          ref={containerRef}
          className={`flex min-h-[44px] w-full justify-center overflow-hidden rounded-lg ${
            ready ? '' : 'hidden'
          } ${loading ? 'pointer-events-none opacity-60' : ''}`}
        />
        {!ready && (
          <button
            type="button"
            disabled={loading}
            onClick={handleFallback}
            className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-zinc-700 bg-zinc-900 px-4 text-sm font-medium text-zinc-100 transition hover:bg-zinc-800 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
            <span>{loading ? 'Authenticating...' : 'Continue with Google'}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={handleFallback}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-zinc-700 bg-zinc-900 px-4 text-sm font-medium text-zinc-100 transition hover:border-zinc-600 hover:bg-zinc-800 disabled:opacity-60"
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
      <span>{loading ? 'Authenticating...' : 'Continue with Google'}</span>
    </button>
  );
}
