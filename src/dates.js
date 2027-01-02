// Calendar dates as text, such as "2027-01-15". No times. "Today" is the date in the
// shop's time zone if the shop set one, and otherwise the date on the customer's own device.

export const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

const parts = (iso) => /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ''));
const utc = (iso) => { const m = parts(iso); return Date.UTC(+m[1], +m[2] - 1, +m[3]); };

/** True for a date that exists. "2027-02-31" does not. */
export function isRealDate(iso) {
  const m = parts(iso);
  return !!m && +m[1] >= 1900 && new Date(utc(iso)).toISOString().slice(0, 10) === iso;
}

/** The date on this device. */
export function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** The date now in a time zone such as "Asia/Kolkata", or on this device if none is given. */
export function todayIn(zone, now = new Date()) {
  if (!zone) return localToday();
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
export function isTimeZone(zone) {
  if (typeof zone !== 'string' || !/^[A-Za-z][A-Za-z0-9_+\-/]{1,60}$/.test(zone)) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: zone }); return true; } catch { return false; }
}

export const addDays = (iso, n) => new Date(utc(iso) + n * 86400000).toISOString().slice(0, 10);
export const weekday = (iso) => WEEKDAYS[new Date(utc(iso)).getUTCDay()];
export const toUTC = utc;

/**
 * What a date question allows: the first and last day, and whether a day is closed.
 * A date in the past is never allowed.
 */
export function dateLimits(f, today) {
  const closedDays = f.closedDays || [];
  const closedDates = f.closedDates || [];
  return {
    min: addDays(today, f.minDays || 0),
    max: f.maxDays === undefined ? null : addDays(today, f.maxDays),
    closed: (iso) => closedDays.includes(weekday(iso)) || closedDates.includes(iso),
  };
}
