import { useCallback, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, BookOpen, Loader2, Radio } from 'lucide-react';
import GoogleAuthButton from '../components/GoogleAuthButton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const { user, checking, authBusy, loginWithGoogle } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formNotice, setFormNotice] = useState('');

  const handleGoogleToken = useCallback(
    async (idToken) => {
      setFormNotice('');
      try {
        await loginWithGoogle(idToken);
        toast.success('Welcome back', 'Signed in with Google.');
        navigate('/overview', { replace: true });
      } catch (err) {
        setFormNotice(err.message || 'Google sign-in failed.');
        toast.error(err, 'Google sign-in failed');
      }
    },
    [loginWithGoogle, navigate, toast]
  );

  const handleGoogleError = useCallback(
    (msg) => {
      setFormNotice(msg);
      toast.error(msg, 'Google Sign-In');
    },
    [toast]
  );

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-emerald-400" />
        <span className="text-sm">Checking session...</span>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/overview" replace />;
  }

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    const msg =
      'The backend currently authenticates via Google OAuth (POST /api/user/google) — email/password login routes are not enabled yet. Please use "Continue with Google" below.';
    setFormNotice(msg);
    toast.warning('Google OAuth required', msg);
  };

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/login" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
              <Radio className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight">
              Relay<span className="text-emerald-400">-Otp</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/docs"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
            >
              <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
              <span>Docs</span>
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-white"
            >
              Create account
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/70 p-7 shadow-2xl shadow-black/60 backdrop-blur-sm">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
              Sign in to Relay-Otp
            </h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              Manage your projects, paired Android SMS relays, and live OTP API keys.
            </p>
          </div>

          {formNotice && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>{formNotice}</span>
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-zinc-300">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-zinc-700/90 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/40"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-zinc-700/90 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/40"
              />
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
            >
              Sign in
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-zinc-800" />
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">or</span>
            <div className="h-px flex-1 bg-zinc-800" />
          </div>

          <GoogleAuthButton
            onToken={handleGoogleToken}
            onError={handleGoogleError}
            loading={authBusy}
            text="continue_with"
          />

          <p className="mt-6 text-center text-xs text-zinc-400">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-emerald-400 hover:text-emerald-300">
              Create one
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
