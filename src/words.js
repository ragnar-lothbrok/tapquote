// Turns prices and answers into words, for both the page and the message.
import en from './lang/en.js';
import hi from './lang/hi.js';
import { WEEKDAYS, dateLimits, toUTC } from './dates.js';
import { dec, sub, toText, moneyFormatter, toMinor, currencyDigits } from './money.js';

export const languages = { en, hi };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/** "Size: 1 kg", but "What do you need? Online shop" when the question has its own punctuation. */
export const pair = (label, value) => `${label}${/[?:!।]$/.test(label) ? '' : ':'} ${value}`;

/** Everything needed to speak one language for one shop. */
export function speaker(cfg, lang) {
  const main = cfg.language || 'en';
  const code = lang || main;
  const custom = cfg.strings || {};
  const words = {
    ...en, ...(own(languages, code) ? languages[code] : {}),
    ...(own(custom, code) ? custom[code] : {}),
  };
  const region = cfg.currency === 'INR' ? 'IN' : '';
  // Latin digits everywhere, so that prices look the same in every language.
  let locale = cfg.locale || (region && code.length <= 3 ? `${code}-${region}` : code);
  if (!locale.includes('-u-')) locale += '-u-nu-latn';
  const money = moneyFormatter(cfg.currency, locale);
  const digits = currencyDigits(cfg.currency);
  const numbers = new Intl.NumberFormat(locale, { maximumFractionDigits: 6 });

  const t = (key, vars) => String(words[key]).replace(/\{(\w+)\}/g, (m, k) => (vars && own(vars, k) ? vars[k] : m));
  /** A shop's own words: plain text, or one text per language. */
  const say = (x) => {
    if (x === undefined || x === null) return '';
    if (typeof x !== 'object') return String(x);
    if (own(x, code)) return x[code];
    if (own(x, main)) return x[main];
    return x[Object.keys(x)[0]] || '';
  };
  const num = (x) => numbers.format(Number(x));
  const major = (x) => {
    const d = dec(x);
    // A rate such as 0.125 per unit is finer than the currency, so show it in full.
    return d.s > digits ? new Intl.NumberFormat(locale, { style: 'currency', currency: cfg.currency, currencyDisplay: 'narrowSymbol', maximumFractionDigits: 6 }).format(x)
      : money(Number(toMinor(d, digits)));
  };
  /** "guests", or "guest" for exactly one if the shop gave that word. */
  const unit = (f, n) => (f ? (Number(n) === 1 && say(f.unitOne)) || say(f.unit) : '');
  const change = (factor) => {
    const pct = toText(sub({ n: dec(factor).n * 100n, s: dec(factor).s }, dec(100)));
    return pct.startsWith('-') ? `−${num(pct.slice(1))}%` : `+${num(pct)}%`;
  };

  /** The short price shown beside an option or question. */
  const tag = (p, f, fields) => {
    if (p === undefined || p === 0) return '';
    if (typeof p === 'number') {
      if (f.type === 'box') return t('each', { price: major(p) });
      if (f.type === 'quantity' || f.type === 'size') return t('perUnit', { price: major(p), unit: unit(f, 1) || t('unit') });
      // When every choice has its own price, "₹450" reads better than "+₹450".
      const plain = f.type === 'choice' && f.required && f.options.every((o) => typeof o.price === 'number' && o.price > 0);
      return `${plain ? '' : '+'}${major(p)}`;
    }
    if (p.multiply !== undefined) return p.multiply === 'answer' || p.multiply === 1 ? '' : change(p.multiply);
    const target = p.of ? fields.find((x) => x.id === p.of) : f;
    const u = unit(target, 1) || t('unit');
    if (p.perUnit !== undefined) return p.perUnit === 0 ? '' : t('perUnit', { price: major(p.perUnit), unit: u });
    return t('from', { price: t('perUnit', { price: major(Math.min(...p.tiers.map((x) => x.rate))), unit: u }) });
  };

  const offer = (d) => {
    const base = t('off', { n: d.percent !== undefined ? `${num(d.percent)}%` : major(d.amount) });
    return d.maxAmount !== undefined ? t('upTo', { offer: base, max: major(d.maxAmount) }) : base;
  };

  /** A line of the breakdown as { label, detail }. */
  const line = (l) => {
    if (l.kind === 'base') return { label: say(l.label), detail: '' };
    if (l.kind === 'minimum') return { label: t('minimumCharge'), detail: '' };
    if (l.kind === 'discount') return { label: say(l.discount.label) || offer(l.discount), detail: l.discount.label ? offer(l.discount) : '' };
    const label = l.option ? pair(say(l.field.label), say(l.option.label)) : say(l.field.label);
    let detail = '';
    if (l.kind === 'multiplier') detail = l.byAnswer ? `× ${num(l.factor)}` : change(l.factor);
    else if (l.units !== undefined) {
      const u = unit(l.unitField, l.units);
      detail = `${num(l.units)}${u ? ` ${u}` : ''}${l.rate !== undefined ? ` × ${major(l.rate)}` : ''}`;
    }
    return { label, detail };
  };

  /** "15 January 2027" in this language. */
  const date = (iso) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(toUTC(iso));
  // 1 January 2023 was a Sunday, so day 1 + n gives the name of weekday n.
  const dayName = (code) => new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2023, 0, 1 + WEEKDAYS.indexOf(code)));
  /** The line under a date question that says which days can be picked. Empty if any day from today can. */
  const dateNote = (f, today) => {
    const limits = dateLimits(f, today);
    const days = WEEKDAYS.filter((d) => (f.closedDays || []).includes(d)).map(dayName);
    return [
      f.minDays ? t('dateFrom', { date: date(limits.min) }) : '',
      limits.max ? t('dateUntil', { date: date(limits.max) }) : '',
      days.length ? t('closedOn', { days: days.join(', ') }) : '',
    ].filter(Boolean).join(' ');
  };

  /** What the customer answered, as one piece of text. */
  const answer = ({ field: f, options, value: v }) => {
    if (f.type === 'text') return v.text;
    if (f.type === 'date') {
      return date(v.text);
    }
    if (f.type === 'quantity' || f.type === 'size') {
      const u = unit(f, toText(v.units));
      const n = `${num(toText(v.units))}${u ? ` ${u}` : ''}`;
      return v.sides ? `${v.sides.map((s) => num(toText(s))).join(' × ')} = ${n}` : n;
    }
    return options.filter((o) => v.ids.includes(o.id))
      .map((o) => (v.counts ? `${num(v.counts.get(o.id))} × ${say(o.label)}` : say(o.label))).join(', ');
  };

  const hint = (n) => {
    if (!n) return '';
    const o = offer(n.discount);
    return n.field ? t('hintField', { n: num(n.units), field: say(n.field.label), offer: o }) : t('hintAmount', { amount: money(n.amount), offer: o });
  };
  const total = (r) => (r.low !== r.high ? t('range', { low: money(r.low), high: money(r.high) }) : money(r.total));
  const totalLabel = (r) => t(r.estimate ? (r.complete ? 'estimatedTotal' : 'estimateSoFar') : (r.complete ? 'total' : 'totalSoFar'));

  return { code, t, say, num, money, tag, line, answer, hint, total, totalLabel, date, dateNote };
}
