import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Copy, Download, Menu, X } from 'lucide-react';
import BrandMark from '../components/BrandMark';
import { DISPLAY_API_BASE } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_OTP_TEMPLATE } from '../utils/format';

const PROD_WS_URL = 'wss://relay-otp.onrender.com/ws/sms-device';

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
      { id: 'send', label: 'Send code', badge: 'POST' },
      { id: 'verify', label: 'Verify code', badge: 'POST' },
      { id: 'status', label: 'Check status', badge: 'GET' },
    ],
  },
  {
    group: 'Guides',
    items: [
      { id: 'apk', label: 'Android Relay APK' },
      { id: 'templates', label: 'Custom Templates' },
      { id: 'errors', label: 'Error Codes' },
      { id: 'websocket', label: 'WebSocket Protocol' },
    ],
  },
];

const ALL_IDS = DOC_NAV.flatMap((g) => g.items.map((i) => i.id));

const ERROR_ROWS = [
  { code: '400', name: 'Bad Request', cause: 'Missing or invalid input, expired code, or mismatch.' },
  { code: '401', name: 'Unauthorized', cause: 'Missing, invalid, or revoked rly_live_... key or cookie.' },
  { code: '403', name: 'Forbidden', cause: 'Project is inactive or inaccessible.' },
  { code: '404', name: 'Not Found', cause: 'No active record for phone, or project/device missing.' },
  { code: '409', name: 'Conflict', cause: 'No online Android relay when creating an API key.' },
  { code: '429', name: 'Too Many Requests', cause: 'Exceeded 5 failed verify attempts for the active code.' },
  { code: '503', name: 'Service Unavailable', cause: 'No open Android relay WebSocket socket available.' },
];

