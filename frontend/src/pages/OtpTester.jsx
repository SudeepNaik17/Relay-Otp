import { useMemo, useState } from 'react';
import { Loader2, Send } from 'lucide-react';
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

  const [ttlSeconds, setTtlSeconds] = useState(300);
  const [template, setTemplate] = useState(DEFAULT_TEMPLATE);
  const [otpCode, setOtpCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [responses, setResponses] = useState({ send: null, verify: null, status: null });

  const smsPreview = useMemo(
    () => renderOtpPreview(template, ttlSeconds, '482910'),
    [template, ttlSeconds]
  );

  const generatedCurl = useMemo(() => {
    const key = apiKey.trim() || 'rly_live_your_api_key';
    const num = phone.trim() || '+919876543210';

    if (tab === 'send') {
      const body = JSON.stringify({ phone: num, ttlSeconds: Number(ttlSeconds), template }, null, 2);
      return `curl -X POST ${DISPLAY_API_BASE}/api/v1/otp/send \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${key}" \\
  -d '${body}'`;
    }

    if (tab === 'verify') {
      const body = JSON.stringify({ phone: num, otp: otpCode.trim() || '482910' }, null, 2);
      return `curl -X POST ${DISPLAY_API_BASE}/api/v1/otp/verify \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${key}" \\
  -d '${body}'`;
    }

    return `curl "${DISPLAY_API_BASE}/api/v1/otp/status?phone=${encodeURIComponent(num)}" \\
  -H "x-api-key: ${key}"`;
  }, [tab, apiKey, phone, ttlSeconds, template, otpCode]);

  const activeResponse = responses[tab];

  const runRequest = async (e) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      toast.warning('API key required', 'Paste an rly_live_... key to test live requests.');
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
        toast.success('OTP dispatched (202)', `requestId: ${data.requestId}`);
      } else if (tab === 'verify') {
        data = await otpApi.verify(apiKey, {
          phone: phone.trim(),
          otp: otpCode.trim(),
        });
        toast.success('OTP verified', 'valid: true');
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
      toast.error(err, tab === 'verify' && err.status === 429 ? 'Attempt limit reached' : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E5E5] pb-5">
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#111111]">OTP Tester</h1>
        <p className="mt-1 text-sm text-[#71717A]">
          Send live requests to <code>/api/v1/otp/*</code> using your <code>rly_live_...</code>{' '}
          key in the <code>x-api-key</code> header.
        </p>
      </div>

      {/* Split Workbench */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Light Form */}
        <div className="rounded-lg border border-[#E5E5E5] bg-white lg:col-span-6">
          <div className="flex border-b border-[#E5E5E5]">
            {[
              { id: 'send', label: 'Send OTP' },
              { id: 'verify', label: 'Verify OTP' },
              { id: 'status', label: 'Check status' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative flex-1 py-3 text-xs font-medium transition ${
                  tab === item.id ? 'text-[#111111]' : 'text-[#71717A] hover:text-[#111111]'
                }`}
              >
                {item.label}
                {tab === item.id && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0F766E]" />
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
              <input
                id="tester-api-key"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="rly_live_..."
                className="h-10 w-full rounded-md border border-[#E5E5E5] bg-white px-3 font-mono text-xs text-[#111111] placeholder-[#A1A1AA] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
              />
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
                className="h-10 w-full rounded-md border border-[#E5E5E5] bg-white px-3 font-mono text-xs text-[#111111] placeholder-[#A1A1AA] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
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
                      className="h-8 w-20 rounded-md border border-[#E5E5E5] px-2 font-mono text-xs tabular-nums text-[#111111] outline-none focus:border-[#0F766E]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="tester-template"
                    className="mb-1.5 block text-xs font-medium text-[#111111]"
                  >
                    Template
                  </label>
                  <textarea
                    id="tester-template"
                    rows={3}
                    value={template}
                    onChange={(e) => setTemplate(e.target.value)}
                    className="w-full rounded-md border border-[#E5E5E5] bg-white px-3 py-2 text-sm text-[#111111] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                  <p className="mt-1.5 text-[11px] text-[#71717A]">
                    Use <code>{'{{otp}}'}</code> (or <code>{'{{code}}'}</code>) and{' '}
                    <code>{'{{minutes}}'}</code> in your custom message.
                  </p>
                </div>

                <div className="rounded-md border border-[#E5E5E5] bg-[#FAFAFA] p-3.5">
                  <p className="mb-1.5 text-[10.5px] font-medium uppercase tracking-wider text-[#71717A]">
                    SMS preview (sample 482910)
                  </p>
                  <p className="text-[13px] leading-relaxed text-[#111111]">{smsPreview}</p>
                  <p className="mt-1.5 font-mono text-[10.5px] tabular-nums text-[#A1A1AA]">
                    {smsPreview.length} chars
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
                  OTP code
                </label>
                <input
                  id="tester-otp"
                  type="text"
                  inputMode="numeric"
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="482910"
                  className="h-11 w-full rounded-md border border-[#E5E5E5] bg-white px-3 font-mono text-lg tracking-[0.2em] text-[#111111] placeholder-[#A1A1AA] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 text-sm font-medium text-white transition hover:bg-[#27272A] disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>
                {tab === 'send'
                  ? 'Send OTP'
                  : tab === 'verify'
                    ? 'Verify OTP'
                    : 'Check status'}
              </span>
            </button>
          </form>
        </div>

        {/* Right: High-contrast Dark Inspector */}
        <div className="space-y-4 lg:col-span-6">
          <div className="overflow-hidden rounded-lg border border-[#1E232A] bg-[#0B0D10] text-zinc-100">
            <div className="flex h-10 items-center justify-between border-b border-white/10 bg-[#101318] px-4">
              <span className="font-mono text-xs text-zinc-400">Live response</span>
              {activeResponse ? (
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    activeResponse.ok ? 'text-teal-400' : 'text-red-400'
                  }`}
                >
                  HTTP {activeResponse.status}
                </span>
              ) : (
                <span className="font-mono text-[11px] text-zinc-600">Idle</span>
              )}
            </div>
            <pre className="min-h-[168px] overflow-x-auto p-4 font-mono text-[12.5px] leading-[1.65] text-zinc-200">
              <code>
                {activeResponse
                  ? JSON.stringify(activeResponse.data, null, 2)
                  : '// Submit a request on the left to inspect the live response JSON.'}
              </code>
            </pre>
          </div>

          <CodeBlock title="Generated cURL" language="bash" code={generatedCurl} />
        </div>
      </div>
    </div>
  );
}
