// Exact decimal arithmetic. Prices, rates, percentages and quantities are read
// as decimals and kept as BigInt, so 0.1 + 0.2 style errors cannot happen.
//
// The one rounding rule: work out a line exactly, then round it once to the
// smallest unit of the currency (paise, cents). A half rounds away from zero.
// Totals are sums of rounded lines, so the breakdown always adds up.

const pow10 = (n) => 10n ** BigInt(n);

/** Reads 12, 12.5 or "12.5" as { n, s } meaning n / 10^s. Returns null if it is not a plain decimal. */
export function dec(x) {
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(x));
  if (!m) return null;
  const f = m[3] || '';
  return { n: BigInt(m[1] + m[2] + f), s: f.length };
}

export const ZERO = { n: 0n, s: 0 };

const align = (a, b) => {
  const s = Math.max(a.s, b.s);
  return [a.n * pow10(s - a.s), b.n * pow10(s - b.s), s];
};
export const add = (a, b) => { const [x, y, s] = align(a, b); return { n: x + y, s }; };
export const sub = (a, b) => { const [x, y, s] = align(a, b); return { n: x - y, s }; };
export const mul = (a, b) => ({ n: a.n * b.n, s: a.s + b.s });
export const cmp = (a, b) => { const [x, y] = align(a, b); return x < y ? -1 : x > y ? 1 : 0; };
export const isMultiple = (a, b) => { const [x, y] = align(a, b); return y !== 0n && x % y === 0n; };
export const toNumber = (d) => Number(toText(d));

/** Writes a decimal without trailing zeros. */
export function toText(d) {
  const neg = d.n < 0n;
  let t = (neg ? -d.n : d.n).toString().padStart(d.s + 1, '0');
  if (d.s) t = (t.slice(0, -d.s) + '.' + t.slice(-d.s)).replace(/\.?0+$/, '');
  return (neg ? '-' : '') + t;
}

/** Integer division where a half rounds away from zero. */
export function divRound(n, d) {
  const neg = n < 0n;
  const a = neg ? -n : n;
  const q = (a * 2n + d) / (d * 2n);
  return neg ? -q : q;
}

/** Turns a decimal amount in rupees into whole paise, rounding once. */
export const toMinor = (d, digits) => divRound(d.n * pow10(digits), pow10(d.s));
/** Multiplies whole paise by a decimal factor, rounding once. */
export const scale = (minor, factor) => divRound(minor * factor.n, pow10(factor.s));
/** Takes a percentage of whole paise, rounding once. */
export const percentOf = (minor, pct) => divRound(minor * pct.n, pow10(pct.s) * 100n);

export const floorTo = (minor, step) => minor - (((minor % step) + step) % step);
export const ceilTo = (minor, step) => { const f = floorTo(minor, step); return f === minor ? f : f + step; };

/** How many decimal places a currency uses: INR 2, JPY 0, KWD 3. */
export function currencyDigits(code) {
  return new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits;
}

/** Returns a function that writes whole paise as a price. Whole amounts are shown without ".00". */
export function moneyFormatter(code, locale) {
  const digits = currencyDigits(code);
  const make = (d) => new Intl.NumberFormat(locale, {
    style: 'currency', currency: code, currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: d, maximumFractionDigits: d,
  });
  const whole = make(0);
  const part = make(digits);
  const unit = 10 ** digits;
  return (minor) => (minor % unit === 0 ? whole : part).format(minor / unit);
}

/** Reads what a customer typed: "1,000", " 12.5 " and Devanagari digits all work. Returns null if it is not a number. */
export function readNumber(raw) {
  let t = String(raw ?? '').trim().replace(/[\u0966-\u096f]/g, (c) => String(c.charCodeAt(0) - 0x966));
  if (/^\d{1,3}(,\d{2,3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
  if (/^\.\d+$/.test(t)) t = '0' + t;
  if (/^\d+\.$/.test(t)) t = t.slice(0, -1);
  if (t.length > 16) return null;
  return /^\d+(\.\d{1,3})?$/.test(t) ? dec(t) : null;
}
