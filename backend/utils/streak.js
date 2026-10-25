import { addDaysToKey, diffDays, startOfWeekKey } from './dateUtils.js';

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// qualifyingKeys: date keys ("YYYY-MM-DD", in the user's timezone) on which
// the user recorded qualifying study activity. Duplicates are ignored.
// today: the user's current date key.
//
// Rules:
//  - The current streak counts consecutive qualifying days ending today.
//  - If today has no qualifying activity yet but yesterday does, the streak
//    is still alive (the user has until the end of today to continue it).
//  - Opening the dashboard never changes a streak; only study data does.
export const computeStreaks = (qualifyingKeys, today) => {
  const keys = [...new Set(qualifyingKeys)].sort();

  if (keys.length === 0) {
    return {
      current: 0,
      best: 0,
      currentStartKey: null,
      bestStartKey: null,
      bestEndKey: null,
      lastStudyKey: null,
      studiedToday: false,
      totalActiveDays: 0,
    };
  }

  // Best streak: scan all runs of consecutive days.
  let best = 0;
  let bestStartKey = null;
  let bestEndKey = null;
  let runStart = keys[0];
  let runLength = 1;

  const closeRun = (endKey) => {
    if (runLength > best) {
      best = runLength;
      bestStartKey = runStart;
      bestEndKey = endKey;
    }
  };

  for (let i = 1; i < keys.length; i += 1) {
    if (diffDays(keys[i - 1], keys[i]) === 1) {
      runLength += 1;
    } else {
      closeRun(keys[i - 1]);
      runStart = keys[i];
      runLength = 1;
    }
  }
  closeRun(keys[keys.length - 1]);

  // Current streak: walk backwards from today (or yesterday).
  const keySet = new Set(keys);
  const studiedToday = keySet.has(today);
  const yesterday = addDaysToKey(today, -1);

  let cursor = null;
  if (studiedToday) cursor = today;
  else if (keySet.has(yesterday)) cursor = yesterday;

  let current = 0;
  let currentStartKey = null;
  while (cursor && keySet.has(cursor)) {
    current += 1;
    currentStartKey = cursor;
    cursor = addDaysToKey(cursor, -1);
  }

  return {
    current,
    best,
    currentStartKey,
    bestStartKey,
    bestEndKey,
    lastStudyKey: keys[keys.length - 1],
    studiedToday,
    totalActiveDays: keys.length,
  };
};

// Seven entries (Mon..Sun) for the week containing `today`.
export const getWeekActivity = (qualifyingKeys, today) => {
  const keySet = new Set(qualifyingKeys);
  const weekStart = startOfWeekKey(today);

  return WEEKDAY_LABELS.map((label, index) => {
    const dateKey = addDaysToKey(weekStart, index);
    return {
      dateKey,
      label,
      active: keySet.has(dateKey),
      isToday: dateKey === today,
      isFuture: diffDays(today, dateKey) > 0,
    };
  });
};