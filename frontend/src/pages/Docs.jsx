import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Copy, Menu, X } from 'lucide-react';
import BrandMark from '../components/BrandMark';
import { DISPLAY_API_BASE, getDisplayWsHost } from '../api/client';
import { useAuth } from '../context/AuthContext';

const DOC_NAV = [
  {
    group: 'Getting started',
    items: [
      { id: 'overview', label: 'Overview' },
      { id: 'architecture', label: 'Architecture' },
      { id: 'auth', label: 'Auth & Keys' },
      { id: 'pairing', label: 'Device Pairing & QR' },
    ],
  },
  {
    group: 'Endpoints',
    items: [
      { id: 'send', label: 'Send OTP', badge: 'POST' },
      { id: 'verify', label: 'Verify OTP', badge: 'POST' },
      { id: 'status', label: 'Check Status', badge: 'GET' },
    ],
  },
  {
    group: 'Guides',
    items: [
      { id: 'templates', label: 'Custom Templates' },
      { id: 'errors', label: 'Error Codes' },
      { id: 'websocket', label: 'WebSocket Protocol' },
    ],
  },
];

const ALL_IDS = DOC_NAV.flatMap((g) => g.items.map((i) => i.id));

const ERROR_ROWS = [
  { code: '400', name: 'Bad Request', cause: 'Missing/invalid input, expired OTP, or wrong OTP code.' },
  { code: '401', name: 'Unauthorized', cause: 'Missing, invalid, or revoked rly_live_... API key or session cookie.' },
  { code: '403', name: 'Forbidden', cause: 'Associated project is inactive or missing.' },
  { code: '404', name: 'Not Found', cause: 'No active OTP record for phone on /status, or project/device missing.' },
  { code: '409', name: 'Conflict', cause: 'No online Android relay connected when generating a project API key.' },
  { code: '429', name: 'Too Many Requests', cause: 'Exceeded 5 failed verification attempts for the current OTP.' },
  { code: '503', name: 'Service Unavailable', cause: 'No open Android relay WebSocket socket available to send SMS.' },
];

