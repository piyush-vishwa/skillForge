// ---- Errors ---------------------------------------------------------------

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response) return error.response.data?.message || fallback;
  if (error?.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  if (error?.request) {
    return 'Cannot reach the server. Check your connection and make sure the backend is running.';
  }
  return error?.message || fallback;
};

// Validation errors from the API -> { fieldName: message }
export const getFieldErrors = (error) => {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, item) => {
    if (item?.field && !acc[item.field]) acc[item.field] = item.message;
    return acc;
  }, {});
};

// ---- Numbers --------------------------------------------------------------

export const formatNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString('en-US') : '0';
};

export const formatPercent = (value) => `${Math.round(Number(value) || 0)}%`;

export const pluralize = (count, singular, plural = `${singular}s`) =>
  `${formatNumber(count)} ${count === 1 ? singular : plural}`;

// 2.5 -> "2.5h", 0.5 -> "30m", null -> "-"
export const formatHours = (hours) => {
  if (hours === null || hours === undefined) return '-';
  const n = Number(hours);
  if (!Number.isFinite(n)) return '-';
  if (n === 0) return '0h';
  if (n < 1) return `${Math.max(1, Math.round(n * 60))}m`;
  return `${Number(n.toFixed(1))}h`;
};

const pad = (n) => String(n).padStart(2, '0');

// 3725 -> "1h 02m", 540 -> "9m", 45 -> "45s"
export const formatDuration = (totalSeconds) => {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours > 0) return `${hours}h ${pad(minutes % 60)}m`;
  return `${minutes}m`;
};

// 3725 -> "01:02:05" (live timer display)
export const formatTimer = (totalSeconds) => {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
};

// ---- Text -----------------------------------------------------------------

export const truncate = (text, length = 80) => {
  const value = String(text || '');
  return value.length > length ? `${value.slice(0, length).trimEnd()}...` : value;
};

export const getInitials = (name) => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
};