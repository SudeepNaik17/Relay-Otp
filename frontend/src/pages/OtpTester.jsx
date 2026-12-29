import { useMemo, useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Play,
} from 'lucide-react';
import { DISPLAY_API_BASE, otpApi } from '../api/client';
import { useToast } from '../context/ToastContext';
import { DEFAULT_OTP_TEMPLATE, renderOtpPreview } from '../utils/format';

function maskApiKey(rawKey) {
  const trimmed = (rawKey || '').trim();
  if (!trimmed) return 'rly_live_••••••••••••';
  if (trimmed.length <= 12) return `${trimmed.slice(0, 6)}••••••`;
  return `${trimmed.slice(0, 12)}••••••••••••`;
}

const OPERATIONS = [
  { id: 'send', label: 'Send code', method: 'POST', path: '/api/v1/otp/send' },
  { id: 'verify', label: 'Verify code', method: 'POST', path: '/api/v1/otp/verify' },
  { id: 'status', label: 'Check status', method: 'GET', path: '/api/v1/otp/status' },
  { id: 'relay-status', label: 'Relay status', method: 'GET', path: '/api/v1/otp/relay-status' },
];

export default function OtpTester() {
  const toast = useToast();

  const [opId, setOpId] = useState('send');
  const [reqTab, setReqTab] = useState('body');
  const [resTab, setResTab] = useState('body');

  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [phone, setPhone] = useState('');
  const [ttlSeconds, setTtlSeconds] = useState(300);
  const [template, setTemplate] = useState(DEFAULT_OTP_TEMPLATE);
  const [otpCode, setOtpCode] = useState('');

  const [running, setRunning] = useState(false);
  const [checkingRelay, setCheckingRelay] = useState(false);
  const [relayResult, setRelayResult] = useState(null);
  const [results, setResults] = useState({});
  const [copiedCurl, setCopiedCurl] = useState(false);

  const activeOp = OPERATIONS.find((o) => o.id === opId) || OPERATIONS[0];

  const liveUrl = useMemo(() => {
    if (opId === 'status') {
      return `${DISPLAY_API_BASE}${activeOp.path}?phone=${encodeURIComponent(phone.trim())}`;
    }
    return `${DISPLAY_API_BASE}${activeOp.path}`;
  }, [opId, activeOp.path, phone]);

  const smsPreview = useMemo(
    () => renderOtpPreview(template, ttlSeconds, '482910'),
    [template, ttlSeconds]
  );

  const redactedCurl = useMemo(() => {
    const safeKey = maskApiKey(apiKey);
    const num = phone.trim() || '+91XXXXXXXXXX';

    if (opId === 'send') {
      const body = JSON.stringify({ phone: num, ttlSeconds: Number(ttlSeconds), template }, null, 2);
      return `curl -X POST "${DISPLAY_API_BASE}/api/v1/otp/send" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${safeKey}" \\
  -d '${body}'`;
    }
    if (opId === 'verify') {
      const body = JSON.stringify({ phone: num, otp: otpCode.trim() || '482910' }, null, 2);
      return `curl -X POST "${DISPLAY_API_BASE}/api/v1/otp/verify" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${safeKey}" \\
  -d '${body}'`;
    }
    if (opId === 'status') {
      return `curl "${DISPLAY_API_BASE}/api/v1/otp/status?phone=${encodeURIComponent(num)}" \\
  -H "x-api-key: ${safeKey}"`;
    }
    return `curl "${DISPLAY_API_BASE}/api/v1/otp/relay-status" \\
  -H "x-api-key: ${safeKey}"`;
  }, [opId, apiKey, phone, ttlSeconds, template, otpCode]);

  const activeResult = results[opId] || null;

  const execute = async (targetOp = opId) => {
    if (!apiKey.trim()) {
      toast.warning('API key required', 'Enter an rly_live_... key in x-api-key.');
      return;
    }
    if (targetOp !== 'relay-status' && !phone.trim()) {
      toast.warning('Phone number required', 'Enter a recipient number like +91XXXXXXXXXX.');
      return;
    }

    if (targetOp === 'relay-status') setCheckingRelay(true);
    setRunning(true);

    try {
      let res;
      if (targetOp === 'send') {
        res = await otpApi.sendRaw(apiKey, {
          phone: phone.trim(),
          ttlSeconds: Number(ttlSeconds),
          template,
        });
      } else if (targetOp === 'verify') {
        res = await otpApi.verifyRaw(apiKey, {
          phone: phone.trim(),
          otp: otpCode.trim(),
        });
      } else if (targetOp === 'status') {
        res = await otpApi.statusRaw(apiKey, phone.trim());
      } else {
        res = await otpApi.relayStatusRaw(apiKey);
        setRelayResult(res);
      }

      setResults((prev) => ({ ...prev, [targetOp]: res }));
      if (res.ok) {
        if (targetOp === 'relay-status') {
          toast.success(
            res.data?.online ? 'Relay online' : 'Relay offline',
            `${res.data?.onlineCount ?? 0} device(s) connected (${res.latencyMs} ms)`
          );
        } else {
          toast.success(`HTTP ${res.status}`, `Completed in ${res.latencyMs} ms`);
        }
      } else {
        toast.error(res.data?.error || res.data?.status || `HTTP ${res.status}`, `Request failed (${res.status})`);
      }
    } finally {
      setRunning(false);
      setCheckingRelay(false);
    }
  };

  const handleCopyCurl = async () => {
    try {
      await navigator.clipboard.writeText(redactedCurl);
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 1500);
    } catch {
      setCopiedCurl(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E4E7] pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#111111]">
            API Runner
          </h1>
          <p className="mt-1 text-sm text-[#71717A]">
            Interactive workbench for testing live <code>/api/v1/otp/*</code> calls with latency
            and response header inspection.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setOpId('relay-status');
            execute('relay-status');
          }}
          disabled={checkingRelay || running}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-white px-3 text-xs font-medium text-[#111111] transition hover:bg-[#F4F4F5] disabled:opacity-60"
        >
          {checkingRelay ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F766E]" />
          ) : (
            <Activity className="h-3.5 w-3.5 text-[#0F766E]" />
          )}
          <span>Check Relay Status</span>
        </button>
      </div>

      {/* Live Runner Shell */}
      <div className="overflow-hidden rounded-xl border border-[#D4D4D8] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        {/* Operation Selector Bar */}
        <div className="flex flex-wrap items-center gap-1 border-b border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2">
          {OPERATIONS.map((op) => {
            const active = op.id === opId;
            return (
              <button
                key={op.id}
                type="button"
                onClick={() => setOpId(op.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-white text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-[#E4E4E7]'
                    : 'text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#111111]'
                }`}
              >
                <span
                  className={`font-mono text-[10px] font-bold ${
                    op.method === 'GET' ? 'text-sky-700' : 'text-[#0F766E]'
                  }`}
                >
                  {op.method}
                </span>
                <span>{op.label}</span>
              </button>
            );
          })}

          {relayResult?.data && (
            <div className="ml-auto inline-flex items-center gap-1.5 px-2 font-mono text-[11px] text-[#52525B]">
              <span
                className={`h-2 w-2 rounded-full ${
                  relayResult.data.online ? 'bg-[#0F766E]' : 'bg-[#A1A1AA]'
                }`}
              />
              <span>
                {relayResult.data.online
                  ? `${relayResult.data.onlineCount} online`
                  : '0 online'}
              </span>
            </div>
          )}
        </div>

        {/* Method / URL / Send Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            execute(opId);
          }}
          className="flex flex-col gap-2 border-b border-[#E4E4E7] bg-white p-3 sm:flex-row sm:items-center"
        >
          <div className="flex min-w-0 flex-1 items-center overflow-hidden rounded-md border border-[#E4E4E7] bg-[#FAFAFA]">
            <span
              className={`shrink-0 border-r border-[#E4E4E7] px-3 py-2 font-mono text-xs font-bold ${
                activeOp.method === 'GET'
                  ? 'bg-sky-50 text-sky-700'
                  : 'bg-teal-50 text-[#0F766E]'
              }`}
            >
              {activeOp.method}
            </span>
            <input
              type="text"
              readOnly
              value={liveUrl}
              aria-label="Request URL"
              className="min-w-0 flex-1 bg-transparent px-3 py-2 font-mono text-xs text-[#111111] outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={running}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md bg-[#18181B] px-5 text-xs font-semibold text-white transition hover:bg-[#27272A] disabled:opacity-60"
          >
            {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3 w-3 fill-current" />}
            <span>Send</span>
          </button>
        </form>

        {/* Split Editor & Response Pane */}
        <div className="grid divide-y divide-[#E4E4E7] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {/* Request Editor */}
          <div className="min-w-0 flex flex-col">
            <div className="flex items-center gap-4 border-b border-[#E4E4E7] px-4">
              {[
                { id: 'body', label: activeOp.method === 'GET' ? 'Params' : 'Body' },
                { id: 'headers', label: 'Headers' },
                { id: 'curl', label: 'cURL' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setReqTab(t.id)}
                  className={`relative py-2.5 text-xs font-medium transition ${
                    reqTab === t.id ? 'text-[#111111]' : 'text-[#71717A] hover:text-[#111111]'
                  }`}
                >
                  {t.label}
                  {reqTab === t.id && (
                    <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#18181B]" />
                  )}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-4 p-4">
              {/* Always-visible quick API key prompt if empty */}
              {reqTab !== 'headers' && (
                <div>
                  <label
                    htmlFor="runner-key-quick"
                    className="mb-1 block text-[11px] font-medium text-[#71717A]"
                  >
                    x-api-key (in-memory only)
                  </label>
                  <div className="relative">
                    <input
                      id="runner-key-quick"
                      type={showKey ? 'text' : 'password'}
                      autoComplete="off"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="rly_live_..."
                      className="h-9 w-full rounded-md border border-[#E4E4E7] bg-white pl-3 pr-9 font-mono text-xs text-[#111111] placeholder-[#A1A1AA] outline-none focus:border-[#0F766E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((prev) => !prev)}
                      className="absolute inset-y-0 right-0 flex items-center px-2.5 text-[#71717A] hover:text-[#111111]"
                      aria-label={showKey ? 'Hide key' : 'Show key'}
                    >
                      {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              )}

              {reqTab === 'body' && (
                <>
                  {opId === 'relay-status' ? (
                    <div className="rounded-md border border-[#E4E4E7] bg-[#FAFAFA] p-4 text-xs leading-relaxed text-[#52525B]">
                      No request body or query params required. Click <strong>Send</strong> or{' '}
                      <strong>Check Relay Status</strong> to inspect all paired devices linked to
                      your API key.
                    </div>
                  ) : (
                    <>
                      <div>
                        <label
                          htmlFor="runner-phone"
                          className="mb-1 block text-[11px] font-medium text-[#71717A]"
                        >
                          phone (E.164)
                        </label>
                        <input
                          id="runner-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91XXXXXXXXXX"
                          className="h-9 w-full rounded-md border border-[#E4E4E7] bg-white px-3 font-mono text-xs text-[#111111] outline-none focus:border-[#0F766E]"
                        />
                      </div>

                      {opId === 'send' && (
                        <>
                          <div>
                            <div className="mb-1 flex items-center justify-between text-[11px]">
                              <label htmlFor="runner-ttl" className="font-medium text-[#71717A]">
                                ttlSeconds
                              </label>
                              <span className="font-mono tabular-nums text-[#52525B]">
                                {ttlSeconds}s ({Math.ceil(ttlSeconds / 60)} min)
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <input
                                id="runner-ttl"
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
                                  setTtlSeconds(
                                    Math.min(900, Math.max(30, Number(e.target.value) || 30))
                                  )
                                }
                                className="h-8 w-20 rounded-md border border-[#E4E4E7] px-2 font-mono text-xs tabular-nums outline-none focus:border-[#0F766E]"
                              />
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="runner-template"
                              className="mb-1 block text-[11px] font-medium text-[#71717A]"
                            >
                              template
                            </label>
                            <textarea
                              id="runner-template"
                              rows={2}
                              value={template}
                              onChange={(e) => setTemplate(e.target.value)}
                              className="w-full rounded-md border border-[#E4E4E7] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#0F766E]"
                            />
                            <p className="mt-1 text-[11px] text-[#71717A]">
                              Primary token: <code>{'{{otp}}'}</code>. Legacy alias:{' '}
                              <code>{'{{code}}'}</code>. Expiry: <code>{'{{minutes}}'}</code>.
                            </p>
                          </div>

                          <div className="border-t border-[#E4E4E7] pt-3">
                            <p className="text-[10.5px] font-medium uppercase tracking-wider text-[#A1A1AA]">
                              SMS preview (sample 482910)
                            </p>
                            <p className="mt-1 text-[13px] text-[#111111]">{smsPreview}</p>
                          </div>
                        </>
                      )}

                      {opId === 'verify' && (
                        <div>
                          <label
                            htmlFor="runner-otp"
                            className="mb-1 block text-[11px] font-medium text-[#71717A]"
                          >
                            otp (6-digit code)
                          </label>
                          <input
                            id="runner-otp"
                            type="text"
                            inputMode="numeric"
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value)}
                            placeholder="482910"
                            className="h-10 w-full rounded-md border border-[#E4E4E7] bg-white px-3 font-mono text-base tracking-[0.2em] text-[#111111] outline-none focus:border-[#0F766E]"
                          />
                        </div>
                      )}
                    </>
                  )}
                </>
              )}

              {reqTab === 'headers' && (
                <div className="overflow-hidden rounded-md border border-[#E4E4E7]">
                  <table className="w-full border-collapse text-left font-mono text-xs">
                    <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[10.5px] text-[#71717A]">
                      <tr>
                        <th className="px-3 py-2 font-sans font-medium">Header</th>
                        <th className="px-3 py-2 font-sans font-medium">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E4E7]">
                      <tr>
                        <td className="px-3 py-2 text-[#111111]">x-api-key</td>
                        <td className="px-3 py-2">
                          <input
                            type={showKey ? 'text' : 'password'}
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            placeholder="rly_live_..."
                            className="w-full bg-transparent text-xs text-[#111111] outline-none"
                          />
                        </td>
                      </tr>
                      {activeOp.method === 'POST' && (
                        <tr>
                          <td className="px-3 py-2 text-[#111111]">Content-Type</td>
                          <td className="px-3 py-2 text-[#52525B]">application/json</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {reqTab === 'curl' && (
                <div className="overflow-hidden rounded-md border border-[#1E232A] bg-[#0B0D10] text-zinc-100">
                  <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5">
                    <span className="font-mono text-[10.5px] text-zinc-400">
                      Redacted command
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCurl}
                      className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-zinc-300 hover:bg-white/10"
                    >
                      {copiedCurl ? (
                        <Check className="h-3 w-3 text-teal-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedCurl ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words p-3.5 font-mono text-[11.5px] leading-[1.6] text-zinc-200">
                    <code className="break-words">{redactedCurl}</code>
                  </pre>
                </div>
              )}
            </div>
          </div>

          {/* Response Inspector */}
          <div className="min-w-0 flex flex-col bg-[#0B0D10] text-zinc-100">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#101318] px-4">
              <div className="flex items-center gap-4">
                {[
                  { id: 'body', label: 'Response Body' },
                  { id: 'headers', label: 'Raw Headers' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setResTab(t.id)}
                    className={`relative py-2.5 text-xs font-medium transition ${
                      resTab === t.id ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {t.label}
                    {resTab === t.id && (
                      <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-teal-400" />
                    )}
                  </button>
                ))}
              </div>

              {activeResult ? (
                <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                  <span
                    className={`rounded px-1.5 py-0.5 font-semibold ${
                      activeResult.ok
                        ? 'bg-teal-500/20 text-teal-300'
                        : 'bg-red-500/20 text-red-300'
                    }`}
                  >
                    {activeResult.status} {activeResult.statusText}
                  </span>
                  <span className="text-zinc-400">{activeResult.latencyMs} ms</span>
                </div>
              ) : (
                <span className="font-mono text-[11px] text-zinc-600">No response yet</span>
              )}
            </div>

            <div className="flex-1 p-4">
              {!activeResult ? (
                <p className="font-mono text-xs text-zinc-500">
                  // Press Send to execute {activeOp.method} {activeOp.path}
                </p>
              ) : resTab === 'body' ? (
                <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words font-mono text-[12px] leading-[1.65] text-zinc-200">
                  <code className="break-words">
                    {JSON.stringify(activeResult.data, null, 2)}
                  </code>
                </pre>
              ) : (
                <div className="divide-y divide-white/10 font-mono text-[11.5px]">
                  {Object.keys(activeResult.headers || {}).length === 0 ? (
                    <p className="text-zinc-500">No exposed response headers.</p>
                  ) : (
                    Object.entries(activeResult.headers).map(([k, v]) => (
                      <div key={k} className="grid grid-cols-[160px_1fr] gap-2 py-1.5">
                        <span className="truncate text-teal-300">{k}</span>
                        <span className="break-words text-zinc-300">{v}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
