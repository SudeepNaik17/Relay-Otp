import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  FolderKanban,
  KeyRound,
  MessageSquareText,
  Radio,
  Send,
  Server,
  ShieldCheck,
  Smartphone,
  Wifi,
} from 'lucide-react';
import CodeBlock from '../components/CodeBlock';
import { DISPLAY_API_BASE, getDisplayWsHost } from '../api/client';
import { useAuth } from '../context/AuthContext';

const ARCH_STEPS = [
  { icon: Send, label: 'Your App', detail: 'POST /api/v1/otp/send (x-api-key)' },
  { icon: Server, label: 'Relay-Otp Backend', detail: 'Validates key & stores OTP hash' },
  { icon: Wifi, label: 'WebSocket', detail: '/ws/sms-device?key=rly_dev_...' },
  { icon: Smartphone, label: 'Android Phone SIM', detail: 'Dispatches native SMS' },
  { icon: MessageSquareText, label: 'Recipient SMS', detail: 'Code delivered in seconds' },
];

const QUICKSTART_STEPS = [
  {
    step: '01',
    title: 'Create a Project',
    icon: FolderKanban,
    desc: 'Go to Projects and create a live project. Relay-Otp generates a unique slug for isolating your API keys and OTP traffic.',
  },
  {
    step: '02',
    title: 'Pair an Android Relay Device',
    icon: Smartphone,
    desc: 'Download the Android Relay APK, pair a device to receive your one-time rly_dev_... key, and connect via WebSocket (/ws/sms-device?key=<DEVICE_KEY>).',
  },
  {
    step: '03',
    title: 'Generate a Live API Key',
    icon: KeyRound,
    desc: 'Once at least one relay device shows Online, generate an rly_live_... API key. Keys are HMAC-SHA256 hashed and shown only once.',
  },
  {
    step: '04',
    title: 'Send & Verify Your First OTP',
    icon: ShieldCheck,
    desc: 'Call POST /api/v1/otp/send with your x-api-key header, then verify user-submitted codes with POST /api/v1/otp/verify.',
  },
];

const ERROR_CODES = [
  { code: '400', label: 'Bad Request', detail: 'Missing/invalid input, or expired / incorrect OTP.' },
  { code: '401', label: 'Unauthorized', detail: 'Missing, invalid, or revoked rly_live_... API key (or missing session cookie).' },
  { code: '403', label: 'Forbidden', detail: 'Project is inactive or missing for the supplied API key.' },
  { code: '404', label: 'Not Found', detail: 'OTP record expired/missing on status lookup, or device/project not found.' },
  { code: '409', label: 'Conflict', detail: 'No online Android relay device connected when generating an API key (or duplicate slug).' },
  { code: '429', label: 'Too Many Requests', detail: 'Maximum verification attempts exceeded (5 attempts per OTP).' },
  { code: '503', label: 'Service Unavailable', detail: 'No online Android relay WebSocket socket is currently open to dispatch SMS.' },
];

