// Works out the price. Takes a checked config and the customer's answers,
// returns plain data. No page, no language, no side effects.
//
// Order of work:
//   1. Amounts   base + every visible answer that is not an extra
//   2. Multipliers, in the order they appear in the file
//   3. Discounts, on the subtotal from step 2
//   4. Minimum charge, if the result is below it
//   5. Extras such as delivery, never multiplied or discounted
//   6. Range, only if the shop marks the price as an estimate
import { isRealDate, todayIn, dateLimits } from './dates.js';
import { cleanCode } from './validate.js';
import { dec, add, sub, mul, cmp, isMultiple, toMinor, scale, percentOf, floorTo, ceilTo, currencyDigits, readNumber, toText, ZERO } from './money.js';

const one = { n: 1n, s: 0 };
const int = (n) => ({ n: BigInt(n), s: 0 });

/** The answers a form starts with. */
export function defaults(cfg) {
  const a = Object.create(null);
  for (const f of cfg.fields) {
    if (f.default !== undefined) a[f.id] = typeof f.default === 'number' ? String(f.default) : f.default;
  }
  return a;
}

/** Text as the shop will see it: no control or direction characters, no broken emoji halves. */
export function cleanText(v, max = 1000) {
  const t = String(v ?? '')
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, ' ')
    .trim();
  // Splitting by character leaves a broken emoji half on its own, so it can be dropped.
  return Array.from(t).filter((c) => !/^[\ud800-\udfff]$/.test(c)).slice(0, max).join('');
}

function test(c, values) {
  if (c.all || c.any) return (!c.all || c.all.every((x) => test(x, values))) && (!c.any || c.any.some((x) => test(x, values)));
  const v = values.get(c.field);
  const picked = v && v.ids ? v.ids : [];
  const has = (list) => [].concat(list).some((x) => picked.includes(x));
  if (c.is !== undefined && !has(c.is)) return false;
  if (c.not !== undefined && has(c.not)) return false;
  if (c.atLeast !== undefined && !(v && v.units && cmp(v.units, dec(c.atLeast)) >= 0)) return false;
  if (c.atMost !== undefined && !(v && v.units && cmp(v.units, dec(c.atMost)) <= 0)) return false;
  if (c.answered !== undefined && Boolean(v && v.answered) !== c.answered) return false;
  return true;
}

