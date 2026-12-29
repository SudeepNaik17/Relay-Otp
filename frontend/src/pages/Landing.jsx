import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, Copy } from 'lucide-react';
import BrandMark from '../components/BrandMark';
import { DISPLAY_API_BASE } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_OTP_TEMPLATE } from '../utils/format';

const PREVIEW_TABS = {
  send: {
    id: 'send',
    label: 'POST /send',
    method: 'POST',
    path: '/api/v1/otp/send',
    status: '202 Accepted',
    request: `curl -X POST ${DISPLAY_API_BASE}/api/v1/otp/send \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: rly_live_••••••••••••" \\
  -d '{
    "phone": "+91XXXXXXXXXX",
    "ttlSeconds": 300,
    "template": "${DEFAULT_OTP_TEMPLATE}"
  }'`,
    response: `{
  "requestId": "otp_9f42c7e1a803b112",
  "expiresInSeconds": 300,
  "deviceId": "676f12ab34cd56ef78901234"
}`,
  },
  verify: {
    id: 'verify',
    label: 'POST /verify',
    method: 'POST',
    path: '/api/v1/otp/verify',
    status: '200 OK',
    request: `curl -X POST ${DISPLAY_API_BASE}/api/v1/otp/verify \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: rly_live_••••••••••••" \\
  -d '{
    "phone": "+91XXXXXXXXXX",
    "otp": "482910"
  }'`,
    response: `{
  "valid": true,
  "requestId": "otp_9f42c7e1a803b112"
}`,
  },
  status: {
    id: 'status',
    label: 'GET /status',
    method: 'GET',
    path: '/api/v1/otp/status?phone=+91XXXXXXXXXX',
    status: '200 OK',
    request: `curl "${DISPLAY_API_BASE}/api/v1/otp/status?phone=%2B91XXXXXXXXXX" \\
  -H "x-api-key: rly_live_••••••••••••"`,
    response: `{
  "requestId": "otp_9f42c7e1a803b112",
  "status": "DISPATCHED",
  "attempts": 0,
  "expiresInSeconds": 284
}`,
  },
};

const ARCH_STAGES = [
  { label: 'Client', sub: 'Your backend or app' },
  { label: 'POST /api/v1/otp/send', sub: 'x-api-key header', mono: true },
  { label: 'Express / Redis', sub: 'HMAC hash & TTL' },
  { label: '/ws/sms-device', sub: 'TLS WebSocket', mono: true },
  { label: 'Android SIM', sub: 'Native SMS delivery' },
];

const SPECS = [
  { item: 'Per-SMS platform markup', relay: '$0 (your SIM plan)', typical: '$0.0079 – $0.05+ / SMS' },
  { item: 'Code TTL window', relay: '30 – 900 seconds', typical: 'Fixed or tier-limited' },
  { item: 'Verify attempts', relay: '5 attempts per code (429)', typical: 'Varies by tier' },
  { item: 'Key & code hashing', relay: 'HMAC-SHA256 + timing-safe', typical: 'Provider-managed' },
  { item: 'Default template', relay: DEFAULT_OTP_TEMPLATE, typical: 'Pre-approval required' },
  { item: 'Console sign-in', relay: 'Google OAuth (httpOnly cookie)', typical: 'Password + SSO upsell' },
];

const FAQS = [
  {
    q: 'Why can’t I generate an API key before connecting a phone?',
    a: 'Key creation is gated until at least one paired Android relay is online, so live credentials are never issued without an open socket ready to send messages.',
  },
  {
    q: 'Which template token is required?',
    a: 'Use {{otp}} as the primary token to insert the 6-digit code. {{code}} is kept as a legacy alias, and {{minutes}} renders the rounded-up expiry window.',
  },
  {
    q: 'Why avoid words like "OTP" or "verification" in SMS templates?',
    a: 'Personal SIM carriers frequently flag or filter those terms as automated bulk traffic. Plain phrasing like "Your code is {{otp}}. Valid for {{minutes}} min." delivers more reliably.',
  },
  {
    q: 'How does the Android phone connect in production?',
    a: 'The APK opens a TLS WebSocket to wss://relay-otp.onrender.com/ws/sms-device?key=<DEVICE_KEY>. Pairing uses a scannable QR code so keys are never typed manually.',
  },
];

