import { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import HowItWorks from './components/HowItWorks';
import DocsSection from './components/DocsSection';
import SupportSection from './components/SupportSection';
import AboutSection from './components/AboutSection';
import Footer from './components/Footer';
import AuthModal from './components/AuthModal';
import { getCurrentUser, loginWithGoogle, logoutUser } from './lib/api';

const VALID_SECTIONS = new Set(['home', 'docs', 'support', 'about']);

function getInitialSection() {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  return VALID_SECTIONS.has(hash) ? hash : 'home';
}

export default function App() {
  const [activeSection, setActiveSection] = useState(getInitialSection);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Check existing httpOnly cookie session on initial load
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getCurrentUser();
        if (active && data?.user) {
          setUser(data.user);
        }
      } catch {
        // Silently stay signed out when unauthenticated or backend isn't running yet
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Keep hash navigation in sync with browser back/forward
  useEffect(() => {
    const onHashChange = () => {
      const next = getInitialSection();
      setActiveSection(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((section) => {
    setActiveSection(section);
    window.location.hash = section;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleGoogleToken = useCallback(async (idToken) => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const data = await loginWithGoogle(idToken);
      setUser(data.user);
      setAuthModalOpen(true);
    } catch (err) {
      setAuthError(err.message || 'Unable to sign in with Google.');
      setAuthModalOpen(true);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleAuthError = useCallback((message) => {
    setAuthError(message);
    setAuthModalOpen(true);
  }, []);

  const handleLogout = useCallback(async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      await logoutUser();
    } catch {
      // Clear local session view even if backend is offline
    } finally {
      setUser(null);
      setAuthLoading(false);
      setAuthModalOpen(false);
    }
  }, []);

  return (
    <div className="app-shell">
      <Navbar
        activeSection={activeSection}
        onNavigate={navigate}
        user={user}
        onOpenAuth={() => {
          setAuthError('');
          setAuthModalOpen(true);
        }}
      />

      <main className="main-content">
        {activeSection === 'home' && (
          <>
            <HeroSection
              user={user}
              authLoading={authLoading}
              authError={authError}
              onGoogleToken={handleGoogleToken}
              onAuthError={handleAuthError}
              onNavigate={navigate}
              onOpenAuth={() => setAuthModalOpen(true)}
            />
            <HowItWorks onNavigate={navigate} />
          </>
        )}

        {activeSection === 'docs' && (
          <DocsSection onOpenAuth={() => setAuthModalOpen(true)} />
        )}

        {activeSection === 'support' && (
          <SupportSection user={user} onOpenAuth={() => setAuthModalOpen(true)} />
        )}

        {activeSection === 'about' && (
          <AboutSection
            onOpenAuth={() => setAuthModalOpen(true)}
            onNavigate={navigate}
          />
        )}
      </main>

      <Footer
        onNavigate={navigate}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={user}
        authLoading={authLoading}
        authError={authError}
        onGoogleToken={handleGoogleToken}
        onAuthError={handleAuthError}
        onLogout={handleLogout}
        onOpenDocs={() => navigate('docs')}
      />
    </div>
  );
}