/** Reads one answer. Returns { answered, units?, ids?, counts?, text?, problem? }. */
function read(f, raw, options, today) {
  const bad = (code, n) => ({ code, n });
  if (f.type === 'choice') {
    const ids = options.filter((o) => o.id === raw).map((o) => o.id);
    return { answered: ids.length > 0, ids, problem: f.required && !ids.length ? bad('required') : null };
  }
  if (f.type === 'multi') {
    const ids = options.filter((o) => Array.isArray(raw) && raw.includes(o.id)).map((o) => o.id);
    const min = Math.max(f.min || 0, f.required ? 1 : 0);
    let problem = null;
    if (ids.length < min && (f.required || ids.length)) problem = bad('pickMin', min);
    else if (f.max !== undefined && ids.length > f.max) problem = bad('pickMax', f.max);
    return { answered: ids.length > 0, ids, units: int(ids.length), problem };
  }
  if (f.type === 'box') {
    const counts = new Map();
    let total = 0;
    let problem = null;
    for (const o of options) {
      const typed = raw && Object.prototype.hasOwnProperty.call(raw, o.id) ? raw[o.id] : 0;
      const n = readNumber(typed === '' ? 0 : typed);
      if (!n || n.s > 0 || n.n > 1000000n) { problem = bad('whole'); continue; }
      const c = Number(n.n);
      if (!c) continue;
      if (o.max !== undefined && c > o.max) problem = problem || bad('max', o.max);
      counts.set(o.id, c);
      total += c;
    }
    const min = Math.max(f.min || 0, f.required ? 1 : 0);
    if (!problem && total < min && (f.required || total)) problem = bad('pickMin', min);
    if (!problem && f.max !== undefined && total > f.max) problem = bad('pickMax', f.max);
    return { answered: total > 0, ids: [...counts.keys()], counts, units: int(total), problem };
  }
  if (f.type === 'quantity' || f.type === 'size') {
    let v;
    let sides;
    if (f.dimensions) {
      const a = raw && typeof raw === 'object' ? raw : {};
      const typed = [a.length, a.width].map((x) => String(x ?? '').trim());
      if (!typed[0] && !typed[1]) return { answered: false, problem: f.required ? bad('required') : null };
      sides = typed.map(readNumber);
      v = sides[0] && sides[1] ? mul(sides[0], sides[1]) : null;
    } else {
      if (String(raw ?? '').trim() === '') return { answered: false, problem: f.required ? bad('required') : null };
      v = readNumber(raw);
    }
    if (!v) return { answered: false, problem: bad('number') };
    const min = f.min !== undefined ? f.min : f.type === 'quantity' ? 1 : undefined;
    if (min !== undefined && cmp(v, dec(min)) < 0) return { answered: false, problem: bad('min', min) };
    if (min === undefined && v.n <= 0n) return { answered: false, problem: bad('number') };
    const max = f.max !== undefined ? f.max : 1000000;
    if (cmp(v, dec(max)) > 0) return { answered: false, problem: bad('max', max) };
    const step = f.step !== undefined ? f.step : f.type === 'quantity' ? 1 : undefined;
    if (step !== undefined && !isMultiple(sub(v, f.min !== undefined ? dec(f.min) : ZERO), dec(step))) {
      return { answered: false, problem: step === 1 ? bad('whole') : bad('step', step) };
    }
    return { answered: true, units: v, sides, problem: null };
  }
  if (f.type === 'date') {
    const none = (problem) => ({ answered: false, text: '', problem });
    if (!isRealDate(raw)) return none(f.required ? bad('required') : null);
    const limits = dateLimits(f, today);
    if (raw < limits.min) return none(bad('dateMin', limits.min));
    if (limits.max && raw > limits.max) return none(bad('dateMax', limits.max));
    if (limits.closed(raw)) return none(bad('dateClosed'));
    return { answered: true, text: raw, problem: null };
  }
  const t = cleanText(raw, f.maxLength || 300);
  return { answered: !!t, text: t, problem: f.required && !t ? bad('required') : null };
}

/** Exact charge for some units under a rate or tiers. */
function rateCharge(p, units) {
  if (typeof p === 'number') return { exact: mul(dec(p), units), rate: p };
  if (p.perUnit !== undefined) return { exact: mul(dec(p.perUnit), units), rate: p.perUnit };
  if (p.mode === 'slab') {
    let exact = ZERO;
    let from = ZERO;
    for (const t of p.tiers) {
      const to = t.upTo === undefined || cmp(units, dec(t.upTo)) < 0 ? units : dec(t.upTo);
      if (cmp(to, from) > 0) { exact = add(exact, mul(dec(t.rate), sub(to, from))); from = to; }
    }
    return { exact, slab: true };
  }
  const tier = p.tiers.find((t) => t.upTo === undefined || cmp(units, dec(t.upTo)) <= 0);
  return { exact: mul(dec(tier.rate), units), rate: tier.rate };
}

/**
 * Prices a set of answers. The config must have passed validate().
 * options.today is the date that date questions count from, as "2027-01-15".
 * If left out, it is today in the shop's time zone, or on this device if the shop set none.
 * options.code is a discount code the customer typed.
 * Money in the result is in whole minor units (paise, cents) as plain integers.
 */
