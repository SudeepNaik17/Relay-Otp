import { useCallback, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import BrandMark from '../components/BrandMark';
import GoogleAuthButton from '../components/GoogleAuthButton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const { user, checking, authBusy, loginWithGoogle } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const handleGoogleToken = useCallback(
    async (idToken) => {
      setError('');
      try {
        await loginWithGoogle(idToken);
        toast.success('Signed in', 'Welcome back to Relay-Otp.');
        navigate('/overview', { replace: true });
      } catch (err) {
        setError(err.message || 'Google sign-in failed.');
        toast.error(err, 'Google sign-in failed');
      }
    },
    [loginWithGoogle, navigate, toast]
  );

  const handleGoogleError = useCallback(
    (msg) => {
      setError(msg);
      toast.error(msg, 'Google Sign-In');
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

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#111111]">
      <header className="border-b border-[#E4E4E7] bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link to="/">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-5 text-[13px] font-medium">
            <Link to="/docs" className="text-[#52525B] transition hover:text-[#111111]">
              Docs
            </Link>
            <Link to="/register" className="text-[#111111] hover:underline">
              Create account
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-16">
        <div className="w-full max-w-[380px] rounded-lg border border-[#E4E4E7] bg-white p-8">
          <h1 className="text-xl font-semibold tracking-[-0.025em] text-[#111111]">
            Sign in
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#71717A]">
            Continue with your Google account to access your Relay-Otp console. Sessions are stored
            in an <code>httpOnly</code> cookie.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 border-l-2 border-red-600 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-900"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6">
            <GoogleAuthButton
              onToken={handleGoogleToken}
              onError={handleGoogleError}
              loading={authBusy}
              text="continue_with"
            />
          </div>

          <div className="mt-6 border-t border-[#E4E4E7] pt-5 text-center text-xs text-[#71717A]">
            New to Relay-Otp?{' '}
            <Link to="/register" className="font-medium text-[#0F766E] hover:underline">
              Create an account
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