export default function Docs() {
  const { user } = useAuth();
  const location = useLocation();
  const [activeId, setActiveId] = useState('overview');
  const [lang, setLang] = useState('curl');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  const base = DISPLAY_API_BASE;
  const wsHost = getDisplayWsHost();

  const snippets = useMemo(
    () => ({
      overview: {
        title: 'Quickstart',
        curl: `curl -X POST ${base}/api/v1/otp/send \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: rly_live_your_key" \\
  -d '{
    "phone": "+919876543210",
    "ttlSeconds": 300
  }'`,
        node: `import { fetch } from 'undici';

const res = await fetch('${base}/api/v1/otp/send', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': process.env.RELAY_API_KEY,
  },
  body: JSON.stringify({
    phone: '+919876543210',
    ttlSeconds: 300,
  }),
});

console.log(await res.json());`,
        fetch: `const res = await fetch('${base}/api/v1/otp/send', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': 'rly_live_your_key',
  },
  body: JSON.stringify({
    phone: '+919876543210',
    ttlSeconds: 300,
  }),
});
const data = await res.json();`,
        responseStatus: '202 Accepted',
        response: `{
  "requestId": "otp_9f42c7e1a803b112",
  "expiresInSeconds": 300,
  "deviceId": "676f12ab34cd56ef78901234"
}`,
      },
      send: {
        title: 'POST /api/v1/otp/send',
        curl: `curl -X POST ${base}/api/v1/otp/send \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: rly_live_your_key" \\
  -d '{
    "phone": "+919876543210",
    "ttlSeconds": 300,
    "template": "Your OTP is {{otp}}. Valid for {{minutes}} min."
  }'`,
        node: `const res = await fetch('${base}/api/v1/otp/send', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': process.env.RELAY_API_KEY,
  },
  body: JSON.stringify({
    phone: '+919876543210',
    ttlSeconds: 300,
    template: 'Your OTP is {{otp}}. Valid for {{minutes}} min.',
  }),
});

if (res.status === 503) {
  throw new Error('No Android relay socket online');
}
const data = await res.json();`,
        fetch: `await fetch('${base}/api/v1/otp/send', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': process.env.RELAY_API_KEY,
  },
  body: JSON.stringify({
    phone: '+919876543210',
    ttlSeconds: 300,
    template: 'Your OTP is {{otp}}. Valid for {{minutes}} min.',
  }),
});`,
        responseStatus: '202 Accepted · or 503 Offline',
        response: `// 202 Accepted
{
  "requestId": "otp_9f42c7e1a803b112",
  "expiresInSeconds": 300,
  "deviceId": "676f12ab34cd56ef78901234"
}

// 503 Service Unavailable
{
  "error": "No online Android SMS relay device connected"
}`,
      },
      verify: {
        title: 'POST /api/v1/otp/verify',
        curl: `curl -X POST ${base}/api/v1/otp/verify \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: rly_live_your_key" \\
  -d '{
    "phone": "+919876543210",
    "otp": "482910"
  }'`,
        node: `const res = await fetch('${base}/api/v1/otp/verify', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': process.env.RELAY_API_KEY,
  },
  body: JSON.stringify({
    phone: '+919876543210',
    otp: userSubmittedOtp,
  }),
});

const result = await res.json();`,
        fetch: `const res = await fetch('${base}/api/v1/otp/verify', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': process.env.RELAY_API_KEY,
  },
  body: JSON.stringify({ phone: '+919876543210', otp: '482910' }),
});
const { valid, requestId } = await res.json();`,
        responseStatus: '200 OK · 400 · 429',
        response: `// 200 OK
{
  "valid": true,
  "requestId": "otp_9f42c7e1a803b112"
}

// 429 Too Many Requests
{
  "valid": false,
  "error": "Max verification attempts exceeded"
}`,
      },
      status: {
        title: 'GET /api/v1/otp/status',
        curl: `curl "${base}/api/v1/otp/status?phone=%2B919876543210" \\
  -H "x-api-key: rly_live_your_key"`,
        node: `const phone = encodeURIComponent('+919876543210');
const res = await fetch(\`${base}/api/v1/otp/status?phone=\${phone}\`, {
  headers: { 'x-api-key': process.env.RELAY_API_KEY },
});
const status = await res.json();`,
        fetch: `const phone = encodeURIComponent('+919876543210');
const res = await fetch(\`${base}/api/v1/otp/status?phone=\${phone}\`, {
  headers: { 'x-api-key': process.env.RELAY_API_KEY },
});
console.log(await res.json());`,
        responseStatus: '200 OK · 404 Missing',
        response: `// 200 OK
{
  "requestId": "otp_9f42c7e1a803b112",
  "status": "DISPATCHED",
  "attempts": 0,
  "expiresInSeconds": 284
}

// 404 Not Found
{
  "status": "EXPIRED_OR_MISSING"
}`,
      },
      pairing: {
        title: 'QR Pairing Payload (v1)',
        curl: `curl -X POST ${base}/api/devices/pair \\
  -H "Content-Type: application/json" \\
  -b "token=<SESSION_COOKIE>" \\
  -d '{ "label": "redmik50i" }'`,
        node: `// QR code payload scanned by the Android Relay APK
const qrPayload = JSON.stringify({
  v: 1,
  wsUrl: 'ws://${wsHost}/ws/sms-device',
  key: 'rly_dev_xxxxxxxxxxxxxxxxxxxxxxxx',
});`,
        fetch: `const res = await fetch('${base}/api/devices/pair', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ label: 'redmik50i' }),
});
const { device, deviceKey } = await res.json();`,
        responseStatus: '201 Created',
        response: `{
  "v": 1,
  "wsUrl": "ws://${wsHost}/ws/sms-device",
  "key": "rly_dev_84f3c1e0b2a9d41f..."
}`,
      },
      auth: {
        title: 'Online Device Gate',
        curl: `curl -X POST ${base}/api/projects/<PROJECT_ID>/keys \\
  -H "Content-Type: application/json" \\
  -b "token=<SESSION_COOKIE>" \\
  -d '{ "name": "production-backend" }'`,
        node: `// API keys are scoped to a project and require an online device
const res = await fetch('${base}/api/projects/<PROJECT_ID>/keys', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'production-backend' }),
});`,
        fetch: `// Pass the returned rly_live_... secret as x-api-key
headers: {
  'Content-Type': 'application/json',
  'x-api-key': process.env.RELAY_API_KEY,
}`,
        responseStatus: '201 Created · 409 Conflict',
        response: `// 409 Conflict (when no Android device is online)
{
  "message": "Connect an Android SMS relay device before generating an API key!"
}`,
      },
      websocket: {
        title: 'WebSocket Frame Spec',
        curl: `# Connect with your paired rly_dev_... key
wscat -c "ws://${wsHost}/ws/sms-device?key=rly_dev_..."`,
        node: `// Server -> Android device
{
  "type": "SEND_SMS",
  "requestId": "otp_9f42c7e1a803b112",
  "phone": "+919876543210",
  "message": "Your OTP is 482910. Valid for 5 min.",
  "deviceId": "676f12ab34cd56ef78901234"
}`,
        fetch: `// Android device -> Server status ack
{
  "type": "SMS_STATUS",
  "requestId": "otp_9f42c7e1a803b112",
  "status": "SENT" // or "DELIVERED"
}`,
        responseStatus: 'ws/sms-device',
        response: `// Heartbeat & connection lifecycle
- Ping interval: every 30s
- Max payload:   64 KB
- Close code:    4001 (replaced by newer socket)
- Auth errors:   401 Unauthorized on upgrade`,
      },
    }),
    [base, wsHost]
  );

  // Sync hash on load
  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (hash && ALL_IDS.includes(hash)) {
      setActiveId(hash);
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }, [location.hash]);

  // Scroll spy for left nav & right code panel
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-96px 0px -60% 0px', threshold: 0.05 }
    );

    ALL_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const currentSnippet =
    snippets[activeId] || snippets.send;

  const jumpTo = (id) => {
    setActiveId(id);
    setMobileNavOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.history.replaceState(null, '', `#${id}`);
  };

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1600);
    } catch {
      setCopiedKey('');
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      {/* Docs Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E5E5E5] bg-white/95 backdrop-blur-md">
        <div className="flex h-14 items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="rounded-md border border-[#E5E5E5] p-1.5 text-[#52525B] lg:hidden"
              aria-label="Toggle documentation navigation"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <Link to="/" className="flex items-center gap-2">
              <BrandMark />
            </Link>
            <span className="h-4 w-px bg-[#E5E5E5]" />
            <span className="text-[13px] font-medium text-[#52525B]">Docs</span>
          </div>

          <div className="flex items-center gap-3 text-[13px] font-medium">
            <Link to="/" className="hidden text-[#52525B] hover:text-[#111111] sm:inline">
              Home
            </Link>
            {user ? (
              <Link
                to="/overview"
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#18181B] px-3.5 text-xs font-medium text-white transition hover:bg-[#27272A]"
              >
                <span>Console</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="text-[#52525B] hover:text-[#111111]">
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-8 items-center rounded-md bg-[#18181B] px-3.5 text-xs font-medium text-white transition hover:bg-[#27272A]"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Nav Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-x-0 top-14 z-20 max-h-[75vh] overflow-y-auto border-b border-[#E5E5E5] bg-white px-5 py-4 shadow-lg lg:hidden">
          {DOC_NAV.map((group) => (
            <div key={group.group} className="mb-4 last:mb-0">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                {group.group}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => jumpTo(item.id)}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] ${
                      activeId === item.id
                        ? 'bg-[#F4F4F5] font-medium text-[#0F766E]'
                        : 'text-[#52525B]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="font-mono text-[10px] text-[#71717A]">{item.badge}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3-Pane Stripe / Resend Layout */}
      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[240px_minmax(0,1fr)_420px]">
        {/* Left Sticky Sidebar */}
        <aside className="hidden border-r border-[#E5E5E5] bg-[#FAFAFA] lg:block">
          <nav className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto px-5 py-8">
            {DOC_NAV.map((group) => (
              <div key={group.group} className="mb-7 last:mb-0">
                <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                  {group.group}
                </p>
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const isActive = activeId === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => jumpTo(item.id)}
                          className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] transition ${
                            isActive
                              ? 'bg-white font-medium text-[#0F766E] shadow-[inset_2px_0_0_#0F766E]'
                              : 'text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#111111]'
                          }`}
                        >
                          <span>{item.label}</span>
                          {item.badge && (
                            <span
                              className={`font-mono text-[10px] font-semibold ${
                                item.badge === 'GET' ? 'text-sky-700' : 'text-[#0F766E]'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        {/* Center Editorial Reading Column */}
        <main className="min-w-0 px-5 py-10 sm:px-10 lg:px-12 lg:py-12">
          <article className="max-w-2xl space-y-16">
            {/* Overview */}
            <section id="overview" className="scroll-mt-20">
              <p className="font-mono text-xs font-medium text-[#0F766E]">API Reference</p>
              <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#111111]">
                Relay-Otp Documentation
              </h1>
              <p className="mt-4 text-[15px] leading-[1.7] text-[#52525B]">
                Relay-Otp is a minimal HTTP + WebSocket OTP gateway that sends SMS verification
                codes through your own paired Android SIM card. It handles cryptographic OTP
                generation, Redis TTL expiry, timing-safe verification, and attempt rate limiting.
              </p>
              <div className="mt-6 border-l-2 border-[#0F766E] bg-[#F0FDFA] px-4 py-3 text-[13px] leading-relaxed text-[#134E4A]">
                <strong>Base URL:</strong>{' '}
                <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs">
                  {base}
                </code>{' '}
                — all live OTP calls live under{' '}
                <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs">
                  /api/v1/otp/*
                </code>
                .
              </div>
            </section>

            {/* Architecture */}
            <section id="architecture" className="scroll-mt-20 border-t border-[#E5E5E5] pt-12">
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">Architecture</h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Instead of forwarding OTPs to a third-party SMS aggregator, Relay-Otp keeps a
                persistent WebSocket connection open to your Android phone running the Relay-Otp
                APK:
              </p>
              <div className="mt-5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] px-4 py-3.5 font-mono text-xs leading-relaxed text-[#111111]">
                Your App → POST /api/v1/otp/send (x-api-key) → Express + Redis → WebSocket
                (/ws/sms-device) → Android Phone SIM → Recipient SMS
              </div>
              <p className="mt-4 text-[14px] leading-[1.7] text-[#52525B]">
                OTPs are never stored in plaintext. The backend computes an HMAC-SHA256 digest of{' '}
                <code>phone:otp</code> using <code>OTP_PEPPER</code> and stores only the digest in
                Redis with an automatic expiration TTL.
              </p>
            </section>

            {/* Auth & Keys */}
            <section id="auth" className="scroll-mt-20 border-t border-[#E5E5E5] pt-12">
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">Auth &amp; Keys</h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Console management endpoints (<code>/api/projects</code>, <code>/api/devices</code>)
                use an <code>httpOnly</code> JWT cookie issued after Google OAuth sign-in. Gateway
                endpoints under <code>/api/v1/otp/*</code> use a project-scoped API key passed via
                the <code>x-api-key</code> header.
              </p>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-[14px] leading-[1.65] text-[#52525B]">
                <li>
                  Keys use the prefix <code>rly_live_</code> and are stored only as HMAC-SHA256
                  hashes.
                </li>
                <li>
                  Projects and API keys are strictly separated from Devices. Open{' '}
                  <code>/projects/:projectId</code> to generate or revoke keys.
                </li>
                <li>
                  <strong>Online device gate:</strong> Generating a new API key returns{' '}
                  <code>409 Conflict</code> if no paired Android relay device is currently online.
                </li>
              </ul>
            </section>

            {/* Device Pairing & QR */}
            <section id="pairing" className="scroll-mt-20 border-t border-[#E5E5E5] pt-12">
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
                Device Pairing &amp; QR
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Pairing an Android phone is a standalone flow under <code>/devices</code>. Calling{' '}
                <code>POST /api/devices/pair</code> returns a one-time <code>rly_dev_...</code> key
                which the console encodes directly into a scannable QR code (also downloadable as
                PNG).
              </p>
              <div className="mt-5 overflow-x-auto rounded-lg border border-[#E5E5E5]">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="border-b border-[#E5E5E5] bg-[#FAFAFA] text-xs text-[#71717A]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Field</th>
                      <th className="px-4 py-2.5 font-medium">Type</th>
                      <th className="px-4 py-2.5 font-medium">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E5E5]">
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#111111]">v</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#71717A]">number</td>
                      <td className="px-4 py-2.5 text-[#52525B]">QR payload schema version (1).</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#111111]">wsUrl</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#71717A]">string</td>
                      <td className="px-4 py-2.5 text-[#52525B]">
                        Full relay socket URL (<code>ws://{wsHost}/ws/sms-device</code>).
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#111111]">key</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#71717A]">string</td>
                      <td className="px-4 py-2.5 text-[#52525B]">
                        One-time raw device key (<code>rly_dev_...</code>).
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* Endpoint: Send */}
            <section id="send" className="scroll-mt-20 border-t border-[#E5E5E5] pt-12">
              <div className="flex items-center gap-2.5">
                <span className="rounded bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0F766E]">
                  POST
                </span>
                <code className="font-mono text-sm font-semibold text-[#111111]">
                  /api/v1/otp/send
                </code>
              </div>
              <h2 className="mt-3 text-xl font-bold tracking-[-0.02em] text-[#111111]">Send OTP</h2>
              <p className="mt-2 text-[14.5px] leading-[1.7] text-[#52525B]">
                Generates a cryptographically random 6-digit code, saves its hash in Redis, and
                dispatches a <code>SEND_SMS</code> frame to an online Android relay device. Returns{' '}
                <code>202 Accepted</code> immediately.
              </p>
              <div className="mt-5 overflow-x-auto rounded-lg border border-[#E5E5E5]">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="border-b border-[#E5E5E5] bg-[#FAFAFA] text-xs text-[#71717A]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Body param</th>
                      <th className="px-4 py-2.5 font-medium">Type</th>
                      <th className="px-4 py-2.5 font-medium">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E5E5]">
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#111111]">
                        phone <span className="text-red-600">*</span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#71717A]">string</td>
                      <td className="px-4 py-2.5 text-[#52525B]">Recipient number (e.g. +919876543210).</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#111111]">ttlSeconds</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#71717A]">number</td>
                      <td className="px-4 py-2.5 text-[#52525B]">Clamped to 30–900. Defaults to 300.</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#111111]">template</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#71717A]">string</td>
                      <td className="px-4 py-2.5 text-[#52525B]">
                        Optional SMS body supporting <code>{'{{otp}}'}</code>, <code>{'{{code}}'}</code>, and <code>{'{{minutes}}'}</code>.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* Endpoint: Verify */}
            <section id="verify" className="scroll-mt-20 border-t border-[#E5E5E5] pt-12">
              <div className="flex items-center gap-2.5">
                <span className="rounded bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0F766E]">
                  POST
                </span>
                <code className="font-mono text-sm font-semibold text-[#111111]">
                  /api/v1/otp/verify
                </code>
              </div>
              <h2 className="mt-3 text-xl font-bold tracking-[-0.02em] text-[#111111]">
                Verify OTP
              </h2>
              <p className="mt-2 text-[14.5px] leading-[1.7] text-[#52525B]">
                Checks the submitted code with <code>crypto.timingSafeEqual</code>. Valid codes are
                deleted immediately from Redis so they cannot be replayed. Failed attempts increment
                up to 5 before returning <code>429</code>.
              </p>
            </section>

            {/* Endpoint: Status */}
            <section id="status" className="scroll-mt-20 border-t border-[#E5E5E5] pt-12">
              <div className="flex items-center gap-2.5">
                <span className="rounded bg-sky-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-700">
                  GET
                </span>
                <code className="font-mono text-sm font-semibold text-[#111111]">
                  /api/v1/otp/status
                </code>
              </div>
              <h2 className="mt-3 text-xl font-bold tracking-[-0.02em] text-[#111111]">
                Check Status
              </h2>
              <p className="mt-2 text-[14.5px] leading-[1.7] text-[#52525B]">
                Pass <code>?phone=...</code> URL-encoded as a query parameter. Returns{' '}
                <code>requestId</code>, <code>status</code>, <code>attempts</code>, and{' '}
                <code>expiresInSeconds</code>, or <code>404</code> if expired or missing.
              </p>
            </section>

            {/* Custom Templates */}
            <section id="templates" className="scroll-mt-20 border-t border-[#E5E5E5] pt-12">
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
                Custom Templates
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                When omitting <code>template</code>, Relay-Otp uses{' '}
                <code>Your OTP is {'{{otp}}'}. Valid for {'{{minutes}}'} min.</code> Supported
                tokens are <code>{'{{otp}}'}</code>, <code>{'{{code}}'}</code> (alias), and{' '}
                <code>{'{{minutes}}'}</code> (<code>Math.ceil(ttlSeconds / 60)</code>).
              </p>
              <div className="mt-4 border-l-2 border-[#18181B] bg-[#FAFAFA] px-4 py-3 text-[13px] leading-relaxed text-[#52525B]">
                If your custom template omits both <code>{'{{otp}}'}</code> and{' '}
                <code>{'{{code}}'}</code>, Relay-Otp automatically appends{' '}
                <code>OTP: &lt;code&gt;</code> so the code is never lost.
              </div>
            </section>

            {/* Error Codes */}
            <section id="errors" className="scroll-mt-20 border-t border-[#E5E5E5] pt-12">
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">Error Codes</h2>
              <div className="mt-5 overflow-x-auto rounded-lg border border-[#E5E5E5]">
                <table className="w-full min-w-[460px] border-collapse text-left text-[13px]">
                  <thead className="border-b border-[#E5E5E5] bg-[#FAFAFA] text-xs text-[#71717A]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                      <th className="px-4 py-2.5 font-medium">Name</th>
                      <th className="px-4 py-2.5 font-medium">Cause</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E5E5]">
                    {ERROR_ROWS.map((row) => (
                      <tr key={row.code}>
                        <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#111111] tabular-nums">
                          {row.code}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-[#111111]">{row.name}</td>
                        <td className="px-4 py-2.5 text-[#52525B]">{row.cause}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* WebSocket Protocol */}
            <section id="websocket" className="scroll-mt-20 border-t border-[#E5E5E5] pb-16 pt-12">
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#111111]">
                WebSocket Protocol
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Android relay clients authenticate during the HTTP upgrade request by passing{' '}
                <code>?key=&lt;DEVICE_KEY&gt;</code> on <code>/ws/sms-device</code>. A newer
                connection for the same device replaces the previous socket with close code{' '}
                <code>4001</code>.
              </p>
              <p className="mt-3 text-[14px] leading-[1.7] text-[#52525B]">
                The server sends ping frames every 30 seconds and increments daily counters when the
                phone replies with <code>SMS_STATUS</code> frames containing <code>SENT</code> or{' '}
                <code>DELIVERED</code>.
              </p>
            </section>
          </article>
        </main>

        {/* Right Sticky Dark Code Column */}
        <aside className="border-t border-[#1E232A] bg-[#0B0D10] text-zinc-100 lg:border-l lg:border-t-0">
          <div className="sticky top-14 flex h-auto flex-col gap-5 p-6 lg:h-[calc(100vh-3.5rem)] lg:overflow-y-auto">
            <div>
              <p className="mb-3 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                {currentSnippet.title}
              </p>

              {/* Request Panel */}
              <div className="overflow-hidden rounded-lg border border-white/10 bg-[#101318]">
                <div className="flex h-10 items-center justify-between border-b border-white/10 px-3">
                  <div className="flex h-full items-center gap-4">
                    {[
                      { id: 'curl', label: 'cURL' },
                      { id: 'node', label: 'Node.js' },
                      { id: 'fetch', label: 'fetch' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setLang(t.id)}
                        className={`relative flex h-full items-center text-xs font-medium transition ${
                          lang === t.id ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {t.label}
                        {lang === t.id && (
                          <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-teal-400" />
                        )}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('req', currentSnippet[lang])}
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-zinc-400 transition hover:bg-white/10 hover:text-white"
                  >
                    {copiedKey === 'req' ? (
                      <>
                        <Check className="h-3 w-3 text-teal-400" />
                        <span className="text-teal-300">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-[11.5px] leading-[1.65] text-zinc-200">
                  <code>{currentSnippet[lang]}</code>
                </pre>
              </div>
            </div>

            {/* Response Panel */}
            <div className="overflow-hidden rounded-lg border border-white/10 bg-[#080A0D]">
              <div className="flex h-9 items-center justify-between border-b border-white/10 px-3">
                <span className="font-mono text-[11px] text-zinc-400">
                  {currentSnippet.responseStatus}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('res', currentSnippet.response)}
                  className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-zinc-400 transition hover:bg-white/10 hover:text-white"
                >
                  {copiedKey === 'res' ? (
                    <Check className="h-3 w-3 text-teal-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>{copiedKey === 'res' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-[11.5px] leading-[1.65] text-zinc-300">
                <code>{currentSnippet.response}</code>
              </pre>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
