import {
  ArrowRight,
  Cpu,
  Database,
  Lock,
  Mail,
  Server,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

const STACK_NODES = [
  { icon: Server, label: 'Express 5 API', detail: 'Port 3000 · ESM modules' },
  { icon: Database, label: 'MongoDB', detail: 'Users, Projects, Keys, Devices' },
  { icon: Cpu, label: 'Redis (ioredis)', detail: 'Fast OTP & TLS-ready state' },
  { icon: Mail, label: 'SMTP (Nodemailer)', detail: '5-minute verification emails' },
  { icon: Smartphone, label: 'SMS Device', detail: 'Dual-SIM slot 0 / 1 relay' },
  { icon: ShieldCheck, label: 'Google OAuth', detail: 'ID token verification + JWT' },
];

const PRINCIPLES = [
  {
    icon: Lock,
    title: 'Hashed credentials by default',
    desc: 'API keys store only prefix and keyHash, and SMS relay devices authenticate with a unique deviceKeyHash — raw secrets never sit in the database.',
  },
  {
    icon: ShieldCheck,
    title: 'Strict httpOnly cookie sessions',
    desc: 'Google ID tokens are verified server-side against GOOGLE_CLIENT_ID and exchanged for an httpOnly JWT cookie with SameSite protection.',
  },
  {
    icon: Smartphone,
    title: 'Own your delivery channels',
    desc: 'Instead of paying heavy per-SMS markups, RelayOTP lets you route codes through your own paired SMS device SIM slots and SMTP relay server.',
  },
];

export default function AboutSection({ onOpenAuth, onNavigate }) {
  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">About RelayOTP</span>
          <h2 className="section-title">Lightweight, transparent OTP infrastructure</h2>
          <p className="section-subtitle">
            RelayOTP is built for developers who want full control over how one-time verification
            codes are generated, stored, and delivered across email and SMS.
          </p>
        </div>

        <div className="about-grid">
          <div className="panel-card">
            <h3 className="about-heading">Backend Stack Overview</h3>
            <p className="about-copy">
              Everything powering this website is grounded directly in the RelayOTP backend codebase
              under <code>backend/src/</code>. No bloated middleware layers or hidden vendor
              lock-in.
            </p>
            <div className="stack-grid">
              {STACK_NODES.map(({ icon: Icon, label, detail }) => (
                <div key={label} className="stack-node">
                  <div className="stack-icon">
                    <Icon size={17} />
                  </div>
                  <div>
                    <div className="stack-label">{label}</div>
                    <div className="stack-detail">{detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="principles-stack">
            {PRINCIPLES.map(({ icon: Icon, title, desc }) => (
              <article key={title} className="feature-card">
                <div className="feature-icon">
                  <Icon size={18} />
                </div>
                <h3 className="feature-title">{title}</h3>
                <p className="feature-desc">{desc}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="cta-banner">
          <div>
            <h3>Ready to connect your Google account?</h3>
            <p>
              Sign in with Google via <code>POST /api/user/google</code> or inspect the API docs to
              finish configuring your local environment.
            </p>
          </div>
          <div className="cta-banner-actions">
            <button type="button" className="btn-primary" onClick={onOpenAuth}>
              Sign in with Google
            </button>
            <button type="button" className="btn-secondary" onClick={() => onNavigate('docs')}>
              <span>Open Docs</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
