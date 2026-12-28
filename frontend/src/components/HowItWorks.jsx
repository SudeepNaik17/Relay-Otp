import {
  FolderKanban,
  KeyRound,
  Send,
  Shield,
  LifeBuoy,
  BookOpen,
  Info,
  ArrowRight,
} from 'lucide-react';

const STEPS = [
  {
    step: '01',
    icon: Shield,
    title: 'Authenticate with Google',
    desc: 'Sign in via Google Identity Services. The backend verifies your ID token and issues a 7-day httpOnly JWT cookie.',
    ref: 'POST /api/user/google',
  },
  {
    step: '02',
    icon: FolderKanban,
    title: 'Organize Projects & Keys',
    desc: 'Scope OTP traffic per live project with unique user slugs and prefix-tagged hashed API keys stored in MongoDB.',
    ref: 'Project + ApiKey models',
  },
  {
    step: '03',
    icon: KeyRound,
    title: 'Pair SMS Device or SMTP',
    desc: 'Register an Android relay device with SIM slot selection (0 or 1) or send verification emails through your SMTP host.',
    ref: 'SmsDevice + email.service.js',
  },
  {
    step: '04',
    icon: Send,
    title: 'Relay 5-Minute OTPs',
    desc: 'Deliver short-lived verification codes backed by Redis speed and clean email templates without third-party markup.',
    ref: 'Redis + Nodemailer',
  },
];

const QUICK_LINKS = [
  {
    id: 'docs',
    icon: BookOpen,
    title: 'Developer Docs',
    desc: 'Inspect live auth routes, environment keys, and Mongoose schemas.',
    cta: 'Explore Docs',
  },
  {
    id: 'support',
    icon: LifeBuoy,
    title: 'Support & Feedback',
    desc: 'Submit bugs, feedback, or help requests matching the SupportTicket model.',
    cta: 'Get Support',
  },
  {
    id: 'about',
    icon: Info,
    title: 'About RelayOTP',
    desc: 'See how the Express 5, MongoDB, Redis, and SMTP architecture fits together.',
    cta: 'Learn More',
  },
];

export default function HowItWorks({ onNavigate }) {
  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">How it works</span>
          <h2 className="section-title">Designed around the real backend architecture</h2>
          <p className="section-subtitle">
            Every concept on this page maps directly to the Express routes, services, and Mongoose
            models inside the RelayOTP repository.
          </p>
        </div>

        <div className="steps-grid">
          {STEPS.map(({ step, icon: Icon, title, desc, ref }) => (
            <article key={step} className="feature-card">
              <div className="feature-top">
                <div className="feature-icon">
                  <Icon size={18} />
                </div>
                <span className="step-num">{step}</span>
              </div>
              <h3 className="feature-title">{title}</h3>
              <p className="feature-desc">{desc}</p>
              <div className="feature-ref">
                <code>{ref}</code>
              </div>
            </article>
          ))}
        </div>

        <div className="quicklinks-grid">
          {QUICK_LINKS.map(({ id, icon: Icon, title, desc, cta }) => (
            <button
              key={id}
              type="button"
              className="quicklink-card"
              onClick={() => onNavigate(id)}
            >
              <div className="quicklink-icon">
                <Icon size={20} />
              </div>
              <div className="quicklink-body">
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
              <span className="quicklink-cta">
                <span>{cta}</span>
                <ArrowRight size={15} />
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
