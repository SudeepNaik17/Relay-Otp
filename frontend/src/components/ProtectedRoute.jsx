import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import BrandMark from './BrandMark';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#FAFAFA]">
        <BrandMark />
        <div className="flex items-center gap-2 text-xs text-[#71717A]">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F766E]" />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
}
