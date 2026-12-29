import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, Copy, Download, Menu, X } from 'lucide-react';
import BrandMark from '../components/BrandMark';
import { DISPLAY_API_BASE } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_OTP_TEMPLATE } from '../utils/format';

const PROD_WS_URL = 'wss://relay-otp.onrender.com/ws/sms-device';

const LANGUAGES = [
  { id: 'node', label: 'Node.js', ext: 'js' },
  { id: 'python', label: 'Python', ext: 'py' },
  { id: 'java', label: 'Java', ext: 'java' },
  { id: 'go', label: 'Go', ext: 'go' },
  { id: 'curl', label: 'cURL', ext: 'bash' },
];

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
    group: 'Guides',
    items: [
      { id: 'android-relay-apk', label: 'Android Relay APK' },
      { id: 'templates', label: 'Custom Templates' },
      { id: 'errors', label: 'Error Codes' },
      { id: 'websocket', label: 'WebSocket Protocol' },
    ],
  },
  {
    group: 'Endpoints',
    items: [
      { id: 'endpoint-relay-status', label: 'Relay status', method: 'GET' },
      { id: 'endpoint-send', label: 'Send code', method: 'POST' },
      { id: 'endpoint-verify', label: 'Verify code', method: 'POST' },
      { id: 'endpoint-status', label: 'Check status', method: 'GET' },
    ],
  },
];

const ALL_IDS = DOC_NAV.flatMap((g) => g.items.map((i) => i.id));

const ERROR_ROWS = [
  { code: '400', name: 'Bad Request', cause: 'Missing/invalid input, expired code, or incorrect code.' },
  { code: '401', name: 'Unauthorized', cause: 'Missing, invalid, or revoked rly_live_... API key or session cookie.' },
  { code: '403', name: 'Forbidden', cause: 'Associated project is inactive or inaccessible.' },
  { code: '404', name: 'Not Found', cause: 'No active code for phone on /status, or project/device missing.' },
  { code: '409', name: 'Conflict', cause: 'No online Android relay when generating a project API key.' },
  { code: '429', name: 'Too Many Requests', cause: 'Exceeded 5 failed verification attempts for the current code.' },
  { code: '503', name: 'Service Unavailable', cause: 'No open Android relay WebSocket socket available on /send.' },
];

