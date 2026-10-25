// Study days are "date keys" ("YYYY-MM-DD") in the user's timezone, exactly as
// on the backend. Keys are shifted as pure calendar values, so they never move
// because of the browser's timezone or daylight saving time. Weeks start Monday.

const pad = (n) => String(n).padStart(2, '0');

const parseKey = (key) => {
  const [year, month, day] = key.split('-').map(Number);
  return { year, month, day };
};

export const detectTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  } catch {
    return 'Asia/Kolkata';
  }
};

export const todayKey = (timeZone = detectTimezone()) => {
  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
  } catch {
    parts = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
  }
  const map = {};
  parts.forEach((part) => {
    map[part.type] = part.value;
  });
  return `${map.year}-${map.month}-${map.day}`;
};

export const keyToDate = (key) => {
  const { year, month, day } = parseKey(key);
  return new Date(Date.UTC(year, month - 1, day));
};

export const addDaysToKey = (key, days) => {
  const { year, month, day } = parseKey(key);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
};

export const diffDays = (keyA, keyB) =>
  Math.round((keyToDate(keyB).getTime() - keyToDate(keyA).getTime()) / 86400000);

// 0 = Monday ... 6 = Sunday
export const weekdayIndex = (key) => (keyToDate(key).getUTCDay() + 6) % 7;

export const startOfWeekKey = (key) => addDaysToKey(key, -weekdayIndex(key));
export const endOfWeekKey = (key) => addDaysToKey(startOfWeekKey(key), 6);

export const startOfMonthKey = (key) => {
  const { year, month } = parseKey(key);
  return `${year}-${pad(month)}-01`;
};

export const endOfMonthKey = (key) => {
  const { year, month } = parseKey(key);
  return `${year}-${pad(month)}-${pad(new Date(Date.UTC(year, month, 0)).getUTCDate())}`;
};

// First day of the month that is `n` months after the month of `key`.
export const addMonthsToKey = (key, n) => {
  const { year, month } = parseKey(key);
  return new Date(Date.UTC(year, month - 1 + n, 1)).toISOString().slice(0, 10);
};

export const isSameMonth = (keyA, keyB) => keyA.slice(0, 7) === keyB.slice(0, 7);

// 42 date keys (6 weeks, Monday first) covering the month of `monthKey`.
export const buildMonthGrid = (monthKey) => {
  const start = startOfWeekKey(startOfMonthKey(monthKey));
  return Array.from({ length: 42 }, (_, i) => addDaysToKey(start, i));
};

// ---- Formatting -----------------------------------------------------------

export const formatDateKey = (key, options = { day: 'numeric', month: 'short' }) => {
  if (!key) return '-';
  return keyToDate(key).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
};

export const formatLongDate = (key) =>
  formatDateKey(key, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const formatMonthYear = (key) =>
  formatDateKey(key, { month: 'long', year: 'numeric' });

export const formatDate = (iso, timeZone) => {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone,
    });
  } catch {
    return new Date(iso).toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
};

export const formatTime = (iso, timeZone) => {
  if (!iso) return '-';
  const options = { hour: 'numeric', minute: '2-digit' };
  try {
    return new Date(iso).toLocaleTimeString('en-US', { ...options, timeZone });
  } catch {
    return new Date(iso).toLocaleTimeString('en-US', options);
  }
};

export const timeAgo = (iso) => {
  if (!iso) return '';
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
};