export default function Landing() {
  const { user } = useAuth();
  const [tab, setTab] = useState('send');
  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const active = PREVIEW_TABS[tab];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(active.request);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111111]">
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-[#FAFAFA]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-8">
            <Link to="/" aria-label="Relay-Otp home">
              <BrandMark />
            </Link>
            <nav className="hidden items-center gap-6 text-[13px] font-medium text-[#52525B] md:flex">
              <Link to="/docs" className="transition hover:text-[#111111]">
                Docs
              </Link>
              <a href="#limits" className="transition hover:text-[#111111]">
                Limits
              </a>
              <a href="#faq" className="transition hover:text-[#111111]">
                FAQ
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {user ? (
              <Link
                to="/overview"
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#18181B] px-3.5 text-[13px] font-medium text-white transition hover:bg-[#27272A]"
              >
                <span>Console</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-[13px] font-medium text-[#52525B] transition hover:text-[#111111]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-8 items-center rounded-md bg-[#18181B] px-3.5 text-[13px] font-medium text-white transition hover:bg-[#27272A]"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="border-b border-[#E4E4E7] bg-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="min-w-0 lg:col-span-6">
            <p className="font-mono text-xs font-medium text-[#0F766E]">
              SIM-backed SMS relay
            </p>
            <h1 className="mt-3 text-[2.2rem] font-semibold leading-[1.08] tracking-[-0.035em] text-[#111111] sm:text-[3rem]">
              Send login codes through your own SIM.
            </h1>
            <p className="mt-5 max-w-lg text-[15.5px] leading-[1.65] text-[#52525B]">
              A minimal HTTP API backed by Redis TTL storage and timing-safe checks—dispatching SMS
              directly over TLS WebSockets to a paired Android phone.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={user ? '/overview' : '/register'}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#18181B] px-5 text-sm font-medium text-white transition hover:bg-[#27272A]"
              >
                <span>{user ? 'Open console' : 'Continue with Google'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/docs"
                className="inline-flex h-10 items-center rounded-md border border-[#E4E4E7] bg-white px-5 text-sm font-medium text-[#111111] transition hover:bg-[#F4F4F5]"
              >
                Read the docs
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#E4E4E7] pt-5 text-xs text-[#71717A]">
              <span>Express 5 · MongoDB · Redis</span>
              <span className="font-mono">wss://relay-otp.onrender.com/ws/sms-device</span>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-[#1E232A] bg-[#0B0D10]">
              <div className="flex h-10 items-center justify-between border-b border-white/10 bg-[#101318] px-3.5">
                <div className="flex h-full items-center gap-4">
                  {Object.values(PREVIEW_TABS).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`relative flex h-full items-center font-mono text-[11.5px] transition ${
                        tab === item.id ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {item.label}
                      {tab === item.id && (
                        <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-teal-400" />
                      )}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-zinc-400 transition hover:bg-white/10 hover:text-white"
                >
                  {copied ? (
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

              <div className="p-4">
                <div className="mb-2 flex items-center gap-2 font-mono text-[11px] text-zinc-500">
                  <span className="text-teal-400">{active.method}</span>
                  <span className="truncate">{active.path}</span>
                </div>
                <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words font-mono text-[12px] leading-[1.65] text-zinc-200">
                  <code className="break-words">{active.request}</code>
                </pre>
              </div>

              <div className="border-t border-white/10 bg-[#080A0D] p-4">
                <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
                  <span className="text-zinc-500">Response</span>
                  <span className="text-teal-400">{active.status}</span>
                </div>
                <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words font-mono text-[12px] leading-[1.65] text-zinc-300">
                  <code className="break-words">{active.response}</code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[#E4E4E7] bg-[#FAFAFA]">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-[#111111]">
              Request flow
            </h2>
            <Link
              to="/docs#websocket"
              className="text-xs font-medium text-[#0F766E] hover:underline"
            >
              WebSocket protocol →
            </Link>
          </div>

          <div className="grid divide-y divide-[#E4E4E7] overflow-hidden rounded-lg border border-[#E4E4E7] bg-white md:grid-cols-5 md:divide-x md:divide-y-0">
            {ARCH_STAGES.map((stage, idx) => (
              <div key={stage.label} className="p-5">
                <span className="font-mono text-[11px] tabular-nums text-[#A1A1AA]">
                  0{idx + 1}
                </span>
                <p
                  className={`mt-3 font-semibold text-[#111111] ${
                    stage.mono ? 'font-mono text-[12px]' : 'text-[13.5px]'
                  }`}
                >
                  {stage.label}
                </p>
                <p className="mt-1 text-xs text-[#71717A]">{stage.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="limits" className="border-b border-[#E4E4E7] bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <div className="max-w-xl">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#111111]">
              Limits &amp; specifications
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
              Bring your own SIM plan. Built-in cryptographic and rate limits apply on every
              request.
            </p>
          </div>

          <div className="mt-8 overflow-x-auto rounded-lg border border-[#E4E4E7]">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs font-medium text-[#71717A]">
                  <th className="px-5 py-3">Specification</th>
                  <th className="px-5 py-3 text-[#111111]">Relay-Otp</th>
                  <th className="px-5 py-3">Typical SMS API</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7] bg-white">
                {SPECS.map((row) => (
                  <tr key={row.item}>
                    <td className="px-5 py-3.5 text-[13px] font-medium text-[#52525B]">
                      {row.item}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[12px] font-medium text-[#0F766E]">
                      {row.relay}
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-[#71717A]">{row.typical}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="faq" className="bg-[#FAFAFA]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#111111]">FAQ</h2>
              <p className="mt-2 text-sm text-[#52525B]">
                Answers on pairing, templates, and delivery.
              </p>
            </div>

            <div className="divide-y divide-[#E4E4E7] border-y border-[#E4E4E7] lg:col-span-8">
              {FAQS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? -1 : idx)}
                      aria-expanded={open}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left text-[14px] font-medium text-[#111111] transition hover:text-[#0F766E]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#71717A] transition-transform ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <p className="pb-5 pr-8 text-[13.5px] leading-[1.65] text-[#52525B]">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E4E4E7] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 sm:px-8">
          <BrandMark size="sm" />
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#71717A]">
            <Link to="/docs" className="hover:text-[#111111]">
              Docs
            </Link>
            <a href="#limits" className="hover:text-[#111111]">
              Limits
            </a>
            <Link to="/login" className="hover:text-[#111111]">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-[#111111]">
              Get started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