function buildSnippets(base) {
  return {
    relayStatus: {
      curl: `curl "${base}/api/v1/otp/relay-status" \\
  -H "x-api-key: rly_live_••••••••••••"`,
      node: `const res = await fetch('${base}/api/v1/otp/relay-status', {
  headers: { 'x-api-key': process.env.RELAY_API_KEY },
});
const data = await res.json();
console.log(data);`,
      python: `import os, requests

res = requests.get(
    "${base}/api/v1/otp/relay-status",
    headers={"x-api-key": os.environ["RELAY_API_KEY"]},
)
print(res.json())`,
      java: `HttpClient client = HttpClient.newHttpClient();
HttpRequest req = HttpRequest.newBuilder()
    .uri(URI.create("${base}/api/v1/otp/relay-status"))
    .header("x-api-key", System.getenv("RELAY_API_KEY"))
    .GET()
    .build();
HttpResponse<String> res = client.send(req, HttpResponse.BodyHandlers.ofString());
System.out.println(res.body());`,
      go: `req, _ := http.NewRequest("GET", "${base}/api/v1/otp/relay-status", nil)
req.Header.Set("x-api-key", os.Getenv("RELAY_API_KEY"))
res, _ := http.DefaultClient.Do(req)
defer res.Body.Close()
body, _ := io.ReadAll(res.Body)
fmt.Println(string(body))`,
    },
    send: {
      curl: `curl -X POST "${base}/api/v1/otp/send" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: rly_live_••••••••••••" \\
  -d '{
    "phone": "+91XXXXXXXXXX",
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
    phone: '+91XXXXXXXXXX',
    ttlSeconds: 300,
    template: '${DEFAULT_OTP_TEMPLATE}',
  }),
});
const data = await res.json();
console.log(data);`,
      python: `import os, requests

res = requests.post(
    "${base}/api/v1/otp/send",
    headers={
        "Content-Type": "application/json",
        "x-api-key": os.environ["RELAY_API_KEY"],
    },
    json={
        "phone": "+91XXXXXXXXXX",
        "ttlSeconds": 300,
        "template": "${DEFAULT_OTP_TEMPLATE}",
    },
)
print(res.status_code, res.json())`,
      java: `String json = """
    {
      "phone": "+91XXXXXXXXXX",
      "ttlSeconds": 300,
      "template": "${DEFAULT_OTP_TEMPLATE}"
    }
    """;
HttpClient client = HttpClient.newHttpClient();
HttpRequest req = HttpRequest.newBuilder()
    .uri(URI.create("${base}/api/v1/otp/send"))
    .header("Content-Type", "application/json")
    .header("x-api-key", System.getenv("RELAY_API_KEY"))
    .POST(HttpRequest.BodyPublishers.ofString(json))
    .build();
HttpResponse<String> res = client.send(req, HttpResponse.BodyHandlers.ofString());
System.out.println(res.body());`,
      go: `payload := []byte(\`{"phone":"+91XXXXXXXXXX","ttlSeconds":300,"template":"${DEFAULT_OTP_TEMPLATE}"}\`)
req, _ := http.NewRequest("POST", "${base}/api/v1/otp/send", bytes.NewBuffer(payload))
req.Header.Set("Content-Type", "application/json")
req.Header.Set("x-api-key", os.Getenv("RELAY_API_KEY"))
res, _ := http.DefaultClient.Do(req)
defer res.Body.Close()
body, _ := io.ReadAll(res.Body)
fmt.Println(string(body))`,
    },
    verify: {
      curl: `curl -X POST "${base}/api/v1/otp/verify" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: rly_live_••••••••••••" \\
  -d '{
    "phone": "+91XXXXXXXXXX",
    "otp": "482910"
  }'`,
      node: `const res = await fetch('${base}/api/v1/otp/verify', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': process.env.RELAY_API_KEY,
  },
  body: JSON.stringify({
    phone: '+91XXXXXXXXXX',
    otp: '482910',
  }),
});
const data = await res.json();
console.log(data);`,
      python: `import os, requests

res = requests.post(
    "${base}/api/v1/otp/verify",
    headers={
        "Content-Type": "application/json",
        "x-api-key": os.environ["RELAY_API_KEY"],
    },
    json={"phone": "+91XXXXXXXXXX", "otp": "482910"},
)
print(res.json())`,
      java: `String json = "{\\"phone\\":\\"+91XXXXXXXXXX\\",\\"otp\\":\\"482910\\"}";
HttpClient client = HttpClient.newHttpClient();
HttpRequest req = HttpRequest.newBuilder()
    .uri(URI.create("${base}/api/v1/otp/verify"))
    .header("Content-Type", "application/json")
    .header("x-api-key", System.getenv("RELAY_API_KEY"))
    .POST(HttpRequest.BodyPublishers.ofString(json))
    .build();
HttpResponse<String> res = client.send(req, HttpResponse.BodyHandlers.ofString());
System.out.println(res.body());`,
      go: `payload := []byte(\`{"phone":"+91XXXXXXXXXX","otp":"482910"}\`)
req, _ := http.NewRequest("POST", "${base}/api/v1/otp/verify", bytes.NewBuffer(payload))
req.Header.Set("Content-Type", "application/json")
req.Header.Set("x-api-key", os.Getenv("RELAY_API_KEY"))
res, _ := http.DefaultClient.Do(req)
defer res.Body.Close()
body, _ := io.ReadAll(res.Body)
fmt.Println(string(body))`,
    },
    status: {
      curl: `curl "${base}/api/v1/otp/status?phone=%2B91XXXXXXXXXX" \\
  -H "x-api-key: rly_live_••••••••••••"`,
      node: `const phone = encodeURIComponent('+91XXXXXXXXXX');
const res = await fetch(\`${base}/api/v1/otp/status?phone=\${phone}\`, {
  headers: { 'x-api-key': process.env.RELAY_API_KEY },
});
const data = await res.json();
console.log(data);`,
      python: `import os, requests

res = requests.get(
    "${base}/api/v1/otp/status",
    params={"phone": "+91XXXXXXXXXX"},
    headers={"x-api-key": os.environ["RELAY_API_KEY"]},
)
print(res.json())`,
      java: `HttpClient client = HttpClient.newHttpClient();
HttpRequest req = HttpRequest.newBuilder()
    .uri(URI.create("${base}/api/v1/otp/status?phone=%2B91XXXXXXXXXX"))
    .header("x-api-key", System.getenv("RELAY_API_KEY"))
    .GET()
    .build();
HttpResponse<String> res = client.send(req, HttpResponse.BodyHandlers.ofString());
System.out.println(res.body());`,
      go: `req, _ := http.NewRequest("GET", "${base}/api/v1/otp/status?phone=%2B91XXXXXXXXXX", nil)
req.Header.Set("x-api-key", os.Getenv("RELAY_API_KEY"))
res, _ := http.DefaultClient.Do(req)
defer res.Body.Close()
body, _ := io.ReadAll(res.Body)
fmt.Println(string(body))`,
    },
  };
}

