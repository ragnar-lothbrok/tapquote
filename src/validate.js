// Checks a shop's config file and explains problems in plain words.
// The file is only ever read as data. Nothing in it is run.
import { dec, currencyDigits } from './money.js';
import { WEEKDAYS, isRealDate, isTimeZone } from './dates.js';

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

export const TYPES = ['choice', 'multi', 'quantity', 'size', 'text', 'date', 'box'];
export const SAMPLE_NUMBER = '910000000000';
const NUMERIC = ['quantity', 'size', 'box', 'multi'];
const MAX_AMOUNT = 1e9;
const MAX_UNITS = 1e6;
const MAX_PICTURE = 200000;
const MAX_PICTURES = 2500000;

const TOP = ['tapquote', 'title', 'intro', 'shop', 'currency', 'locale', 'language', 'languages', 'strings', 'theme',
  'base', 'fields', 'discounts', 'discountMode', 'minimumCharge', 'estimate', 'note', 'remember'];
const COMMON = ['id', 'type', 'label', 'help', 'required', 'showIf'];
const FIELD_KEYS = {
  choice: ['options', 'default', 'extra'],
  multi: ['options', 'default', 'min', 'max', 'extra'],
  quantity: ['min', 'max', 'step', 'default', 'unit', 'unitOne', 'price', 'extra'],
  size: ['min', 'max', 'step', 'default', 'unit', 'unitOne', 'price', 'dimensions', 'extra'],
  text: ['maxLength', 'multiline', 'price', 'placeholder', 'extra'],
  date: ['minDays', 'maxDays', 'closedDays', 'closedDates'],
  box: ['items', 'min', 'max', 'extra'],
};

function near(word, list) {
  const dist = (a, b) => {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) {
        next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      row = next;
    }
    return row[b.length];
  };
  const w = word.slice(0, 40).toLowerCase();
  return list.find((k) => dist(w, k.toLowerCase()) <= 2);
}

/** Digits only, so "+91 98765 43210" and "91-98765-43210" both work. */
export const cleanPhone = (p) => String(p ?? '').replace(/[\s()+.-]/g, '');

/** Codes match in any mix of capitals and spaces. */
export const cleanCode = (c) => String(c ?? '').replace(/\s/g, '').toUpperCase().slice(0, 40);

