import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Loader2,
  Mail,
  ShieldCheck,
  Smartphone,
  Terminal,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import GoogleSignInButton from './GoogleSignInButton';

const CHANNELS = {
  email: {
    id: 'email',
    label: 'Email OTP (SMTP)',
    icon: Mail,
    badge: 'nodemailer configured',
    endpoint: 'sendOtpEmail(to, otp)',
    meta: [
      { key: 'Subject', value: 'Your RelayOTP Verification Code' },
      { key: 'Expiry', value: '5 minutes (Redis TTL)' },
      { key: 'Transport', value: 'SMTP_HOST : SMTP_PORT (TLS)' },
    ],
    snippet: `// backend/src/services/email.service.js
await sendOtpEmail("dev@company.com", "482910");

// Email payload delivered:
// "Your OTP code is 482910. It expires in 5 minutes."`,
  },
  sms: {
    id: 'sms',
    label: 'SMS Device Relay',
    icon: Smartphone,
    badge: 'SmsDevice schema',
    endpoint: 'Dual SIM (slot 0 | 1)',
    meta: [
      { key: 'Auth', value: 'deviceKeyHash (unique)' },
      { key: 'SIM Slot', value: 'enum: [0, 1] (default 0)' },
      { key: 'Presence', value: 'online | offline + lastSeenAt' },
    ],
    snippet: `// backend/src/models/smsDevice.model.js
{
  name: "Pixel 7 Gateway",
  deviceKeyHash: "sha256:9f3a...e21c",
  simSlot: 0,
  status: "online",
  lastSeenAt: "2026-12-28T13:15:00.000Z"
}`,
  },
};

export default function HeroSection({
  user,
  authChecking = false,
  authLoading,
  authError,
  onGoogleToken,
  onAuthError,
  onNavigate,
  onOpenAuth,
}) {
  const [channel, setChannel] = useState('email');
  const activeChannel = CHANNELS[channel];

  return (
    <section className="hero-section">
      <div className="hero-glow hero-glow-left" aria-hidden="true" />
      <div className="hero-glow hero-glow-right" aria-hidden="true" />

      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="badge-pill">
            <Zap size={13} />
            <span>Self-relayed OTP infrastructure</span>
          </div>

          <h1 className="hero-title">
            Send &amp; verify OTPs through <span className="gradient-text">your own channels</span>
          </h1>

          <p className="hero-subtitle">
            RelayOTP unifies Google-authenticated developer projects, hashed API keys, SMTP email
            delivery, and dual-SIM SMS gateway devices on top of Express 5, MongoDB, and Redis.
          </p>

          <div className="hero-cta-group">
            {authChecking && !user ? (
              <button type="button" className="btn-secondary" disabled>
                <Loader2 size={16} className="spin" />
                <span>Checking session...</span>
              </button>
            ) : user ? (
              <button type="button" className="btn-primary" onClick={onOpenAuth}>
                <CheckCircle2 size={17} />
                <span>Signed in as {user.name?.split(' ')[0] || 'Developer'}</span>
              </button>
            ) : (
              <GoogleSignInButton
                variant="hero"
                loading={authLoading}
                onToken={onGoogleToken}
                onError={onAuthError}
                label="Sign in with Google"
              />
            )}

            <button type="button" className="btn-secondary" onClick={() => onNavigate('docs')}>
              <BookOpen size={16} />
              <span>Read Docs</span>
              <ArrowRight size={15} />
            </button>
          </div>

          {authError && !user && (
            <div className="alert alert-error hero-alert" role="alert">
              <AlertTriangle size={15} />
              <span>{authError}</span>
            </div>
          )}

          <div className="hero-trust-row">
            <div className="trust-item">
              <ShieldCheck size={15} />
              <span>Google OAuth + httpOnly JWT</span>
            </div>
            <div className="trust-item">
              <Mail size={15} />
              <span>SMTP OTP (5-min expiry)</span>
            </div>
            <div className="trust-item">
              <Smartphone size={15} />
              <span>Dual-SIM SMS device model</span>
            </div>
          </div>
        </div>

        <div className="hero-preview">
          <div className="preview-card">
            <div className="preview-header">
              <div className="preview-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <div className="preview-title">
                <Terminal size={13} />
                <span>RelayOTP Channel Inspector</span>
              </div>
              <span className="status-chip">
                <span className="status-dot" />
                <span>{activeChannel.badge}</span>
              </span>
            </div>

            <div className="preview-tabs" role="tablist" aria-label="OTP relay channels">
              {Object.values(CHANNELS).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={channel === item.id}
                    className={`preview-tab ${channel === item.id ? 'is-active' : ''}`}
                    onClick={() => setChannel(item.id)}
                  >
                    <Icon size={14} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <pre className="code-block">
              <code>{activeChannel.snippet}</code>
            </pre>

            <div className="preview-meta">
              {activeChannel.meta.map((row) => (
                <div key={row.key} className="preview-meta-row">
                  <span className="meta-key">{row.key}</span>
                  <span className="meta-val">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