export default function Docs() {
  const { user } = useAuth();
  const location = useLocation();
  const [activeId, setActiveId] = useState('overview');
  const [lang, setLang] = useState('curl');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  const base = DISPLAY_API_BASE;

  const snippets = useMemo(
    () => ({
      overview: {
        title: 'Quickstart',
        curl: `curl -X POST ${base}/api/v1/otp/send \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: rly_live_••••••••••••" \\
  -d '{
    "phone": "+919876543210",
    "ttlSeconds": 300,
    "template": "${DEFAULT_OTP_TEMPLATE}"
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
    template: '${DEFAULT_OTP_TEMPLATE}',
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
    template: '${DEFAULT_OTP_TEMPLATE}',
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
  -H "x-api-key: rly_live_••••••••••••" \\
  -d '{
    "phone": "+919876543210",
    "ttlSeconds": 300,
    "template": "${DEFAULT_OTP_TEMPLATE}"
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
    template: '${DEFAULT_OTP_TEMPLATE}',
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
    template: '${DEFAULT_OTP_TEMPLATE}',
  }),
});`,
        responseStatus: '202 Accepted · 503 Offline',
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
  -H "x-api-key: rly_live_••••••••••••" \\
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
    otp: submittedCode,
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
  -H "x-api-key: rly_live_••••••••••••"`,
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
        node: `const qrPayload = JSON.stringify({
  v: 1,
  wsUrl: '${PROD_WS_URL}',
  key: 'rly_dev_••••••••••••••••',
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
  "wsUrl": "${PROD_WS_URL}",
  "key": "rly_dev_••••••••••••••••"
}`,
      },
      apk: {
        title: 'Android Relay APK',
        curl: `# Serve from frontend/public/downloads/relay-otp.apk
curl -LO ${typeof window !== 'undefined' ? window.location.origin : 'https://your-app.vercel.app'}/downloads/relay-otp.apk`,
        node: `// QR code payload accepted by Scan QR and Upload QR
const payload = {
  v: 1,
  wsUrl: '${PROD_WS_URL}',
  key: 'rly_dev_••••••••••••••••',
};`,
        fetch: `// Direct download link served from Vite/Vercel public/
<a href="/downloads/relay-otp.apk" download="relay-otp.apk">
  Download APK
</a>`,
        responseStatus: 'Android 8+ · SMS + Network',
        response: `Pairing modes supported:
- Scan QR   (camera)
- Upload QR (gallery PNG saved from /devices)
- Manual    (wsUrl + rly_dev_... key)`,
      },
      auth: {
        title: 'Online Device Gate',
        curl: `curl -X POST ${base}/api/projects/<PROJECT_ID>/keys \\
  -H "Content-Type: application/json" \\
  -b "token=<SESSION_COOKIE>" \\
  -d '{ "name": "production-backend" }'`,
        node: `const res = await fetch('${base}/api/projects/<PROJECT_ID>/keys', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'production-backend' }),
});`,
        fetch: `headers: {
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
        curl: `wscat -c "${PROD_WS_URL}?key=rly_dev_••••"`,
        node: `// Server -> Android device
{
  "type": "SEND_SMS",
  "requestId": "otp_9f42c7e1a803b112",
  "phone": "+919876543210",
  "message": "Your code is 482910. Valid for 5 min.",
  "deviceId": "676f12ab34cd56ef78901234"
}`,
        fetch: `// Android device -> Server ack
{
  "type": "SMS_STATUS",
  "requestId": "otp_9f42c7e1a803b112",
  "status": "SENT"
}`,
        responseStatus: 'wss://relay-otp.onrender.com',
        response: `- Endpoint:      ${PROD_WS_URL}
- Ping interval: every 30s
- Max payload:   64 KB
- Close code:    4001 (replaced by newer socket)
- Auth error:    401 Unauthorized on upgrade`,
      },
    }),
    [base]
  );

  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (hash && ALL_IDS.includes(hash)) {
      setActiveId(hash);
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }, [location.hash]);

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
      { rootMargin: '-96px 0px -62% 0px', threshold: 0.05 }
    );

    ALL_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const currentSnippet = snippets[activeId] || snippets.send;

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
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur-sm">
        <div className="flex h-14 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="rounded-md border border-[#E4E4E7] p-1.5 text-[#52525B] lg:hidden"
              aria-label="Toggle documentation navigation"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <Link to="/">
              <BrandMark size="sm" />
            </Link>
            <span className="h-4 w-px bg-[#E4E4E7]" />
            <span className="text-[13px] font-medium text-[#52525B]">Docs</span>
          </div>

          <div className="flex items-center gap-4 text-[13px] font-medium">
            <Link to="/" className="hidden text-[#52525B] hover:text-[#111111] sm:inline">
              Home
            </Link>
            {user ? (
              <Link
                to="/overview"
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#18181B] px-3 text-xs font-medium text-white transition hover:bg-[#27272A]"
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
                  className="inline-flex h-8 items-center rounded-md bg-[#18181B] px-3 text-xs font-medium text-white transition hover:bg-[#27272A]"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {mobileNavOpen && (
        <div className="fixed inset-x-0 top-14 z-20 max-h-[75vh] overflow-y-auto border-b border-[#E4E4E7] bg-white px-5 py-4 lg:hidden">
          {DOC_NAV.map((group) => (
            <div key={group.group} className="mb-4 last:mb-0">
              <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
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

      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[224px_minmax(0,1fr)_400px]">
        {/* Left Sticky TOC */}
        <aside className="hidden border-r border-[#E4E4E7] bg-[#FAFAFA] lg:block">
          <nav className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto px-4 py-7">
            {DOC_NAV.map((group) => (
              <div key={group.group} className="mb-6 last:mb-0">
                <p className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#71717A]">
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
                          className={`flex w-full items-center justify-between rounded-r-md px-2.5 py-1.5 text-left text-[13px] transition ${
                            isActive
                              ? 'border-l-2 border-[#0F766E] bg-white font-medium text-[#0F766E]'
                              : 'border-l-2 border-transparent text-[#52525B] hover:text-[#111111]'
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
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

        {/* Center Prose Column */}
        <main className="min-w-0 px-5 py-10 sm:px-9 lg:px-12 lg:py-12">
          <article className="max-w-[660px] space-y-14">
            <section id="overview" className="scroll-mt-20">
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#0F766E]">
                Reference
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#111111]">
                Relay-Otp Documentation
              </h1>
              <p className="mt-4 text-[15px] leading-[1.7] text-[#52525B]">
                Relay-Otp is a lightweight HTTP and WebSocket gateway that sends short-lived SMS
                login codes through your own paired Android SIM card. It manages cryptographic code
                generation, Redis TTL storage, timing-safe checks, and attempt limits.
              </p>
              <div className="mt-6 border-l-2 border-[#0F766E] bg-[#FAFAFA] px-4 py-3 text-[13px] leading-relaxed text-[#52525B]">
                <strong className="text-[#111111]">Base URL:</strong>{' '}
                <code className="break-all font-mono text-xs text-[#111111]">{base}</code>
              </div>
            </section>

            <section id="architecture" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#111111]">
                Architecture
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Instead of paying carrier aggregator markups, Relay-Otp keeps a TLS WebSocket open
                to your Android relay phone:
              </p>
              <p className="mt-4 overflow-x-auto rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 py-3 font-mono text-[11.5px] leading-relaxed text-[#111111]">
                Your App → POST /api/v1/otp/send (x-api-key) → Express + Redis → WebSocket
                (/ws/sms-device) → Android SIM → Recipient
              </p>
              <p className="mt-4 text-[14px] leading-[1.7] text-[#52525B]">
                Codes are never stored in plaintext. The server hashes <code>phone:code</code> with
                HMAC-SHA256 and saves only the digest in Redis with an automatic expiry TTL.
              </p>
            </section>

            <section id="auth" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#111111]">
                Auth &amp; Keys
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Console access uses Google OAuth exclusively, issuing an <code>httpOnly</code> JWT
                cookie. Gateway endpoints under <code>/api/v1/otp/*</code> accept a project-scoped
                key via the <code>x-api-key</code> header.
              </p>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-[14px] leading-[1.65] text-[#52525B]">
                <li>Keys start with <code>rly_live_</code> and are shown only once.</li>
                <li>Manage keys strictly inside each project page (<code>/projects/:projectId</code>).</li>
                <li>
                  Creating a key returns <code>409 Conflict</code> until at least one paired Android
                  device is online.
                </li>
              </ul>
            </section>

            <section id="pairing" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#111111]">
                Device Pairing &amp; QR
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Devices are paired under <code>/devices</code>. The returned one-time{' '}
                <code>rly_dev_...</code> key is encoded into a scannable QR code pointing to your
                production TLS relay socket:
              </p>
              <p className="mt-3 break-all font-mono text-xs text-[#0F766E]">{PROD_WS_URL}</p>
              <div className="mt-5 overflow-x-auto rounded-md border border-[#E4E4E7]">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11.5px] font-medium text-[#71717A]">
                    <tr>
                      <th className="px-4 py-2">Field</th>
                      <th className="px-4 py-2">Type</th>
                      <th className="px-4 py-2">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7]">
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs text-[#111111]">v</td>
                      <td className="px-4 py-2 font-mono text-xs text-[#71717A]">number</td>
                      <td className="px-4 py-2 text-[#52525B]">Schema version (1).</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs text-[#111111]">wsUrl</td>
                      <td className="px-4 py-2 font-mono text-xs text-[#71717A]">string</td>
                      <td className="break-all px-4 py-2 text-[#52525B]">
                        <code>{PROD_WS_URL}</code>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs text-[#111111]">key</td>
                      <td className="px-4 py-2 font-mono text-xs text-[#71717A]">string</td>
                      <td className="px-4 py-2 text-[#52525B]">
                        One-time raw device key (<code>rly_dev_...</code>).
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* Android Relay APK */}
            <section id="apk" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#111111]">
                Android Relay APK
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Place the compiled Android APK at{' '}
                <code className="break-all">frontend/public/downloads/relay-otp.apk</code> so
                Vite and Vercel serve it directly at{' '}
                <code className="break-all">/downloads/relay-otp.apk</code>.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href="/downloads/relay-otp.apk"
                  download="relay-otp.apk"
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-[#18181B] px-4 text-xs font-medium text-white transition hover:bg-[#27272A]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download APK</span>
                </a>
                <span className="font-mono text-[11px] text-[#71717A]">
                  /downloads/relay-otp.apk
                </span>
              </div>

              <ol className="mt-5 list-decimal space-y-2 pl-5 text-[14px] leading-[1.65] text-[#52525B]">
                <li>
                  Install the APK on your Android phone (allow &ldquo;Install unknown apps&rdquo; if
                  prompted).
                </li>
                <li>
                  Grant <strong>SMS</strong> and <strong>Network</strong> permissions, and disable
                  aggressive battery restrictions / enable autostart so the socket stays open.
                </li>
                <li>
                  Pair your device using any of the three supported modes:
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13.5px]">
                    <li>
                      <strong>Scan QR:</strong> scan the live QR code shown in{' '}
                      <code>/devices</code> after clicking <strong>Pair device</strong>.
                    </li>
                    <li>
                      <strong>Upload QR:</strong> tap <strong>Download PNG</strong> in the pairing
                      modal and select that image from your phone gallery.
                    </li>
                    <li>
                      <strong>Manual:</strong> expand <strong>Advanced / manual key</strong> in the
                      modal and paste <code>{PROD_WS_URL}</code> with your one-time{' '}
                      <code>rly_dev_...</code> key.
                    </li>
                  </ul>
                </li>
              </ol>

              <div className="mt-5 border-l-2 border-amber-500 bg-amber-50/70 px-4 py-3 text-[12.5px] leading-relaxed text-amber-900">
                <strong>Fallback note:</strong> If the download returns 404 or a blank page, confirm
                that <code>frontend/public/downloads/relay-otp.apk</code> has been placed and
                deployed (or host the APK in GitHub Releases / object storage and update the link).
              </div>
            </section>

            <section id="send" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#0F766E]">POST</span>
                <code className="font-mono text-sm font-semibold text-[#111111]">
                  /api/v1/otp/send
                </code>
              </div>
              <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-[#111111]">
                Send code
              </h2>
              <p className="mt-2 text-[14.5px] leading-[1.7] text-[#52525B]">
                Generates a 6-digit code, saves its hash in Redis, and dispatches a{' '}
                <code>SEND_SMS</code> frame to an online Android relay. Returns{' '}
                <code>202 Accepted</code>.
              </p>
              <div className="mt-5 overflow-x-auto rounded-md border border-[#E4E4E7]">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11.5px] font-medium text-[#71717A]">
                    <tr>
                      <th className="px-4 py-2">Param</th>
                      <th className="px-4 py-2">Type</th>
                      <th className="px-4 py-2">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7]">
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs text-[#111111]">phone *</td>
                      <td className="px-4 py-2 font-mono text-xs text-[#71717A]">string</td>
                      <td className="px-4 py-2 text-[#52525B]">E.164 recipient (e.g. +919876543210).</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs text-[#111111]">ttlSeconds</td>
                      <td className="px-4 py-2 font-mono text-xs text-[#71717A]">number</td>
                      <td className="px-4 py-2 text-[#52525B]">30–900 seconds. Default 300.</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs text-[#111111]">template</td>
                      <td className="px-4 py-2 font-mono text-xs text-[#71717A]">string</td>
                      <td className="px-4 py-2 text-[#52525B]">
                        Defaults to <code>{DEFAULT_OTP_TEMPLATE}</code>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section id="verify" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#0F766E]">POST</span>
                <code className="font-mono text-sm font-semibold text-[#111111]">
                  /api/v1/otp/verify
                </code>
              </div>
              <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-[#111111]">
                Verify code
              </h2>
              <p className="mt-2 text-[14.5px] leading-[1.7] text-[#52525B]">
                Compares the submitted code with <code>crypto.timingSafeEqual</code>. Valid codes
                are deleted immediately from Redis. Exceeding 5 failed attempts returns{' '}
                <code>429</code>.
              </p>
            </section>

            <section id="status" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-sky-700">GET</span>
                <code className="font-mono text-sm font-semibold text-[#111111]">
                  /api/v1/otp/status
                </code>
              </div>
              <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-[#111111]">
                Check status
              </h2>
              <p className="mt-2 text-[14.5px] leading-[1.7] text-[#52525B]">
                Pass <code>?phone=...</code> URL-encoded to read <code>requestId</code>,{' '}
                <code>status</code>, <code>attempts</code>, and <code>expiresInSeconds</code>, or{' '}
                <code>404</code> if expired or missing.
              </p>
            </section>

            <section id="templates" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#111111]">
                Custom Templates
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                The recommended carrier-safe default message is:
              </p>
              <p className="mt-3 rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 py-2.5 font-mono text-xs text-[#111111]">
                {DEFAULT_OTP_TEMPLATE}
              </p>
              <div className="mt-5 overflow-x-auto rounded-md border border-[#E4E4E7]">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11.5px] font-medium text-[#71717A]">
                    <tr>
                      <th className="px-4 py-2">Token</th>
                      <th className="px-4 py-2">Role</th>
                      <th className="px-4 py-2">Output</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7]">
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs font-medium text-[#0F766E]">
                        {'{{otp}}'}
                      </td>
                      <td className="px-4 py-2 text-[#111111]">Primary (required)</td>
                      <td className="px-4 py-2 text-[#52525B]">Generated 6-digit code.</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs text-[#52525B]">{'{{code}}'}</td>
                      <td className="px-4 py-2 text-[#71717A]">Legacy alias</td>
                      <td className="px-4 py-2 text-[#52525B]">Same 6-digit code.</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-mono text-xs text-[#52525B]">
                        {'{{minutes}}'}
                      </td>
                      <td className="px-4 py-2 text-[#71717A]">Expiry</td>
                      <td className="px-4 py-2 text-[#52525B]">
                        <code>Math.ceil(ttlSeconds / 60)</code>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="mt-5 border-l-2 border-[#18181B] bg-[#FAFAFA] px-4 py-3 text-[13px] leading-relaxed text-[#52525B]">
                <strong className="text-[#111111]">Carrier filtering tip:</strong> Avoid spam-prone
                words such as &ldquo;OTP&rdquo;, &ldquo;verification&rdquo;, links, or excessive
                punctuation in personal-SIM templates. Keep wording short and plain (e.g.{' '}
                <code>{DEFAULT_OTP_TEMPLATE}</code>). If both <code>{'{{otp}}'}</code> and{' '}
                <code>{'{{code}}'}</code> are omitted, the backend appends the code automatically.
              </div>
            </section>

            <section id="errors" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#111111]">
                Error Codes
              </h2>
              <div className="mt-5 overflow-x-auto rounded-md border border-[#E4E4E7]">
                <table className="w-full min-w-[420px] border-collapse text-left text-[13px]">
                  <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11.5px] font-medium text-[#71717A]">
                    <tr>
                      <th className="px-4 py-2">Status</th>
                      <th className="px-4 py-2">Name</th>
                      <th className="px-4 py-2">Cause</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7]">
                    {ERROR_ROWS.map((row) => (
                      <tr key={row.code}>
                        <td className="px-4 py-2 font-mono text-xs font-semibold tabular-nums text-[#111111]">
                          {row.code}
                        </td>
                        <td className="px-4 py-2 font-medium text-[#111111]">{row.name}</td>
                        <td className="px-4 py-2 text-[#52525B]">{row.cause}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section id="websocket" className="scroll-mt-20 border-t border-[#E4E4E7] pb-16 pt-10">
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#111111]">
                WebSocket Protocol
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Android relays connect over TLS to{' '}
                <code className="break-all">{PROD_WS_URL}?key=&lt;DEVICE_KEY&gt;</code>. Opening a
                newer socket for the same device closes the previous connection with code{' '}
                <code>4001</code>. Pings fire every 30 seconds.
              </p>
            </section>
          </article>
        </main>

        {/* Right Sticky Code Rail */}
        <aside className="min-w-0 border-t border-[#1E232A] bg-[#0B0D10] text-zinc-100 lg:border-l lg:border-t-0">
          <div className="sticky top-14 flex flex-col gap-4 p-5 lg:h-[calc(100vh-3.5rem)] lg:overflow-y-auto">
            <p className="truncate font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              {currentSnippet.title}
            </p>

            <div className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-[#101318]">
              <div className="flex h-9 items-center justify-between border-b border-white/10 px-3">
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
                      className={`relative flex h-full items-center text-[11.5px] font-medium transition ${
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
                  className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11px] text-zinc-400 transition hover:bg-white/10 hover:text-white"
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
              <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-[11.5px] leading-[1.65] text-zinc-200">
                <code className="break-words">{currentSnippet[lang]}</code>
              </pre>
            </div>

            <div className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-[#080A0D]">
              <div className="flex h-9 items-center justify-between border-b border-white/10 px-3">
                <span className="truncate font-mono text-[11px] text-zinc-400">
                  {currentSnippet.responseStatus}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('res', currentSnippet.response)}
                  className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11px] text-zinc-400 transition hover:bg-white/10 hover:text-white"
                >
                  {copiedKey === 'res' ? (
                    <Check className="h-3 w-3 text-teal-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>{copiedKey === 'res' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-[11.5px] leading-[1.65] text-zinc-300">
                <code className="break-words">{currentSnippet.response}</code>
              </pre>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