/** Returns { errors, warnings }. Each entry is { path, message }. */
export function validate(cfg) {
  const errors = [];
  const warnings = [];
  const err = (path, message) => { errors.push({ path, message }); };
  const warn = (path, message) => { warnings.push({ path, message }); };

  if (!isObj(cfg)) {
    err('', 'The config must be a JSON object, starting with { and ending with }.');
    return { errors, warnings };
  }

  const keys = (o, allowed, path) => {
    for (const k of Object.keys(o)) {
      if (allowed.includes(k)) continue;
      const hint = near(k, allowed);
      err(path ? `${path}.${k}` : k, `"${k}" is not a setting here.` + (hint ? ` Did you mean "${hint}"?` : ''));
    }
  };
  const text = (v, path, { optional = false, max = 200 } = {}) => {
    if (v === undefined && optional) return;
    const one = (t, p) => {
      if (typeof t !== 'string' || (!optional && !t.trim())) err(p, 'This needs some text.');
      else if (t.length > max) err(p, `This is too long. Keep it to ${max} characters.`);
    };
    if (isObj(v)) {
      if (!Object.keys(v).length) err(path, 'This needs some text.');
      for (const k of Object.keys(v)) one(v[k], `${path}.${k}`);
    } else one(v, path);
  };
  const bool = (v, path) => { if (v !== undefined && typeof v !== 'boolean') err(path, 'This must be true or false.'); };
  const num = (v, path, { min = 0, max = MAX_AMOUNT, places = 6, above = false, whole = false } = {}) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      err(path, typeof v === 'string' ? `This must be a number without quotes, not "${v.slice(0, 20)}".` : 'This must be a number.');
      return false;
    }
    if (above ? v <= min : v < min) { err(path, above ? `This must be more than ${min}.` : `This must be ${min} or more.`); return false; }
    if (v > max) { err(path, `This must be ${max} or less.`); return false; }
    if (whole && !Number.isInteger(v)) { err(path, 'This must be a whole number.'); return false; }
    const d = dec(v);
    if (!d || d.s > places) { err(path, `Use at most ${places} decimal places.`); return false; }
    return true;
  };

  keys(cfg, TOP, '');
  if (cfg.tapquote !== 1) err('tapquote', 'Start the file with "tapquote": 1, which is the format version.');
  text(cfg.title, 'title');
  text(cfg.intro, 'intro', { optional: true, max: 1000 });
  text(cfg.note, 'note', { optional: true, max: 1000 });

  if (!isObj(cfg.shop)) err('shop', 'Add your shop name and WhatsApp number here.');
  else {
    keys(cfg.shop, ['name', 'whatsapp', 'timeZone'], 'shop');
    if (cfg.shop.timeZone !== undefined && !isTimeZone(cfg.shop.timeZone)) err('shop.timeZone', 'Use a time zone name such as Asia/Kolkata.');
    text(cfg.shop.name, 'shop.name');
    const p = cleanPhone(cfg.shop.whatsapp);
    if (!['string', 'number'].includes(typeof cfg.shop.whatsapp) || !/^[1-9]\d{7,14}$/.test(p)) {
      err('shop.whatsapp', 'Enter the number with its country code, for example 91 and then the 10 digits for India.');
    } else if (p === SAMPLE_NUMBER) {
      warn('shop.whatsapp', 'This is the sample number. Put in your own before you publish.');
    } else if (p.length === 10 && cfg.currency === 'INR') {
      warn('shop.whatsapp', 'This has only 10 digits. An Indian number needs 91 in front.');
    }
  }

  let digits = 2;
  if (typeof cfg.currency !== 'string' || !/^[A-Z]{3}$/.test(cfg.currency)) {
    err('currency', 'Use a three letter currency code in capitals, such as INR, USD or AED.');
  } else digits = currencyDigits(cfg.currency);
  const amount = (v, path, opts) => num(v, path, { places: digits, ...opts });

  const langOk = (l) => typeof l === 'string' && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(l);
  if (cfg.locale !== undefined && !(typeof cfg.locale === 'string' && /^[a-z]{2,3}(-[A-Za-z0-9]{1,8})*$/.test(cfg.locale))) err('locale', 'Use a locale such as en-IN.');
  if (cfg.language !== undefined && !langOk(cfg.language)) err('language', 'Use a language code such as en or hi.');
  if (cfg.languages !== undefined && !(Array.isArray(cfg.languages) && cfg.languages.length && cfg.languages.every(langOk))) {
    err('languages', 'This must be a list of language codes, such as ["en", "hi"].');
  }
  if (cfg.strings !== undefined) {
    if (!isObj(cfg.strings)) err('strings', 'This must hold one group of words per language.');
    else for (const l of Object.keys(cfg.strings)) {
      const g = cfg.strings[l];
      if (!langOk(l)) err(`strings.${l}`, 'Use a language code such as en or hi.');
      else if (!isObj(g)) err(`strings.${l}`, 'This must be a group of words.');
      else for (const k of Object.keys(g)) if (typeof g[k] !== 'string') err(`strings.${l}.${k}`, 'This needs some text.');
    }
  }
  if (cfg.theme !== undefined) {
    if (!isObj(cfg.theme)) err('theme', 'This must be a group such as { "color": "#0b6e4f" }.');
    else {
      keys(cfg.theme, ['color'], 'theme');
      if (cfg.theme.color !== undefined && !/^#[0-9a-f]{6}$/i.test(cfg.theme.color)) err('theme.color', 'Use a colour written like #0b6e4f.');
    }
  }
  if (cfg.base !== undefined) {
    if (!isObj(cfg.base)) err('base', 'This must have a label and an amount.');
    else { keys(cfg.base, ['label', 'amount'], 'base'); text(cfg.base.label, 'base.label'); amount(cfg.base.amount, 'base.amount'); }
  }
  bool(cfg.remember, 'remember');
  if (cfg.minimumCharge !== undefined) amount(cfg.minimumCharge, 'minimumCharge');
  if (cfg.estimate !== undefined && typeof cfg.estimate !== 'boolean') {
    const e = cfg.estimate;
    if (!isObj(e)) err('estimate', 'This must be true, false, or a group with "below" and "above".');
    else {
      keys(e, ['below', 'above', 'roundTo'], 'estimate');
      if (e.below !== undefined) num(e.below, 'estimate.below', { max: 100 });
      if (e.above !== undefined) num(e.above, 'estimate.above', { max: 1000 });
      if (e.roundTo !== undefined) amount(e.roundTo, 'estimate.roundTo', { above: true });
    }
  }

  // Fields
  const byId = new Map();
  if (!Array.isArray(cfg.fields) || !cfg.fields.length) {
    err('fields', 'Add at least one question.');
    return { errors, warnings };
  }
  if (cfg.fields.length > 60) err('fields', 'Use at most 60 questions.');

  const id = (v, path, seen) => {
    if (typeof v !== 'string' || !/^[a-z][a-z0-9_-]{0,39}$/i.test(v)) {
      err(path, 'Give this a short id that starts with a letter and has only letters, digits, - and _.');
    } else if (seen.has(v)) err(path, `The id "${v}" is used twice. Each one must be different.`);
    else return true;
    return false;
  };
  const listOf = (f) => (f.type === 'box' ? f.items : f.options);

  // First pass: collect ids, so prices can point at any question.
  cfg.fields.forEach((f, i) => {
    if (!isObj(f)) { err(`fields[${i}]`, 'Each question must be a group in { }.'); return; }
    if (id(f.id, `fields[${i}].id`, byId)) byId.set(f.id, { f, i });
  });

  // A picture is either a file on the shop's own site or the picture itself, written into the config.
  // Addresses on other sites are refused, so that showing a form never contacts anyone else.
  let pictures = 0;
  const image = (v, path) => {
    if (typeof v !== 'string' || !v) { err(path, 'This must be the address of a picture, as text.'); return 0; }
    if (/^data:/i.test(v)) {
      if (!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(v)) err(path, 'This picture is not in a form that can be used. Add it again in the editor, as a JPG or PNG file.');
      else if (v.length > MAX_PICTURE) err(path, 'This picture is too large. Add it in the editor, which makes it small.');
      return v.length;
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(v) || /^[/\\]{2}/.test(v)) {
      err(path, 'Pictures from other websites are not allowed. Use a file on your own site, such as images/cake.jpg, or add the picture in the editor.');
    } else if (v.length > 300 || /[\s\\<>"'`]/.test(v) || /[\u0000-\u001f\u007f]/.test(v)) {
      err(path, 'Use a simple file address without spaces, such as images/cake.jpg.');
    }
    return 0;
  };

  const condition = (c, path, index) => {
    if (!isObj(c)) { err(path, 'This must be a condition such as { "field": "size", "is": "large" }.'); return; }
    if (own(c, 'all') || own(c, 'any')) {
      keys(c, ['all', 'any'], path);
      for (const k of ['all', 'any']) {
        if (!own(c, k)) continue;
        if (!Array.isArray(c[k]) || !c[k].length || c[k].length > 20) err(`${path}.${k}`, 'This must be a list of 1 to 20 conditions.');
        else if (path.length > 300) err(`${path}.${k}`, 'These conditions are nested too deeply.');
        else c[k].forEach((x, n) => condition(x, `${path}.${k}[${n}]`, index));
      }
      return;
    }
    keys(c, ['field', 'is', 'not', 'atLeast', 'atMost', 'answered'], path);
    const ref = byId.get(c.field);
    if (!ref) { err(`${path}.field`, `There is no question with the id "${String(c.field).slice(0, 40)}".`); return; }
    if (ref.i >= index) { err(`${path}.field`, `"${c.field}" comes later in the form. A condition can only look at earlier questions.`); return; }
    const ops = ['is', 'not', 'atLeast', 'atMost', 'answered'].filter((k) => own(c, k));
    if (!ops.length) err(path, 'Say what to check: "is", "not", "atLeast", "atMost" or "answered".');
    for (const k of ['is', 'not']) {
      if (!own(c, k)) continue;
      if (!['choice', 'multi'].includes(ref.f.type)) { err(`${path}.${k}`, `"${k}" works only with choice and multi questions.`); continue; }
      const ids = (Array.isArray(ref.f.options) ? ref.f.options : []).map((o) => o && o.id);
      for (const v of [].concat(c[k])) if (!ids.includes(v)) err(`${path}.${k}`, `"${c.field}" has no option with the id "${String(v).slice(0, 40)}".`);
    }
    for (const k of ['atLeast', 'atMost']) {
      if (!own(c, k)) continue;
      if (!NUMERIC.includes(ref.f.type)) err(`${path}.${k}`, `"${k}" needs a question with a number.`);
      else num(c[k], `${path}.${k}`);
    }
    bool(c.answered, `${path}.answered`);
  };

  const price = (p, path, f, where) => {
    if (p === undefined) return;
    const selfUnits = where === 'field' && ['quantity', 'size'].includes(f.type);
    if (typeof p === 'number' || typeof p === 'string') { selfUnits ? num(p, path) : amount(p, path); return; }
    if (!isObj(p)) { err(path, 'This must be a number, or a group with "perUnit", "tiers" or "multiply".'); return; }
    if (f.type === 'text' || where === 'item') { err(path, 'This price must be a plain number.'); return; }
    const kinds = ['perUnit', 'tiers', 'multiply'].filter((k) => own(p, k));
    if (kinds.length !== 1) { err(path, 'Use exactly one of "perUnit", "tiers" or "multiply".'); return; }
    const kind = kinds[0];
    if (kind === 'multiply') {
      keys(p, ['multiply', 'on'], path);
      if (f.extra) err(path, 'An extra is added at the end, so it cannot multiply the price.');
      if (p.multiply === 'answer') {
        if (f.type !== 'quantity' || where !== 'field') err(`${path}.multiply`, '"answer" works only on a quantity question.');
        else if (f.min === 0) err(`${path}.multiply`, 'Set "min" to 1 or more, or the whole price would become zero.');
      } else num(p.multiply, `${path}.multiply`, { above: true, max: 1000 });
      if (p.on !== undefined) {
        if (!Array.isArray(p.on) || !p.on.length) err(`${path}.on`, 'This must be a list of question ids.');
        else {
          if (new Set(p.on).size !== p.on.length) err(`${path}.on`, 'List each question once.');
          for (const r of p.on) {
            const t = byId.get(r);
            if (!t) err(`${path}.on`, `There is no question with the id "${String(r).slice(0, 40)}".`);
            else if (t.f.extra) err(`${path}.on`, `"${r}" is an extra, and extras are not multiplied.`);
          }
        }
      }
      return;
    }
    keys(p, kind === 'tiers' ? ['tiers', 'mode', 'of'] : ['perUnit', 'of'], path);
    if (kind === 'perUnit') num(p.perUnit, `${path}.perUnit`);
    else if (!Array.isArray(p.tiers) || !p.tiers.length) err(`${path}.tiers`, 'Add at least one tier.');
    else {
      if (p.mode !== undefined && !['whole', 'slab'].includes(p.mode)) err(`${path}.mode`, 'Use "whole" or "slab".');
      let last = 0;
      p.tiers.forEach((t, n) => {
        const tp = `${path}.tiers[${n}]`;
        if (!isObj(t)) { err(tp, 'A tier needs a "rate", and an "upTo" unless it is the last one.'); return; }
        keys(t, ['upTo', 'rate'], tp);
        num(t.rate, `${tp}.rate`);
        const isLast = n === p.tiers.length - 1;
        if (isLast) { if (t.upTo !== undefined) err(`${tp}.upTo`, 'Leave "upTo" out of the last tier, so that it covers every larger number.'); return; }
        if (t.upTo === undefined) { err(`${tp}.upTo`, 'Every tier except the last needs "upTo".'); return; }
        if (num(t.upTo, `${tp}.upTo`, { above: true })) {
          if (t.upTo <= last) err(`${tp}.upTo`, 'Tiers must go from small to large.');
          last = t.upTo;
        }
      });
    }
    if (p.of === undefined) { if (!selfUnits) err(`${path}.of`, 'Say which quantity or size question this rate is for.'); }
    else {
      const t = byId.get(p.of);
      if (!t) err(`${path}.of`, `There is no question with the id "${String(p.of).slice(0, 40)}".`);
      else if (!NUMERIC.includes(t.f.type)) err(`${path}.of`, `"${p.of}" does not give a number.`);
    }
  };

  cfg.fields.forEach((f, i) => {
    if (!isObj(f)) return;
    const path = `fields[${i}]`;
    if (!TYPES.includes(f.type)) {
      const hint = near(String(f.type), TYPES);
      err(`${path}.type`, `Use one of: ${TYPES.join(', ')}.` + (hint ? ` Did you mean "${hint}"?` : ''));
      return;
    }
    keys(f, COMMON.concat(FIELD_KEYS[f.type]), path);
    text(f.label, `${path}.label`);
    text(f.help, `${path}.help`, { optional: true, max: 500 });
    bool(f.required, `${path}.required`);
    bool(f.extra, `${path}.extra`);
    if (f.showIf !== undefined) condition(f.showIf, `${path}.showIf`, i);

    const listKey = f.type === 'box' ? 'items' : 'options';
    if (['choice', 'multi', 'box'].includes(f.type)) {
      const list = listOf(f);
      if (!Array.isArray(list) || !list.length) { err(`${path}.${listKey}`, `Add at least one ${f.type === 'box' ? 'item' : 'option'}.`); return; }
      if (list.length > 100) err(`${path}.${listKey}`, 'Use at most 100.');
      const seen = new Set();
      list.forEach((o, n) => {
        const op = `${path}.${listKey}[${n}]`;
        if (!isObj(o)) { err(op, 'This must be a group in { }.'); return; }
        keys(o, ['id', 'label', 'help', 'price', 'showIf', 'image', 'soldOut'].concat(f.type === 'box' ? ['max'] : []), op);
        if (id(o.id, `${op}.id`, seen)) seen.add(o.id);
        text(o.label, `${op}.label`);
        text(o.help, `${op}.help`, { optional: true, max: 500 });
        price(o.price, `${op}.price`, f, f.type === 'box' ? 'item' : 'option');
        if (o.showIf !== undefined) condition(o.showIf, `${op}.showIf`, i);
        bool(o.soldOut, `${op}.soldOut`);
        if (o.image !== undefined) pictures += image(o.image, `${op}.image`);
        if (o.max !== undefined && f.type === 'box') num(o.max, `${op}.max`, { min: 1, max: MAX_UNITS, whole: true });
      });
      if (f.required && list.every((o) => isObj(o) && o.soldOut)) err(`${path}.${listKey}`, 'Everything here is sold out, so nobody could answer. Bring one back, or let customers skip this question.');
      else if (f.type !== 'choice') {
        const okMin = f.min === undefined || num(f.min, `${path}.min`, { max: MAX_UNITS, whole: true });
        const okMax = f.max === undefined || num(f.max, `${path}.max`, { min: 1, max: MAX_UNITS, whole: true });
        if (okMin && okMax && f.min !== undefined && f.max !== undefined && f.min > f.max) err(`${path}.min`, '"min" is larger than "max".');
        const left = list.filter((o) => isObj(o) && !o.soldOut);
        const most = f.type === 'multi' ? left.length
          : left.every((o) => o.max !== undefined) ? left.reduce((s, o) => s + o.max, 0) : Infinity;
        if (okMin && f.min > most) err(`${path}.min`, `Customers can pick only ${most} here, so they could never reach ${f.min}.`);
      }
      if (f.default !== undefined) {
        if (f.type === 'multi' && !Array.isArray(f.default)) err(`${path}.default`, 'This must be a list of option ids.');
        else if (f.type === 'choice' && typeof f.default !== 'string') err(`${path}.default`, 'This must be one option id.');
        else for (const d of [].concat(f.default)) {
          if (!seen.has(d)) err(`${path}.default`, `There is no option with the id "${String(d).slice(0, 40)}".`);
          else if (list.some((o) => isObj(o) && o.id === d && o.soldOut)) err(`${path}.default`, 'The option chosen at the start is sold out. Choose another one.');
        }
      }
    }
    if (f.type === 'quantity' || f.type === 'size') {
      const o = { max: MAX_UNITS, places: 3 };
      const okMin = f.min === undefined || num(f.min, `${path}.min`, o);
      const okMax = f.max === undefined || num(f.max, `${path}.max`, { ...o, above: true });
      if (f.step !== undefined) num(f.step, `${path}.step`, { ...o, above: true });
      if (okMin && okMax && f.min !== undefined && f.max !== undefined && f.min > f.max) err(`${path}.min`, '"min" is larger than "max".');
      if (f.default !== undefined) {
        if (f.dimensions) err(`${path}.default`, 'A size with length and width cannot have a default.');
        else if (num(f.default, `${path}.default`, o)
          && ((f.min !== undefined && f.default < f.min) || (f.max !== undefined && f.default > f.max))) err(`${path}.default`, 'This is outside "min" and "max".');
      }
      text(f.unit, `${path}.unit`, { optional: true, max: 40 });
      text(f.unitOne, `${path}.unitOne`, { optional: true, max: 40 });
      bool(f.dimensions, `${path}.dimensions`);
      if (isObj(f.price) && own(f.price, 'of')) err(`${path}.price.of`, 'Leave "of" out here. The price already uses this question\'s own number.');
      else price(f.price, `${path}.price`, f, 'field');
    }
    if (f.type === 'date') {
      const okMin = f.minDays === undefined || num(f.minDays, `${path}.minDays`, { max: 365, whole: true });
      const okMax = f.maxDays === undefined || num(f.maxDays, `${path}.maxDays`, { min: 1, max: 730, whole: true });
      if (okMin && okMax && f.minDays !== undefined && f.maxDays !== undefined && f.minDays > f.maxDays) err(`${path}.minDays`, '"minDays" is larger than "maxDays", so no date could be picked.');
      if (f.closedDays !== undefined) {
        const d = f.closedDays;
        if (!Array.isArray(d) || d.some((x) => !WEEKDAYS.includes(x))) err(`${path}.closedDays`, `This must be a list of days, written as: ${WEEKDAYS.join(', ')}.`);
        else if (new Set(d).size !== d.length) err(`${path}.closedDays`, 'List each day once.');
        else if (d.length === 7) err(`${path}.closedDays`, 'Leave at least one day open.');
      }
      if (f.closedDates !== undefined) {
        const d = f.closedDates;
        if (!Array.isArray(d) || d.length > 366) err(`${path}.closedDates`, 'This must be a list of up to 366 dates.');
        else d.forEach((x, n) => { if (!isRealDate(x)) err(`${path}.closedDates[${n}]`, 'Write the date as year-month-day, such as 2027-01-26.'); });
      }
    }
    if (f.type === 'text') {
      if (f.maxLength !== undefined) num(f.maxLength, `${path}.maxLength`, { min: 1, max: 1000, whole: true });
      bool(f.multiline, `${path}.multiline`);
      text(f.placeholder, `${path}.placeholder`, { optional: true });
      price(f.price, `${path}.price`, f, 'field');
    }
  });

  if (pictures > MAX_PICTURES) err('fields', 'The pictures are too large together. Use fewer, or add them again in the editor, which makes them small.');

  // Discounts
  if (cfg.discountMode !== undefined && !['best', 'all'].includes(cfg.discountMode)) err('discountMode', 'Use "best" or "all".');
  if (cfg.discounts !== undefined) {
    if (!Array.isArray(cfg.discounts) || cfg.discounts.length > 30) err('discounts', 'This must be a list of up to 30 discounts.');
    else { const codes = new Set(); cfg.discounts.forEach((d, i) => {
      const path = `discounts[${i}]`;
      if (!isObj(d)) { err(path, 'Each discount must be a group in { }.'); return; }
      keys(d, ['label', 'percent', 'amount', 'maxAmount', 'when', 'code'], path);
      if (d.code !== undefined) {
        const c = cleanCode(d.code);
        if (typeof d.code !== 'string' || !/^[A-Z0-9-]{3,20}$/.test(c)) err(`${path}.code`, 'Use 3 to 20 letters, digits or hyphens, such as DIWALI10.');
        else if (codes.has(c)) err(`${path}.code`, `The code "${c}" is used twice. Each one must be different.`);
        codes.add(c);
      }
      text(d.label, `${path}.label`, { optional: true });
      if (own(d, 'percent') === own(d, 'amount')) err(path, 'Use either "percent" or "amount", not both.');
      else if (own(d, 'percent')) num(d.percent, `${path}.percent`, { above: true, max: 100 });
      else amount(d.amount, `${path}.amount`, { above: true });
      if (d.maxAmount !== undefined) {
        if (!own(d, 'percent')) err(`${path}.maxAmount`, 'This goes only with "percent".');
        amount(d.maxAmount, `${path}.maxAmount`, { above: true });
      }
      if (d.when === undefined) return;
      if (!isObj(d.when)) { err(`${path}.when`, 'Use { "subtotalAtLeast": 5000 } or { "field": "guests", "atLeast": 50 }.'); return; }
      if (own(d.when, 'subtotalAtLeast')) {
        keys(d.when, ['subtotalAtLeast'], `${path}.when`);
        amount(d.when.subtotalAtLeast, `${path}.when.subtotalAtLeast`);
        return;
      }
      keys(d.when, ['field', 'atLeast'], `${path}.when`);
      const t = byId.get(d.when.field);
      if (!t) err(`${path}.when.field`, `There is no question with the id "${String(d.when.field).slice(0, 40)}".`);
      else if (!NUMERIC.includes(t.f.type)) err(`${path}.when.field`, `"${d.when.field}" does not give a number.`);
      else if (num(d.when.atLeast, `${path}.when.atLeast`) && typeof t.f.max === 'number' && d.when.atLeast > t.f.max) {
        err(`${path}.when.atLeast`, `"${d.when.field}" allows at most ${t.f.max}, so nobody could reach this.`);
      }
    }); }
  }
  return { errors, warnings };
}

export { own, isObj };
