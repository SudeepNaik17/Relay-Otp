export default function BrandMark({ size = 'md', showTag = false }) {
  const box = size === 'sm' ? 'h-6 w-6 rounded-md' : 'h-7 w-7 rounded-md';
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <span
        className={`inline-flex ${box} items-center justify-center bg-[#18181B] text-white`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
          <circle cx="12" cy="12" r="2.5" fill="#14B8A6" />
          <path
            d="M7.5 16.5a6.4 6.4 0 0 1 0-9M16.5 7.5a6.4 6.4 0 0 1 0 9"
            stroke="#FAFAFA"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#111111]">
        Relay-Otp
      </span>
      {showTag && (
        <span className="rounded border border-[#E5E5E5] bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#52525B]">
          v1
        </span>
      )}
    </span>
  );
}