export function price(cfg, answers, options = {}) {
  const today = isRealDate(options.today) ? options.today : todayIn(cfg.shop && cfg.shop.timeZone);
  const typed = cleanCode(options.code);
  const digits = currencyDigits(cfg.currency);
  const money = (x) => toMinor(dec(x), digits);
  const given = answers || {};
  const values = new Map();
  const fields = [];
  const problems = [];

  // What is on screen, and what was answered. Conditions only look backwards, so one pass is enough.
  // A hidden question has no value at all: it is not charged and cannot satisfy a condition.
  for (const f of cfg.fields) {
    if (f.showIf && !test(f.showIf, values)) continue;
    const options = (f.type === 'box' ? f.items : f.options || []).filter((o) => !o.showIf || test(o.showIf, values));
    const raw = Object.prototype.hasOwnProperty.call(given, f.id) ? given[f.id] : undefined;
    const v = read(f, raw, options.filter((o) => !o.soldOut), today);
    values.set(f.id, v);
    fields.push({ field: f, options, value: v });
    if (v.problem) problems.push({ field: f.id, ...v.problem });
  }

  const lines = [];
  const extras = [];
  const multipliers = [];
  const byField = new Map();
  let subtotal = 0n;

  const charge = (f, line, amount) => {
    if (amount === 0n) return;
    if (f && f.extra) { extras.push({ kind: 'extra', ...line, amount }); return; }
    lines.push({ kind: f ? 'item' : 'base', ...line, amount });
    subtotal += amount;
    if (f) byField.set(f.id, (byField.get(f.id) || 0n) + amount);
  };

  // 1. Amounts
  if (cfg.base) charge(null, { label: cfg.base.label }, money(cfg.base.amount));
  for (const { field: f, options, value: v } of fields) {
    if (!v.answered) continue;
    if (f.type === 'quantity' || f.type === 'size') {
      const p = f.price;
      if (p === undefined) continue;
      if (p.multiply !== undefined) {
        multipliers.push({ field: f, factor: p.multiply === 'answer' ? v.units : dec(p.multiply), on: p.on, byAnswer: p.multiply === 'answer' });
      } else {
        const r = rateCharge(p, v.units);
        charge(f, { field: f, units: toText(v.units), unitField: f, rate: r.rate }, toMinor(r.exact, digits));
      }
      continue;
    }
    if (f.type === 'text') { if (f.price) charge(f, { field: f }, money(f.price)); continue; }
    for (const o of options) {
      if (!v.ids || !v.ids.includes(o.id) || o.price === undefined) continue;
      if (f.type === 'box') {
        const count = v.counts.get(o.id);
        charge(f, { field: f, option: o, units: String(count), rate: o.price }, money(o.price) * BigInt(count));
      } else if (typeof o.price === 'number') {
        charge(f, { field: f, option: o }, money(o.price));
      } else if (o.price.multiply !== undefined) {
        multipliers.push({ field: f, option: o, factor: dec(o.price.multiply), on: o.price.on });
      } else {
        const u = values.get(o.price.of);
        if (!u || !u.answered) continue;
        const r = rateCharge(o.price, u.units);
        charge(f, { field: f, option: o, units: toText(u.units), unitField: cfg.fields.find((x) => x.id === o.price.of), rate: r.rate }, toMinor(r.exact, digits));
      }
    }
  }

  // 2. Multipliers. With "on", only the step 1 amounts of those questions grow.
  //    Without it, the whole running subtotal does, including earlier multipliers.
  for (const m of multipliers) {
    const on = m.on ? m.on.reduce((s, id) => s + (byField.get(id) || 0n), 0n) : subtotal;
    const amount = scale(on, sub(m.factor, one));
    if (amount === 0n) continue;
    lines.push({ kind: 'multiplier', field: m.field, option: m.option, factor: toText(m.factor), byAnswer: !!m.byAnswer, amount });
    subtotal += amount;
  }

  // 3. Discounts
  const worth = (d, base) => {
    let a = d.percent !== undefined ? percentOf(base, dec(d.percent)) : money(d.amount);
    if (d.maxAmount !== undefined && a > money(d.maxAmount)) a = money(d.maxAmount);
    return a > base ? base : a;
  };
  const unitsOf = (id) => { const v = values.get(id); return v && v.units ? v.units : ZERO; };
  const earned = (d, base) => !d.when
    || (d.when.subtotalAtLeast !== undefined ? base >= money(d.when.subtotalAtLeast)
      : values.has(d.when.field) && cmp(unitsOf(d.when.field), dec(d.when.atLeast)) >= 0);
  // A discount with a code counts only once the customer types that code.
  const all = (cfg.discounts || []).filter((d) => d.code === undefined || cleanCode(d.code) === typed);
  const coded = typed ? all.find((d) => d.code !== undefined) : undefined;
  const pickAll = cfg.discountMode === 'all';
  // The best of the discounts already earned, valued on some subtotal.
  const bestAt = (base) => all.filter((d) => earned(d, subtotal)).reduce((b, d) => (!b || worth(d, base) > worth(b, base) ? d : b), null);
  let discount = 0n;
  const applied = pickAll ? all.filter((d) => earned(d, subtotal)) : [bestAt(subtotal)].filter(Boolean);
  for (const d of applied) {
    let a = worth(d, subtotal);
    if (discount + a > subtotal) a = subtotal - discount;
    if (a === 0n) continue;
    discount += a;
    lines.push({ kind: 'discount', discount: d, amount: -a });
  }

  // The nearest discount that would beat what the customer already has.
  let next = null;
  if (subtotal > 0n) {
    let bestRatio = -1;
    for (const d of all) {
      if (!d.when || earned(d, subtotal)) continue;
      const w = d.when;
      let ratio;
      let found;
      let at = subtotal;
      if (w.subtotalAtLeast !== undefined) {
        at = money(w.subtotalAtLeast);
        ratio = Number(subtotal) / Number(at);
        found = { discount: d, amount: Number(at - subtotal) };
      } else {
        const entry = fields.find((x) => x.field.id === w.field);
        if (!entry) continue;
        const have = unitsOf(w.field);
        ratio = Number(toText(have)) / w.atLeast;
        found = { discount: d, field: entry.field, units: toText(sub(dec(w.atLeast), have)) };
      }
      const now = pickAll ? null : bestAt(at);
      if (now && worth(d, at) <= worth(now, at)) continue;
      if (ratio > bestRatio) { bestRatio = ratio; next = found; }
    }
  }

  // What became of the code: not known, not earned yet, used, or beaten by a better discount.
  const code = !typed ? null : { text: typed, state: !coded ? 'unknown' : lines.some((l) => l.discount === coded) ? 'used' : !earned(coded, subtotal) || subtotal === 0n ? 'waiting' : 'beaten' };

  // 4. Minimum charge
  let total = subtotal - discount;
  let floor = 0n;
  if (cfg.minimumCharge !== undefined && subtotal > 0n) {
    floor = money(cfg.minimumCharge);
    if (total < floor) {
      lines.push({ kind: 'minimum', amount: floor - total });
      total = floor;
    }
  }

  // 5. Extras
  for (const e of extras) { lines.push(e); total += e.amount; floor += e.amount; }

  // 6. Range. The low end never goes below the minimum charge plus extras.
  const estimate = Boolean(cfg.estimate);
  let low = total;
  let high = total;
  if (estimate && cfg.estimate !== true) {
    const e = cfg.estimate;
    const step = e.roundTo ? money(e.roundTo) : 1n;
    low = floorTo(total - percentOf(total, dec(e.below || 0)), step);
    high = ceilTo(total + percentOf(total, dec(e.above || 0)), step);
    if (low < floor) low = floor;
  }

  if (high > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('This price is too large to work out.');
  return {
    lines: lines.map((l) => ({ ...l, amount: Number(l.amount) })),
    subtotal: Number(subtotal), discount: Number(discount), total: Number(total),
    low: Number(low), high: Number(high), estimate, next, code, fields, problems,
    complete: problems.length === 0,
  };
}
