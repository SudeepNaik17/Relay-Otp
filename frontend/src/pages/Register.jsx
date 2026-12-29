import { useCallback, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import BrandMark from '../components/BrandMark';
import GoogleAuthButton from '../components/GoogleAuthButton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Register() {
  const { user, checking, authBusy, loginWithGoogle } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');

  const handleGoogleToken = useCallback(
    async (idToken) => {
      setNotice('');
      try {
        await loginWithGoogle(idToken);
        toast.success('Account ready', 'Signed up with Google.');
        navigate('/overview', { replace: true });
      } catch (err) {
        setNotice(err.message || 'Google sign-up failed.');
        toast.error(err, 'Google sign-up failed');
      }
    },
    [loginWithGoogle, navigate, toast]
  );

  const handleGoogleError = useCallback(
    (msg) => {
      setNotice(msg);
      toast.error(msg, 'Google Sign-Up');
    },
    [toast]
  );

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] text-xs text-[#71717A]">
        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin text-[#0F766E]" />
        <span>Checking session...</span>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/overview" replace />;
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    const msg =
      'Accounts are provisioned automatically via Google OAuth (POST /api/user/google). Use "Continue with Google" below to get started.';
    setNotice(msg);
    toast.warning('Google OAuth required', msg);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#111111]">
      <header className="border-b border-[#E5E5E5] bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link to="/">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-5 text-[13px] font-medium">
            <Link to="/docs" className="text-[#52525B] transition hover:text-[#111111]">
              Docs
            </Link>
            <Link to="/login" className="text-[#111111] hover:underline">
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-14">
        <div className="w-full max-w-[380px] rounded-xl border border-[#E5E5E5] bg-white p-7">
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#111111]">
            Create an account
          </h1>
          <p className="mt-1 text-[13px] text-[#71717A]">
            Start relaying SMS OTPs through your own Android SIM.
          </p>

          {notice && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 border-l-2 border-amber-500 bg-amber-50/80 px-3 py-2.5 text-xs leading-relaxed text-amber-900"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reg-name" className="mb-1.5 block text-xs font-medium text-[#111111]">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="h-10 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#111111] placeholder-[#A1A1AA] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="mb-1.5 block text-xs font-medium text-[#111111]">
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="h-10 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#111111] placeholder-[#A1A1AA] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>

            <div>
              <label htmlFor="reg-password" className="mb-1.5 block text-xs font-medium text-[#111111]">
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="h-10 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#111111] placeholder-[#A1A1AA] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="h-10 w-full rounded-md bg-[#18181B] px-4 text-sm font-medium text-white transition hover:bg-[#27272A] disabled:opacity-60"
            >
              Create account
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E5E5E5]" />
            <span className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">or</span>
            <div className="h-px flex-1 bg-[#E5E5E5]" />
          </div>

          <GoogleAuthButton
            onToken={handleGoogleToken}
            onError={handleGoogleError}
            loading={authBusy}
            text="signup_with"
          />

          <p className="mt-6 text-center text-xs text-[#71717A]">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-[#0F766E] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
