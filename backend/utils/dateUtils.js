// Timezone policy
// ---------------
// Every user has a stored IANA timezone (default Asia/Kolkata). A study "day"
// is always a calendar date in THAT timezone, represented as a "date key"
// string: "YYYY-MM-DD". Date keys are compared and shifted as pure calendar
// values, so they never move because of the server's timezone or DST.
// Weeks start on Monday.

const formatterCache = new Map();

const getFormatter = (timeZone) => {
  if (!formatterCache.has(timeZone)) {
    formatterCache.set(
      timeZone,
      new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      })
    );
  }
  return formatterCache.get(timeZone);
};

const pad = (n) => String(n).padStart(2, '0');

const getParts = (date, timeZone) => {
  const map = {};
  for (const part of getFormatter(timeZone).formatToParts(date)) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    second: Number(map.second),
  };
};

const parseKey = (key) => {
  const [year, month, day] = key.split('-').map(Number);
  return { year, month, day };
};

export const isValidTimezone = (timeZone) => {
  if (typeof timeZone !== 'string' || !timeZone) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
};

export const isValidDateKey = (key) => {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const { year, month, day } = parseKey(key);
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day
  );
};

// Convert an instant to the user's calendar date key.
export const toDateKey = (date, timeZone) => {
  const p = getParts(new Date(date), timeZone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
};

export const todayKey = (timeZone) => toDateKey(new Date(), timeZone);

// Pure calendar arithmetic on date keys.
export const addDaysToKey = (key, days) => {
  const { year, month, day } = parseKey(key);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
};

// Whole days from keyA to keyB (positive when keyB is later).
export const diffDays = (keyA, keyB) => {
  const a = parseKey(keyA);
  const b = parseKey(keyB);
  const msA = Date.UTC(a.year, a.month - 1, a.day);
  const msB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((msB - msA) / 86400000);
};

// 0 = Monday ... 6 = Sunday
export const weekdayIndex = (key) => {
  const { year, month, day } = parseKey(key);
  return (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
};

export const startOfWeekKey = (key) => addDaysToKey(key, -weekdayIndex(key));
export const endOfWeekKey = (key) => addDaysToKey(startOfWeekKey(key), 6);

export const startOfMonthKey = (key) => {
  const { year, month } = parseKey(key);
  return `${year}-${pad(month)}-01`;
};

export const endOfMonthKey = (key) => {
  const { year, month } = parseKey(key);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${pad(month)}-${pad(last)}`;
};

// Every date key from startKey to endKey, inclusive.
export const enumerateKeys = (startKey, endKey) => {
  const keys = [];
  const total = diffDays(startKey, endKey);
  for (let i = 0; i <= total; i += 1) keys.push(addDaysToKey(startKey, i));
  return keys;
};

// Offset (ms) of a timezone from UTC at a given instant.
const getOffsetMs = (date, timeZone) => {
  const p = getParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
};

// The UTC instant at which a calendar date begins in the given timezone.
export const dateKeyToUtcStart = (key, timeZone) => {
  const { year, month, day } = parseKey(key);
  const guess = Date.UTC(year, month - 1, day);
  const offset1 = getOffsetMs(new Date(guess), timeZone);
  let result = guess - offset1;
  const offset2 = getOffsetMs(new Date(result), timeZone);
  if (offset2 !== offset1) result = guess - offset2;
  return new Date(result);
};

// UTC range covering startKey..endKey inclusive: [start, endExclusive)
export const dateKeyRangeToUtc = (startKey, endKey, timeZone) => ({
  start: dateKeyToUtcStart(startKey, timeZone),
  endExclusive: dateKeyToUtcStart(addDaysToKey(endKey, 1), timeZone),
});

export const minutesToHours = (minutes) => Math.round((minutes / 60) * 100) / 100;
export const secondsToMinutes = (seconds) => Math.round((seconds / 60) * 100) / 100;