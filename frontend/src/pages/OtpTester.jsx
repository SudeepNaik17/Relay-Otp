import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Send,
  ShieldCheck,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { DISPLAY_API_BASE, otpApi } from '../api/client';
import CodeBlock from '../components/CodeBlock';
import { useToast } from '../context/ToastContext';
import { renderOtpPreview } from '../utils/format';

const DEFAULT_TEMPLATE = 'Your OTP is {{otp}}. Valid for {{minutes}} min.';

export default function OtpTester() {
  const toast = useToast();

  const [tab, setTab] = useState('send');
  const [apiKey, setApiKey] = useState('');
  const [phone, setPhone] = useState('+919876543210');

  // Send OTP state
  const [ttlSeconds, setTtlSeconds] = useState(300);
  const [template, setTemplate] = useState(DEFAULT_TEMPLATE);
  const [sendLoading, setSendLoading] = useState(false);
  const [sendResult, setSendResult] = useState(null);
  const [sendError, setSendError] = useState(null);

  // Verify OTP state
  const [otpCode, setOtpCode] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifyError, setVerifyError] = useState(null);

  // Status state
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusResult, setStatusResult] = useState(null);
  const [statusError, setStatusError] = useState(null);

  const smsPreview = useMemo(
    () => renderOtpPreview(template, ttlSeconds, '482910'),
    [template, ttlSeconds]
  );

  const sendCurl = useMemo(() => {
    const safeKey = apiKey.trim() || 'rly_live_your_api_key';
    const payload = JSON.stringify(
      { phone: phone.trim(), ttlSeconds: Number(ttlSeconds), template },
      null,
      2
    );
    return `curl -X POST ${DISPLAY_API_BASE}/api/v1/otp/send \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${safeKey}" \\
  -d '${payload}'`;
  }, [apiKey, phone, ttlSeconds, template]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      toast.warning('API key required', 'Paste an rly_live_... API key first.');
      return;
    }
    setSendLoading(true);
    setSendResult(null);
    setSendError(null);
    try {
      const data = await otpApi.send(apiKey, {
        phone: phone.trim(),
        ttlSeconds: Number(ttlSeconds),
        template,
      });
      setSendResult({ status: 202, data });
      toast.success('OTP dispatched (202)', `Request ID: ${data.requestId}`);
    } catch (err) {
      setSendError({ status: err.status, message: err.message, data: err.data });
      toast.error(err, 'Send OTP failed');
    } finally {
      setSendLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      toast.warning('API key required', 'Paste an rly_live_... API key first.');
      return;
    }
    setVerifyLoading(true);
    setVerifyResult(null);
    setVerifyError(null);
    try {
      const data = await otpApi.verify(apiKey, {
        phone: phone.trim(),
        otp: otpCode.trim(),
      });
      setVerifyResult({ status: 200, data });
      toast.success('OTP verified', 'valid: true');
    } catch (err) {
      setVerifyError({ status: err.status, message: err.message, data: err.data });
      toast.error(err, err.status === 429 ? 'Attempt limit reached' : 'Verification failed');
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleCheckStatus = async (e) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      toast.warning('API key required', 'Paste an rly_live_... API key first.');
      return;
    }
    setStatusLoading(true);
    setStatusResult(null);
    setStatusError(null);
    try {
      const data = await otpApi.status(apiKey, phone.trim());
      setStatusResult({ status: 200, data });
      toast.success('Status retrieved', `Status: ${data.status}`);
    } catch (err) {
      setStatusError({ status: err.status, message: err.message, data: err.data });
      toast.error(err, 'Status lookup failed');
    } finally {
      setStatusLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
          Live Playground
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100">OTP Tester</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Call <code>/api/v1/otp/*</code> directly using your <code>rly_live_...</code> key in the{' '}
          <code>x-api-key</code> header.
        </p>
      </div>

      {/* Shared API Key & Phone Bar */}
      <div className="grid gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 md:grid-cols-2">
        <div>
          <label
            htmlFor="tester-api-key"
            className="mb-1.5 block text-xs font-medium text-zinc-300"
          >
            x-api-key <span className="font-mono text-zinc-500">(rly_live_...)</span>
          </label>
          <input
            id="tester-api-key"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="rly_live_..."
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-xs text-emerald-300 placeholder-zinc-600 outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label
            htmlFor="tester-phone"
            className="mb-1.5 block text-xs font-medium text-zinc-300"
          >
            Recipient Phone <span className="font-mono text-zinc-500">(E.164)</span>
          </label>
          <input
            id="tester-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+919876543210"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-xs text-zinc-100 placeholder-zinc-600 outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900/80 p-1">
        {[
          { id: 'send', label: 'Send OTP', icon: Send },
          { id: 'verify', label: 'Verify OTP', icon: ShieldCheck },
          { id: 'status', label: 'Check Status', icon: Activity },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === id
                ? 'bg-emerald-500 text-zinc-950 shadow'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Send OTP Tab */}
      {tab === 'send' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSend}
            className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6"
          >
            <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-300">
                POST
              </span>
              <span>/api/v1/otp/send</span>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor="tester-ttl" className="font-medium text-zinc-300">
                  TTL Seconds
                </label>
                <span className="font-mono text-emerald-300">
                  {ttlSeconds}s (~{Math.ceil(ttlSeconds / 60)} min)
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="tester-ttl"
                  type="range"
                  min={30}
                  max={900}
                  step={30}
                  value={ttlSeconds}
                  onChange={(e) => setTtlSeconds(Number(e.target.value))}
                  className="flex-1 accent-emerald-500"
                />
                <input
                  type="number"
                  min={30}
                  max={900}
                  value={ttlSeconds}
                  onChange={(e) =>
                    setTtlSeconds(Math.min(900, Math.max(30, Number(e.target.value) || 30)))
                  }
                  className="w-20 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-100 outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="tester-template"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                SMS Template
              </label>
              <textarea
                id="tester-template"
                rows={3}
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
              />
              <p className="mt-1.5 text-[11px] text-zinc-500">
                Use <code>{'{{otp}}'}</code> (or <code>{'{{code}}'}</code>) and{' '}
                <code>{'{{minutes}}'}</code> in your custom message.
              </p>
            </div>

            <button
              type="submit"
              disabled={sendLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {sendLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Send Test OTP</span>
            </button>

            {sendResult && (
              <div className="space-y-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>202 Accepted — Dispatched</span>
                </div>
                <pre className="overflow-x-auto font-mono text-xs text-emerald-100">
                  {JSON.stringify(sendResult.data, null, 2)}
                </pre>
              </div>
            )}

            {sendError && (
              <div className="space-y-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs text-rose-200">
                <div className="flex items-center gap-2 font-semibold">
                  <XCircle className="h-4 w-4 text-rose-400" />
                  <span>Error {sendError.status || ''}</span>
                </div>
                <p>{sendError.message}</p>
              </div>
            )}
          </form>

          <div className="space-y-5">
            {/* Live SMS Preview */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <Smartphone className="h-4 w-4 text-emerald-400" />
                <span>Live SMS Preview</span>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
                <p className="mb-2 text-[11px] font-mono text-zinc-500">To: {phone || '+91...'}</p>
                <div className="inline-block max-w-full rounded-2xl rounded-tl-sm bg-zinc-800 px-4 py-3 text-sm leading-relaxed text-zinc-100">
                  {smsPreview}
                </div>
                <p className="mt-2.5 text-[11px] text-zinc-500">
                  Sample OTP shown: <code className="text-emerald-300">482910</code> ·{' '}
                  {smsPreview.length} characters
                </p>
              </div>
            </div>

            <CodeBlock title="cURL Command" language="bash" code={sendCurl} />
          </div>
        </div>
      )}

      {/* Verify OTP Tab */}
      {tab === 'verify' && (
        <div className="max-w-xl space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-300">
              POST
            </span>
            <span>/api/v1/otp/verify</span>
          </div>

          <form onSubmit={handleVerify} className="space-y-4">
            <div>
              <label
                htmlFor="verify-otp"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                6-Digit OTP Code
              </label>
              <input
                id="verify-otp"
                type="text"
                inputMode="numeric"
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="482910"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-lg tracking-[0.25em] text-zinc-100 placeholder-zinc-600 outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={verifyLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {verifyLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              <span>Verify OTP</span>
            </button>
          </form>

          {verifyResult && (
            <div className="space-y-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>valid: true</span>
              </div>
              <pre className="overflow-x-auto font-mono text-xs text-emerald-100">
                {JSON.stringify(verifyResult.data, null, 2)}
              </pre>
            </div>
          )}

          {verifyError && (
            <div
              className={`space-y-2 rounded-xl border p-4 text-xs ${
                verifyError.status === 429
                  ? 'border-amber-500/45 bg-amber-500/15 text-amber-200'
                  : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {verifyError.status === 429 ? (
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-400" />
                )}
                <span>
                  {verifyError.status === 429
                    ? '429 — Max Verification Attempts Exceeded'
                    : `Error ${verifyError.status || ''} — valid: false`}
                </span>
              </div>
              <p>{verifyError.message}</p>
              {verifyError.data && (
                <pre className="overflow-x-auto font-mono text-[11px] opacity-90">
                  {JSON.stringify(verifyError.data, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      )}

      {/* Check Status Tab */}
      {tab === 'status' && (
        <div className="max-w-xl space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
            <span className="rounded bg-sky-500/15 px-2 py-0.5 font-bold text-sky-300">GET</span>
            <span>/api/v1/otp/status?phone={encodeURIComponent(phone.trim())}</span>
          </div>

          <form onSubmit={handleCheckStatus}>
            <button
              type="submit"
              disabled={statusLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-sky-400 disabled:opacity-60"
            >
              {statusLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Activity className="h-4 w-4" />
              )}
              <span>Check OTP Status</span>
            </button>
          </form>

          {statusResult && (
            <div className="space-y-3 rounded-xl border border-zinc-700 bg-zinc-950 p-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-zinc-500">Request ID</span>
                  <p className="mt-0.5 truncate font-mono text-zinc-200">
                    {statusResult.data.requestId}
                  </p>
                </div>
                <div>
                  <span className="text-zinc-500">Status</span>
                  <p className="mt-0.5 font-mono font-semibold text-emerald-300">
                    {statusResult.data.status}
                  </p>
                </div>
                <div>
                  <span className="text-zinc-500">Attempts</span>
                  <p className="mt-0.5 font-mono text-zinc-200">
                    {statusResult.data.attempts} / 5
                  </p>
                </div>
                <div>
                  <span className="text-zinc-500">Expires In</span>
                  <p className="mt-0.5 font-mono text-zinc-200">
                    {statusResult.data.expiresInSeconds}s
                  </p>
                </div>
              </div>
              <pre className="overflow-x-auto border-t border-zinc-800 pt-3 font-mono text-xs text-zinc-300">
                {JSON.stringify(statusResult.data, null, 2)}
              </pre>
            </div>
          )}

          {statusError && (
            <div className="space-y-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs text-rose-200">
              <div className="flex items-center gap-2 font-semibold">
                <XCircle className="h-4 w-4 text-rose-400" />
                <span>Error {statusError.status || ''}</span>
              </div>
              <p>{statusError.message}</p>
              {statusError.data && (
                <pre className="overflow-x-auto font-mono text-[11px] opacity-90">
                  {JSON.stringify(statusError.data, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
