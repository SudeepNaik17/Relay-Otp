import { useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Key,
  Server,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

function CopyBlock({ title, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="doc-code-wrap">
      <div className="doc-code-bar">
        <span>{title}</span>
        <button type="button" className="copy-btn" onClick={handleCopy}>
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="code-block">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const AUTH_ROUTES = [
  {
    method: 'POST',
    path: '/api/user/google',
    auth: 'Public',
    status: 'Live in auth.route.js',
    desc: 'Verifies a Google Identity Services ID token with google-auth-library, upserts the User in MongoDB, and sets a 7-day httpOnly JWT cookie named token.',
    code: `fetch('/api/user/google', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ idToken: googleCredential }),
});

// 200 OK
{
  "user": {
    "id": "676f...",
    "name": "Alex Rivera",
    "email": "alex@example.com",
    "avatar": "https://lh3.googleusercontent.com/...",
    "isVerified": true
  }
}`,
  },
  {
    method: 'GET',
    path: '/api/user/me',
    auth: 'requireAuth cookie',
    status: 'Live in auth.route.js',
    desc: 'Reads the authenticated user ID from the verified session and returns name, email, avatar, and isVerified from MongoDB.',
    code: `fetch('/api/user/me', {
  method: 'GET',
  credentials: 'include',
});

// 200 OK
{
  "user": {
    "_id": "676f...",
    "name": "Alex Rivera",
    "email": "alex@example.com",
    "avatar": "https://lh3.googleusercontent.com/...",
    "isVerified": true
  }
}`,
  },
  {
    method: 'POST',
    path: '/api/user/logout',
    auth: 'Public',
    status: 'Live in auth.route.js',
    desc: 'Clears the httpOnly token cookie with matching secure/sameSite attributes.',
    code: `fetch('/api/user/logout', {
  method: 'POST',
  credentials: 'include',
});

// 200 OK
{ "message": "Logged out" }`,
  },
];

const MODELS = [
  {
    name: 'User',
    file: 'User.model.js',
    fields: ['name', 'email (unique)', 'googleId (unique, indexed)', 'avatar', 'isVerified'],
    note: 'Created or updated during POST /api/user/google.',
  },
  {
    name: 'Project',
    file: 'project.model.js',
    fields: ['userId (ref User)', 'name', 'slug (unique per user)', "environment: 'live'", 'isActive'],
    note: 'Isolates OTP keys and traffic per developer app.',
  },
  {
    name: 'ApiKey',
    file: 'apiKey.model.js',
    fields: ['userId', 'projectId', 'name', 'prefix', 'keyHash (unique)', 'isActive', 'lastUsedAt', 'revokedAt'],
    note: 'Stores hashed API keys only — raw keys are never persisted.',
  },
  {
    name: 'SmsDevice',
    file: 'smsDevice.model.js',
    fields: ['userId', 'name', 'deviceKeyHash (unique)', 'simSlot: 0 | 1', "status: 'online' | 'offline'", 'lastSeenAt'],
    note: 'Represents an Android SMS relay device with dual-SIM support.',
  },
  {
    name: 'SupportTicket',
    file: 'supportTicket.model.js',
    fields: ['userId', "type: 'feedback' | 'bug' | 'support'", 'subject', 'message', "status: 'open' | 'in_progress' | 'resolved'"],
    note: 'Captures developer support requests, bug reports, and feedback.',
  },
];

const ENV_GROUPS = {
  backend: `PORT=3000
MONGODB_URI=mongodb+srv://...
REDIS_URL=rediss://...
JWT_SECRET=your-long-random-secret
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=you@example.com
SMTP_PASS=your-smtp-password
EMAIL_FROM="RelayOTP <no-reply@example.com>"`,
  frontend: `# frontend/.env
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com

# Optional (defaults to same-origin /api via Vite proxy)
VITE_API_BASE_URL=`,
};

export default function DocsSection({ onOpenAuth }) {
  const [tab, setTab] = useState('auth');

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Documentation</span>
          <h2 className="section-title">RelayOTP API &amp; Architecture Docs</h2>
          <p className="section-subtitle">
            Reference documentation built directly from the backend code in{' '}
            <code>backend/src/</code>.
          </p>
        </div>

        <div className="docs-tabs" role="tablist" aria-label="Documentation sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'auth'}
            className={`docs-tab ${tab === 'auth' ? 'is-active' : ''}`}
            onClick={() => setTab('auth')}
          >
            <ShieldCheck size={15} />
            <span>Auth Routes</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'models'}
            className={`docs-tab ${tab === 'models' ? 'is-active' : ''}`}
            onClick={() => setTab('models')}
          >
            <Database size={15} />
            <span>Data Models</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'env'}
            className={`docs-tab ${tab === 'env' ? 'is-active' : ''}`}
            onClick={() => setTab('env')}
          >
            <Key size={15} />
            <span>Environment Setup</span>
          </button>
        </div>

        {tab === 'auth' && (
          <div className="docs-stack">
            <div className="info-banner">
              <Server size={16} />
              <div>
                <strong>Base URL in local development:</strong> Vite proxies <code>/api/*</code> to{' '}
                <code>http://localhost:3000</code> so <code>httpOnly</code> session cookies work on
                the same origin.{' '}
                <button type="button" className="text-link" onClick={onOpenAuth}>
                  Try Sign in with Google
                </button>
              </div>
            </div>

            {AUTH_ROUTES.map((route) => (
              <article key={route.path} className="doc-card">
                <div className="doc-card-head">
                  <div className="route-sig">
                    <span className={`method-badge method-${route.method.toLowerCase()}`}>
                      {route.method}
                    </span>
                    <code className="route-path">{route.path}</code>
                  </div>
                  <div className="route-badges">
                    <span className="pill-neutral">{route.auth}</span>
                    <span className="pill-emerald">{route.status}</span>
                  </div>
                </div>
                <p className="doc-desc">{route.desc}</p>
                <CopyBlock title={`${route.method} ${route.path}`} code={route.code} />
              </article>
            ))}
          </div>
        )}

        {tab === 'models' && (
          <div className="models-grid">
            {MODELS.map((model) => (
              <article key={model.name} className="doc-card">
                <div className="doc-card-head">
                  <h3 className="model-title">{model.name}</h3>
                  <code className="model-file">{model.file}</code>
                </div>
                <p className="doc-desc">{model.note}</p>
                <div className="field-chips">
                  {model.fields.map((field) => (
                    <code key={field} className="field-chip">
                      {field}
                    </code>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}

        {tab === 'env' && (
          <div className="docs-stack">
            <div className="info-banner">
              <Terminal size={16} />
              <div>
                <strong>Important:</strong> <code>GOOGLE_CLIENT_ID</code> in{' '}
                <code>backend/.env</code> and <code>VITE_GOOGLE_CLIENT_ID</code> in{' '}
                <code>frontend/.env</code> must match the same Google OAuth 2.0 Web Client ID, and
                your backend also needs <code>auth.middleware.js</code>, <code>cookie-parser</code>,
                and <code>jsonwebtoken</code> in <code>backend/package.json</code> to serve live
                sessions.
              </div>
            </div>

            <CopyBlock title="backend/.env" code={ENV_GROUPS.backend} />
            <CopyBlock title="frontend/.env" code={ENV_GROUPS.frontend} />
          </div>
        )}
      </div>
    </section>
  );
}
