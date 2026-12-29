import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export default function CodeBlock({ title, code, language, tabs, activeTab, onTabChange, className = '' }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className={`overflow-hidden rounded-lg border border-[#1E232A] bg-[#0B0D10] text-zinc-100 ${className}`}
    >
      {(title || tabs || language) && (
        <div className="flex h-10 items-center justify-between gap-2 border-b border-white/10 bg-[#101318] px-3.5">
          {tabs ? (
            <div className="flex h-full items-center gap-4">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onTabChange?.(tab.id)}
                    className={`relative flex h-full items-center text-xs font-medium transition ${
                      active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-teal-400" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {title && <span className="font-mono text-xs text-zinc-300">{title}</span>}
              {language && (
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                  {language}
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-medium text-zinc-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Copy code"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal-400" />
                <span className="text-teal-300">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      )}

      <pre className="overflow-x-auto p-4 font-mono text-[12.5px] leading-[1.65] text-zinc-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}