export default function Docs({ standalone = false }) {
  const { user } = useAuth();
  const base = DISPLAY_API_BASE;
  const wsHost = getDisplayWsHost();

  const sendCurl = `curl -X POST ${base}/api/v1/otp/send \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: rly_live_your_api_key" \\
  -d '{
    "phone": "+919876543210",
    "ttlSeconds": 300,
    "template": "Your OTP is {{otp}}. Valid for {{minutes}} min."
  }'`;

  const sendFetch = `const res = await fetch('${base}/api/v1/otp/send', {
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
const data = await res.json();
// 202 Accepted: { requestId, expiresInSeconds, deviceId }`;

  const verifyCurl = `curl -X POST ${base}/api/v1/otp/verify \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: rly_live_your_api_key" \\
  -d '{
    "phone": "+919876543210",
    "otp": "482910"
  }'`;

  const verifyFetch = `const res = await fetch('${base}/api/v1/otp/verify', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': process.env.RELAY_API_KEY,
  },
  body: JSON.stringify({ phone: '+919876543210', otp: '482910' }),
});
const data = await res.json();
// 200 OK:  { valid: true, requestId: "otp_..." }
// 400 Bad: { valid: false, error: "Invalid OTP" }
// 429 Max: { valid: false, error: "Max verification attempts exceeded" }`;

  const statusCurl = `curl -X GET "${base}/api/v1/otp/status?phone=%2B919876543210" \\
  -H "x-api-key: rly_live_your_api_key"`;

  const statusFetch = `const phone = encodeURIComponent('+919876543210');
const res = await fetch(\`${base}/api/v1/otp/status?phone=\${phone}\`, {
  headers: { 'x-api-key': process.env.RELAY_API_KEY },
});
const data = await res.json();
// 200 OK:  { requestId, status: "DISPATCHED", attempts: 0, expiresInSeconds: 287 }
// 404 Miss: { status: "EXPIRED_OR_MISSING" }`;

  const content = (
    <div className="space-y-10">
      {/* Header */}
      <div>
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          <BookOpen className="h-3.5 w-3.5" />
          <span>Documentation</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">
          Relay-Otp Developer Guide
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
          Send and verify one-time passcodes through your own paired Android phone SIM over a
          secure WebSocket relay—zero third-party SMS markups.
        </p>
      </div>

      {/* Architecture Flow */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-zinc-100">How It Works</h2>
        <p className="mt-1 text-xs text-zinc-400">
          End-to-end delivery flow from your backend to the recipient&apos;s SMS inbox.
        </p>
        <div className="mt-5 grid gap-3 lg:grid-cols-5">
          {ARCH_STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <div key={step.label} className="relative flex flex-col">
                <div className="flex h-full flex-col rounded-xl border border-zinc-800 bg-zinc-950 p-4">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-semibold text-zinc-100">{step.label}</p>
                  <p className="mt-1 font-mono text-[11px] leading-relaxed text-zinc-400">
                    {step.detail}
                  </p>
                </div>
                {i < ARCH_STEPS.length - 1 && (
                  <ArrowRight className="absolute -right-3 top-1/2 z-10 hidden h-4 w-4 -translate-y-1/2 text-emerald-400 lg:block" />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Quickstart */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-zinc-100">Quickstart (4 Steps)</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {QUICKSTART_STEPS.map(({ step, title, icon: Icon, desc }) => (
            <div key={step} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-950 text-emerald-400">
                  <Icon className="h-4 w-4" />
                </div>
                <span className="font-mono text-xs text-zinc-500">{step}</span>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-zinc-100">{title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Authentication */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-zinc-100">Authentication</h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          All OTP gateway endpoints under <code className="text-zinc-200">/api/v1/otp/*</code>{' '}
          authenticate using your project&apos;s live API key passed in the{' '}
          <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-emerald-300">x-api-key</code>{' '}
          header. Keys use the prefix{' '}
          <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">rly_live_...</code>,
          are HMAC-SHA256 hashed server-side, and are displayed only once upon creation.
        </p>
        <div className="mt-4">
          <CodeBlock
            title="HTTP Header"
            language="http"
            code={`x-api-key: rly_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`}
          />
        </div>
        <p className="mt-3 text-xs text-zinc-500">
          WebSocket relay connection:{' '}
          <code className="text-zinc-300">ws://{wsHost}/ws/sms-device?key=&lt;DEVICE_KEY&gt;</code>
        </p>
      </section>

      {/* API Reference */}
      <section className="space-y-6">
        <h2 className="text-xl font-semibold text-zinc-100">API Reference</h2>

        {/* Send OTP */}
        <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-md bg-emerald-500/15 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300">
              POST
            </span>
            <code className="font-mono text-sm font-semibold text-zinc-100">
              /api/v1/otp/send
            </code>
            <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
              202 Accepted
            </span>
          </div>
          <p className="text-sm text-zinc-400">
            Generates a 6-digit OTP, stores its HMAC-SHA256 hash in Redis for{' '}
            <code className="text-zinc-200">ttlSeconds</code> (30–900, default 300), and dispatches
            a <code className="text-zinc-200">SEND_SMS</code> command to your connected Android
            relay device.
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            <CodeBlock title="cURL" language="bash" code={sendCurl} />
            <CodeBlock title="JavaScript fetch" language="js" code={sendFetch} />
          </div>
          <CodeBlock
            title="Response · 202 Accepted"
            language="json"
            code={`{
  "requestId": "otp_9f42c7e1a803b112",
  "expiresInSeconds": 300,
  "deviceId": "676f12ab34cd56ef78901234"
}`}
          />
        </div>

        {/* Verify OTP */}
        <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-md bg-emerald-500/15 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300">
              POST
            </span>
            <code className="font-mono text-sm font-semibold text-zinc-100">
              /api/v1/otp/verify
            </code>
            <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
              200 / 400 / 429
            </span>
          </div>
          <p className="text-sm text-zinc-400">
            Compares the supplied OTP using a timing-safe hash check. Successful verification
            immediately deletes the code from Redis. Exceeding 5 attempts returns{' '}
            <code className="text-amber-300">429</code>.
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            <CodeBlock title="cURL" language="bash" code={verifyCurl} />
            <CodeBlock title="JavaScript fetch" language="js" code={verifyFetch} />
          </div>
        </div>

        {/* Check Status */}
        <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-md bg-sky-500/15 px-2.5 py-1 font-mono text-xs font-bold text-sky-300">
              GET
            </span>
            <code className="font-mono text-sm font-semibold text-zinc-100">
              /api/v1/otp/status?phone=+919876543210
            </code>
            <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
              200 / 404
            </span>
          </div>
          <p className="text-sm text-zinc-400">
            Returns the current dispatch status, failed verification attempts, and remaining TTL for
            an active OTP request.
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            <CodeBlock title="cURL" language="bash" code={statusCurl} />
            <CodeBlock title="JavaScript fetch" language="js" code={statusFetch} />
          </div>
        </div>
      </section>

      {/* Custom Message Templates */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-zinc-100">Custom Message Templates</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Pass an optional <code className="text-zinc-200">template</code> string in{' '}
          <code className="text-zinc-200">POST /api/v1/otp/send</code> using these placeholders:
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
            <code className="text-sm text-emerald-300">{'{{otp}}'}</code>
            <p className="mt-1 text-xs text-zinc-400">Replaced with the generated 6-digit OTP.</p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
            <code className="text-sm text-emerald-300">{'{{code}}'}</code>
            <p className="mt-1 text-xs text-zinc-400">Alias for <code>{'{{otp}}'}</code>.</p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
            <code className="text-sm text-emerald-300">{'{{minutes}}'}</code>
            <p className="mt-1 text-xs text-zinc-400">
              <code>Math.ceil(ttlSeconds / 60)</code>.
            </p>
          </div>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-zinc-400">
          <strong className="text-zinc-200">Fallback behavior:</strong> If your custom template
          omits both <code>{'{{otp}}'}</code> and <code>{'{{code}}'}</code>, Relay-Otp
          automatically appends <code>OTP: &lt;code&gt;</code> to the end of the SMS so the user
          always receives their code.
        </p>
      </section>

      {/* Error Codes Table */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-zinc-100">Error Codes</h2>
        <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/50">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/70 text-xs uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {ERROR_CODES.map((row) => (
                <tr key={row.code} className="hover:bg-zinc-900/60">
                  <td className="px-4 py-3">
                    <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-xs font-semibold text-amber-300">
                      {row.code}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-zinc-200">{row.label}</td>
                  <td className="px-4 py-3 text-xs text-zinc-400">{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );

  if (standalone) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100">
        <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link to={user ? '/overview' : '/login'} className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
                <Radio className="h-4 w-4" />
              </div>
              <span className="text-base font-bold tracking-tight">
                Relay<span className="text-emerald-400">-Otp</span>
              </span>
            </Link>

            <div className="flex items-center gap-2.5">
              {user ? (
                <Link
                  to="/overview"
                  className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
                  >
                    Get started
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">{content}</main>
      </div>
    );
  }

  return content;
}