function DarkCodeBlock({ label, code, language, onLanguageChange }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="my-4 min-w-0 max-w-full overflow-hidden rounded-lg border border-[#1E232A] bg-[#0B0D10] text-zinc-100">
      <div className="flex h-10 items-center justify-between gap-2 border-b border-white/10 bg-[#12151B] px-3.5">
        <span className="truncate font-mono text-[11.5px] text-zinc-400">{label}</span>

        <div className="flex shrink-0 items-center gap-2">
          {language && onLanguageChange && (
            <div className="relative">
              <select
                value={language}
                onChange={(e) => onLanguageChange(e.target.value)}
                aria-label="Select code language"
                className="appearance-none rounded-md border border-white/15 bg-[#1B1F27] py-1 pl-2.5 pr-7 font-mono text-[11px] font-medium text-zinc-100 outline-none transition hover:border-white/25 focus:border-teal-400"
              >
                {LANGUAGES.map((item) => (
                  <option key={item.id} value={item.id} className="bg-[#111318] text-zinc-100">
                    {item.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-zinc-400" />
            </div>
          )}

          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
          >
            {copied ? <Check className="h-3 w-3 text-teal-400" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words px-4 py-3.5 font-mono text-[12px] leading-[1.65] text-zinc-200">
        <code className="break-words">{code}</code>
      </pre>
    </div>
  );
}

export default function Docs() {
  const { user } = useAuth();
  const [activeId, setActiveId] = useState('overview');
  const [lang, setLang] = useState('node');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const base = DISPLAY_API_BASE;
  const snippets = buildSnippets(base);
  const currentLangMeta = LANGUAGES.find((l) => l.id === lang) || LANGUAGES[0];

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
      { rootMargin: '-88px 0px -65% 0px', threshold: 0.01 }
    );

    ALL_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="rounded-md border border-[#E4E4E7] p-1.5 text-[#52525B] lg:hidden"
              aria-label="Toggle docs navigation"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <Link to="/">
              <BrandMark size="sm" />
            </Link>
            <span className="h-4 w-px bg-[#E4E4E7]" />
            <span className="text-[13px] font-medium text-[#71717A]">Documentation</span>
          </div>

          <div className="flex items-center gap-3 text-[13px] font-medium">
            <div className="relative hidden sm:block">
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                aria-label="Documentation code language"
                className="appearance-none rounded-md border border-[#E4E4E7] bg-[#FAFAFA] py-1.5 pl-2.5 pr-7 font-mono text-[11.5px] font-medium text-[#111111] outline-none transition hover:border-[#D4D4D8] focus:border-[#0F766E]"
              >
                {LANGUAGES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
            </div>

            <Link to="/" className="hidden text-[#52525B] hover:text-[#111111] md:inline">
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
              <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                {group.group}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={() => {
                        setActiveId(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`flex items-center justify-between rounded px-2 py-1.5 text-[13px] ${
                        activeId === item.id
                          ? 'bg-[#F4F4F5] font-medium text-[#0F766E]'
                          : 'text-[#52525B]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {item.method && (
                        <span className="font-mono text-[10px] text-[#71717A]">{item.method}</span>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <div className="mx-auto grid max-w-[1280px] lg:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="hidden border-r border-[#E4E4E7] lg:block">
          <nav className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto px-5 py-8">
            {DOC_NAV.map((group) => (
              <div key={group.group} className="mb-6 last:mb-0">
                <p className="mb-1.5 px-2 text-[10.5px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  {group.group}
                </p>
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = activeId === item.id;
                    return (
                      <li key={item.id}>
                        <a
                          href={`#${item.id}`}
                          onClick={() => setActiveId(item.id)}
                          className={`flex items-center justify-between border-l-2 px-2.5 py-1.5 text-[13px] transition ${
                            active
                              ? 'border-[#0F766E] font-medium text-[#111111]'
                              : 'border-transparent text-[#52525B] hover:border-[#D4D4D8] hover:text-[#111111]'
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                          {item.method && (
                            <span
                              className={`font-mono text-[10px] font-semibold ${
                                item.method === 'GET' ? 'text-sky-700' : 'text-[#0F766E]'
                              }`}
                            >
                              {item.method}
                            </span>
                          )}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 px-5 py-10 sm:px-10 lg:px-14 lg:py-12">
          <article className="max-w-[740px] space-y-14">
            <section id="overview" className="scroll-mt-20">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#0F766E]">
                API &amp; Setup Guide
              </p>
              <h1 className="mt-2 text-[2rem] font-semibold leading-tight tracking-[-0.03em] text-[#111111]">
                Relay-Otp Documentation
              </h1>
              <p className="mt-4 text-[15px] leading-[1.7] text-[#52525B]">
                Relay-Otp routes one-time SMS login codes through your own paired Android SIM over
                a persistent WebSocket. The HTTP API handles code generation, Redis TTL expiry,
                timing-safe verification, and attempt rate limiting.
              </p>
              <dl className="mt-6 grid divide-y divide-[#E4E4E7] border-y border-[#E4E4E7] text-[13px] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <div className="py-3 sm:pr-6">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA]">
                    API Base URL
                  </dt>
                  <dd className="mt-1 break-all font-mono text-xs text-[#111111]">{base}</dd>
                </div>
                <div className="py-3 sm:pl-6">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA]">
                    Production Relay Socket
                  </dt>
                  <dd className="mt-1 break-all font-mono text-xs text-[#111111]">{PROD_WS_URL}</dd>
                </div>
              </dl>
            </section>

            <section id="architecture" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#111111]">
                Architecture
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                When your backend calls <code>POST /api/v1/otp/send</code>, Relay-Otp hashes the
                generated code with HMAC-SHA256, stores only the digest in Redis with a TTL, and
                pushes a <code>SEND_SMS</code> command over WebSocket to your online Android device.
              </p>
              <div className="my-4 border-l-2 border-[#0F766E] bg-[#0B0D10] px-4 py-3 font-mono text-xs leading-relaxed text-zinc-200">
                Your App → POST /api/v1/otp/send → Express + Redis → {PROD_WS_URL} → Android SIM →
                Recipient
              </div>
            </section>

            <section id="auth" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#111111]">
                Auth &amp; Keys
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Console login uses Google OAuth exclusively with an <code>httpOnly</code> session
                cookie. All gateway endpoints under <code>/api/v1/otp/*</code> authenticate with a
                project-scoped API key passed in the <code>x-api-key</code> header.
              </p>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-[14px] leading-[1.65] text-[#52525B]">
                <li>
                  Keys use the prefix <code>rly_live_</code> and are shown only once on creation.
                </li>
                <li>
                  Projects and Devices are separate flows. Generate or revoke keys inside{' '}
                  <code>/projects/:projectId</code>.
                </li>
                <li>
                  Key generation requires at least one online Android relay device (returns{' '}
                  <code>409</code> otherwise).
                </li>
              </ul>
            </section>

            <section id="pairing" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#111111]">
                Device Pairing &amp; QR
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Create a device under <strong>Devices</strong> to receive a one-time pairing QR
                code. As soon as your phone connects and authenticates over WebSocket, the console
                closes the QR view and switches to a <strong>Connected</strong> confirmation state.
              </p>
              <div className="mt-4 overflow-x-auto rounded-md border border-[#E4E4E7]">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs font-medium text-[#71717A]">
                    <tr>
                      <th className="px-4 py-2">Field</th>
                      <th className="px-4 py-2">Type</th>
                      <th className="px-4 py-2">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7]">
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#111111]">v</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#71717A]">number</td>
                      <td className="px-4 py-2.5 text-[#52525B]">QR payload version (1).</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#111111]">wsUrl</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#71717A]">string</td>
                      <td className="break-all px-4 py-2.5 font-mono text-xs text-[#111111]">
                        {PROD_WS_URL}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#111111]">key</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#71717A]">string</td>
                      <td className="px-4 py-2.5 text-[#52525B]">
                        One-time device key (<code>rly_dev_...</code>).
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <DarkCodeBlock
                label="QR payload (JSON)"
                code={`{
  "v": 1,
  "wsUrl": "${PROD_WS_URL}",
  "key": "rly_dev_••••••••••••••••"
}`}
              />
            </section>

            <section id="android-relay-apk" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#111111]">
                Android Relay APK
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Install the Relay-Otp companion app on an Android phone with an active SIM plan so
                messages can be relayed directly from your device.
              </p>

              <div className="mt-5">
                <a
                  href="/downloads/relay-otp.apk"
                  download="relay-otp.apk"
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-[#18181B] px-4 text-xs font-medium text-white transition hover:bg-[#27272A]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download APK</span>
                </a>
              </div>

              <ol className="mt-5 list-decimal space-y-2.5 pl-5 text-[14px] leading-[1.65] text-[#52525B]">
                <li>
                  Download and install the APK on your Android phone (allow installing unknown apps
                  if prompted).
                </li>
                <li>
                  Grant <strong>SMS</strong> and <strong>Network</strong> permissions, and disable
                  battery restrictions so the background relay stays online.
                </li>
                <li>
                  Pair using <strong>Scan QR</strong> (live camera), <strong>Upload QR</strong>{' '}
                  (gallery image saved from the pairing modal), or <strong>Manual</strong>{' '}
                  fallback (<code>{PROD_WS_URL}</code> + your one-time <code>rly_dev_...</code>{' '}
                  key).
                </li>
              </ol>
            </section>

            <section id="templates" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#111111]">
                Custom Templates
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Use plain, carrier-safe wording so personal SIM messages are not flagged as bulk
                spam. The default template is:
              </p>
              <DarkCodeBlock label="Default SMS template" code={DEFAULT_OTP_TEMPLATE} />
              <div className="mt-4 overflow-x-auto rounded-md border border-[#E4E4E7]">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs font-medium text-[#71717A]">
                    <tr>
                      <th className="px-4 py-2">Token</th>
                      <th className="px-4 py-2">Status</th>
                      <th className="px-4 py-2">Output</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7]">
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[#0F766E]">
                        {'{{otp}}'}
                      </td>
                      <td className="px-4 py-2.5 text-[#111111]">Primary</td>
                      <td className="px-4 py-2.5 text-[#52525B]">Generated 6-digit code.</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#52525B]">{'{{code}}'}</td>
                      <td className="px-4 py-2.5 text-[#71717A]">Legacy alias</td>
                      <td className="px-4 py-2.5 text-[#52525B]">Same 6-digit code.</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#52525B]">
                        {'{{minutes}}'}
                      </td>
                      <td className="px-4 py-2.5 text-[#71717A]">Expiry</td>
                      <td className="px-4 py-2.5 text-[#52525B]">
                        <code>Math.ceil(ttlSeconds / 60)</code>.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-[13.5px] leading-relaxed text-[#71717A]">
                If a template omits both <code>{'{{otp}}'}</code> and <code>{'{{code}}'}</code>,
                the backend appends the generated code automatically.
              </p>
            </section>

            <section id="errors" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#111111]">
                Error Codes
              </h2>
              <div className="mt-4 overflow-x-auto rounded-md border border-[#E4E4E7]">
                <table className="w-full min-w-[440px] border-collapse text-left text-[13px]">
                  <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs font-medium text-[#71717A]">
                    <tr>
                      <th className="px-4 py-2">Status</th>
                      <th className="px-4 py-2">Meaning</th>
                      <th className="px-4 py-2">Cause</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7]">
                    {ERROR_ROWS.map((row) => (
                      <tr key={row.code}>
                        <td className="px-4 py-2.5 font-mono text-xs font-semibold tabular-nums text-[#111111]">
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

            <section id="websocket" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#111111]">
                WebSocket Protocol
              </h2>
              <p className="mt-3 text-[14.5px] leading-[1.7] text-[#52525B]">
                Android clients authenticate during upgrade via{' '}
                <code className="break-all">{PROD_WS_URL}?key=&lt;DEVICE_KEY&gt;</code>. Heartbeat
                pings run every 30 seconds; a newer socket replaces any older socket for the same
                device with close code <code>4001</code>.
              </p>
              <DarkCodeBlock
                label="Server → Device (SEND_SMS)"
                code={`{
  "type": "SEND_SMS",
  "requestId": "otp_9f42c7e1a803b112",
  "phone": "+91XXXXXXXXXX",
  "message": "Your code is 482910. Valid for 5 min.",
  "deviceId": "676f12ab34cd56ef78901234"
}`}
              />
            </section>

            {/* Endpoints */}
            <section
              id="endpoint-relay-status"
              className="scroll-mt-20 border-t border-[#E4E4E7] pt-10"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-sky-700">GET</span>
                <code className="font-mono text-sm font-semibold text-[#111111]">
                  /api/v1/otp/relay-status
                </code>
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-[#111111]">
                Check Relay Connectivity
              </h2>
              <p className="mt-2 text-[14.5px] leading-[1.7] text-[#52525B]">
                Returns whether at least one Android relay device is currently online for the
                account owning the supplied <code>x-api-key</code>. Works even when zero devices are
                online (never leaks key hashes or raw tokens).
              </p>
              <DarkCodeBlock
                label={`Request (${currentLangMeta.label})`}
                language={lang}
                onLanguageChange={setLang}
                code={snippets.relayStatus[lang]}
              />
              <DarkCodeBlock
                label="Response · 200 OK"
                code={`{
  "online": true,
  "onlineCount": 1,
  "devices": [
    {
      "deviceId": "676f12ab34cd56ef78901234",
      "label": "redmik50i",
      "lastSeenAt": "2026-12-29T17:45:00.000Z",
      "isActive": true
    }
  ]
}`}
              />
            </section>

            <section id="endpoint-send" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#0F766E]">POST</span>
                <code className="font-mono text-sm font-semibold text-[#111111]">
                  /api/v1/otp/send
                </code>
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-[#111111]">
                Send code
              </h2>
              <p className="mt-2 text-[14.5px] leading-[1.7] text-[#52525B]">
                Generates a 6-digit code and dispatches it to an online Android relay device.
                Returns <code>202 Accepted</code>, or <code>503</code> if no relay socket is open.
              </p>
              <DarkCodeBlock
                label={`Request (${currentLangMeta.label})`}
                language={lang}
                onLanguageChange={setLang}
                code={snippets.send[lang]}
              />
              <DarkCodeBlock
                label="Response · 202 Accepted"
                code={`{
  "requestId": "otp_9f42c7e1a803b112",
  "expiresInSeconds": 300,
  "deviceId": "676f12ab34cd56ef78901234"
}`}
              />
            </section>

            <section id="endpoint-verify" className="scroll-mt-20 border-t border-[#E4E4E7] pt-10">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#0F766E]">POST</span>
                <code className="font-mono text-sm font-semibold text-[#111111]">
                  /api/v1/otp/verify
                </code>
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-[#111111]">
                Verify code
              </h2>
              <p className="mt-2 text-[14.5px] leading-[1.7] text-[#52525B]">
                Compares the submitted code with a timing-safe hash check and deletes the Redis
                entry upon success. Exceeding 5 attempts returns <code>429</code>.
              </p>
              <DarkCodeBlock
                label={`Request (${currentLangMeta.label})`}
                language={lang}
                onLanguageChange={setLang}
                code={snippets.verify[lang]}
              />
              <DarkCodeBlock
                label="Response · 200 OK"
                code={`{
  "valid": true,
  "requestId": "otp_9f42c7e1a803b112"
}`}
              />
            </section>

            <section
              id="endpoint-status"
              className="scroll-mt-20 border-t border-[#E4E4E7] pb-20 pt-10"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-sky-700">GET</span>
                <code className="font-mono text-sm font-semibold text-[#111111]">
                  /api/v1/otp/status
                </code>
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-[#111111]">
                Check status
              </h2>
              <p className="mt-2 text-[14.5px] leading-[1.7] text-[#52525B]">
                Reads the active code state, failed attempt count, and remaining TTL from Redis.
                Returns <code>404</code> if expired, verified, or never sent.
              </p>
              <DarkCodeBlock
                label={`Request (${currentLangMeta.label})`}
                language={lang}
                onLanguageChange={setLang}
                code={snippets.status[lang]}
              />
              <DarkCodeBlock
                label="Response · 200 OK"
                code={`{
  "requestId": "otp_9f42c7e1a803b112",
  "status": "DISPATCHED",
  "attempts": 0,
  "expiresInSeconds": 284
}`}
              />
            </section>
          </article>
        </main>
      </div>
    </div>
  );
}
