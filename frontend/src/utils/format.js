export const DEFAULT_OTP_TEMPLATE = 'Your code is {{otp}}. Valid for {{minutes}} min.';

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatRelativeTime(value) {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Never';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 5) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return formatDate(value);
}

export function renderOtpPreview(template, ttlSeconds, sampleOtp = '482910') {
  const minutes = Math.ceil((Number(ttlSeconds) || 300) / 60);
  const base =
    typeof template === 'string' && template.trim()
      ? template.trim()
      : DEFAULT_OTP_TEMPLATE;

  let rendered = base
    .replaceAll('{{otp}}', sampleOtp)
    .replaceAll('{{code}}', sampleOtp)
    .replaceAll('{{minutes}}', String(minutes));

  if (!rendered.includes(sampleOtp)) {
    rendered = `${rendered} Code: ${sampleOtp}`.trim();
  }
  return rendered;
}
