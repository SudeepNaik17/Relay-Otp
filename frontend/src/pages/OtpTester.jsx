import { useMemo, useState } from 'react';
import { Eye, EyeOff, Loader2, Send } from 'lucide-react';
import { DISPLAY_API_BASE, otpApi } from '../api/client';
import CodeBlock from '../components/CodeBlock';
import { useToast } from '../context/ToastContext';
import { DEFAULT_OTP_TEMPLATE, renderOtpPreview } from '../utils/format';

function maskApiKey(rawKey) {
  const trimmed = (rawKey || '').trim();
  if (!trimmed) return 'rly_live_••••••••••••';
  if (trimmed.length <= 12) return `${trimmed.slice(0, 6)}••••••`;
  return `${trimmed.slice(0, 12)}••••••••••••`;
}

export default function OtpTester() {
  const toast = useToast();

  const [tab, setTab] = useState('send');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [phone, setPhone] = useState('+919876543210');

  const [ttlSeconds, setTtlSeconds] = useState(300);
  const [template, setTemplate] = useState(DEFAULT_OTP_TEMPLATE);
  const [otpCode, setOtpCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [responses, setResponses] = useState({ send: null, verify: null, status: null });

  const smsPreview = useMemo(
    () => renderOtpPreview(template, ttlSeconds, '482910'),
    [template, ttlSeconds]
  );

  const generatedCurl = useMemo(() => {
    const safeKey = maskApiKey(apiKey);
    const num = phone.trim() || '+919876543210';

    if (tab === 'send') {
      const body = JSON.stringify(
        { phone: num, ttlSeconds: Number(ttlSeconds), template },
        null,
        2
      );
      return `curl -X POST ${DISPLAY_API_BASE}/api/v1/otp/send \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${safeKey}" \\
  -d '${body}'`;
    }

    if (tab === 'verify') {
      const body = JSON.stringify({ phone: num, otp: otpCode.trim() || '482910' }, null, 2);
      return `curl -X POST ${DISPLAY_API_BASE}/api/v1/otp/verify \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${safeKey}" \\
  -d '${body}'`;
    }

    return `curl "${DISPLAY_API_BASE}/api/v1/otp/status?phone=${encodeURIComponent(num)}" \\
  -H "x-api-key: ${safeKey}"`;
  }, [tab, apiKey, phone, ttlSeconds, template, otpCode]);

  const activeResponse = responses[tab];

  const runRequest = async (e) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      toast.warning('API key required', 'Paste an rly_live_... key to send a live request.');
      return;
    }

    setLoading(true);
    try {
      let data;
      let status = 200;

      if (tab === 'send') {
        data = await otpApi.send(apiKey, {
          phone: phone.trim(),
          ttlSeconds: Number(ttlSeconds),
          template,
        });
        status = 202;
        toast.success('Dispatched (202)', `requestId: ${data.requestId}`);
      } else if (tab === 'verify') {
        data = await otpApi.verify(apiKey, {
          phone: phone.trim(),
          otp: otpCode.trim(),
        });
        toast.success('Verified', 'valid: true');
      } else {
        data = await otpApi.status(apiKey, phone.trim());
        toast.success('Status loaded', `status: ${data.status}`);
      }

      setResponses((prev) => ({
        ...prev,
        [tab]: { ok: true, status, data },
      }));
    } catch (err) {
      setResponses((prev) => ({
        ...prev,
        [tab]: {
          ok: false,
          status: err.status || 'ERR',
          data: err.data || { error: err.message },
        },
      }));
      toast.error(
        err,
        tab === 'verify' && err.status === 429 ? 'Attempt limit reached' : 'Request failed'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E4E4E7] pb-5">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#111111]">OTP Tester</h1>
        <p className="mt-1 text-sm text-[#71717A]">
          Test live <code>/api/v1/otp/*</code> calls directly using your project&apos;s{' '}
          <code>x-api-key</code> header. Keys stay in memory only and are never saved.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 rounded-lg border border-[#E4E4E7] bg-white lg:col-span-6">
          <div className="flex border-b border-[#E4E4E7]">
            {[
              { id: 'send', label: 'Send' },
              { id: 'verify', label: 'Verify' },
              { id: 'status', label: 'Status' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative flex-1 py-2.5 text-xs font-medium transition ${
                  tab === item.id ? 'text-[#111111]' : 'text-[#71717A] hover:text-[#111111]'
                }`}
              >
                {item.label}
                {tab === item.id && (
                  <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#0F766E]" />
                )}
              </button>
            ))}
          </div>

          <form onSubmit={runRequest} className="space-y-4 p-5">
            <div>
              <label
                htmlFor="tester-api-key"
                className="mb-1.5 block text-xs font-medium text-[#111111]"
              >
                x-api-key
              </label>
              <div className="relative">
                <input
                  id="tester-api-key"
                  type={showKey ? 'text' : 'password'}
                  autoComplete="off"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="rly_live_..."
                  className="h-9 w-full rounded-md border border-[#E4E4E7] bg-white pl-3 pr-9 font-mono text-xs text-[#111111] placeholder-[#A1A1AA] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-2.5 text-[#71717A] hover:text-[#111111]"
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                >
                  {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="tester-phone"
                className="mb-1.5 block text-xs font-medium text-[#111111]"
              >
                Phone (E.164)
              </label>
              <input
                id="tester-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919876543210"
                className="h-9 w-full rounded-md border border-[#E4E4E7] bg-white px-3 font-mono text-xs text-[#111111] placeholder-[#A1A1AA] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>

            {tab === 'send' && (
              <>
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label htmlFor="tester-ttl" className="font-medium text-[#111111]">
                      ttlSeconds
                    </label>
                    <span className="font-mono tabular-nums text-[#71717A]">
                      {ttlSeconds}s ({Math.ceil(ttlSeconds / 60)} min)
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
                      className="flex-1 accent-[#0F766E]"
                    />
                    <input
                      type="number"
                      min={30}
                      max={900}
                      value={ttlSeconds}
                      onChange={(e) =>
                        setTtlSeconds(Math.min(900, Math.max(30, Number(e.target.value) || 30)))
                      }
                      className="h-8 w-20 rounded-md border border-[#E4E4E7] px-2 font-mono text-xs tabular-nums text-[#111111] outline-none focus:border-[#0F766E]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="tester-template"
                    className="mb-1.5 block text-xs font-medium text-[#111111]"
                  >
                    Message template
                  </label>
                  <textarea
                    id="tester-template"
                    rows={3}
                    value={template}
                    onChange={(e) => setTemplate(e.target.value)}
                    className="w-full rounded-md border border-[#E4E4E7] bg-white px-3 py-2 text-[13px] leading-relaxed text-[#111111] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#71717A]">
                    Primary token: <code>{'{{otp}}'}</code> (required to render the code).
                    Legacy alias: <code>{'{{code}}'}</code>. Expiry: <code>{'{{minutes}}'}</code>.
                  </p>
                </div>

                <div className="border-t border-[#E4E4E7] pt-3.5">
                  <p className="mb-1 text-[10.5px] font-medium uppercase tracking-wider text-[#71717A]">
                    SMS preview (sample 482910)
                  </p>
                  <p className="text-[13px] leading-relaxed text-[#111111]">{smsPreview}</p>
                  <p className="mt-1 font-mono text-[10.5px] tabular-nums text-[#A1A1AA]">
                    {smsPreview.length} chars · carrier-safe wording
                  </p>
                </div>
              </>
            )}

            {tab === 'verify' && (
              <div>
                <label
                  htmlFor="tester-otp"
                  className="mb-1.5 block text-xs font-medium text-[#111111]"
                >
                  6-digit code
                </label>
                <input
                  id="tester-otp"
                  type="text"
                  inputMode="numeric"
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="482910"
                  className="h-10 w-full rounded-md border border-[#E4E4E7] bg-white px-3 font-mono text-base tracking-[0.2em] text-[#111111] placeholder-[#A1A1AA] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 text-[13px] font-medium text-white transition hover:bg-[#27272A] disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>
                {tab === 'send'
                  ? 'Send message'
                  : tab === 'verify'
                    ? 'Verify code'
                    : 'Check status'}
              </span>
            </button>
          </form>
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-6">
          <div className="overflow-hidden rounded-lg border border-[#1E232A] bg-[#0B0D10] text-zinc-100">
            <div className="flex h-9 items-center justify-between border-b border-white/10 bg-[#101318] px-3.5">
              <span className="font-mono text-[11.5px] text-zinc-400">Response</span>
              {activeResponse ? (
                <span
                  className={`font-mono text-[11.5px] font-semibold tabular-nums ${
                    activeResponse.ok ? 'text-teal-400' : 'text-red-400'
                  }`}
                >
                  HTTP {activeResponse.status}
                </span>
              ) : (
                <span className="font-mono text-[11px] text-zinc-600">Idle</span>
              )}
            </div>
            <pre className="min-h-[156px] max-w-full overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-[12px] leading-[1.65] text-zinc-200">
              <code>
                {activeResponse
                  ? JSON.stringify(activeResponse.data, null, 2)
                  : '// Submit a request to inspect the live response JSON.'}
              </code>
            </pre>
          </div>

          <CodeBlock title="cURL (redacted key)" language="bash" code={generatedCurl} wrap />
        </div>
      </div>
    </div>
  );
}
