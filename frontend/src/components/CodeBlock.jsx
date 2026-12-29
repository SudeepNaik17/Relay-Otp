import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export default function CodeBlock({
  title,
  code,
  language,
  wrap = false,
  className = '',
}) {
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
      className={`min-w-0 max-w-full overflow-hidden rounded-lg border border-[#1E232A] bg-[#0B0D10] text-zinc-100 ${className}`}
    >
      {(title || language) && (
        <div className="flex h-9 items-center justify-between gap-2 border-b border-white/10 bg-[#101318] px-3.5">
          <div className="flex min-w-0 items-center gap-2">
            {title && (
              <span className="truncate font-mono text-[11.5px] text-zinc-300">{title}</span>
            )}
            {language && (
              <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                {language}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-zinc-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Copy code"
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
      )}

      <pre
        className={`max-w-full overflow-x-auto p-4 font-mono text-[12px] leading-[1.65] text-zinc-200 ${
          wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
        }`}
      >
        <code className={wrap ? 'break-words' : ''}>{code}</code>
      </pre>
    </div>
  );
}
