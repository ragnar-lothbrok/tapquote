// The editor. It changes one plain config object and shows it with the real widget.
/* global TapQuote */
const $ = (id) => document.getElementById(id);
const CDN = `https://cdn.jsdelivr.net/gh/ragnar-lothbrok/tapquote@v${TapQuote.version}/dist/tapquote.min.js`;
const KEY = 'tapquote-editor';
const TEMPLATES = { cake: 'Cake', hamper: 'Gift hamper', painting: 'Home painting', event: 'Event package', website: 'Website project' };
// Settings that the published script does not know yet. Code that loads it must not use them.
// Empty this list when a new version is tagged.
const UNRELEASED = {
  'sold-out options': (c) => c.fields.some((f) => [...(f.options || []), ...(f.items || [])].some((o) => 'soldOut' in o)),
  'discount codes': (c) => (c.discounts || []).some((d) => 'code' in d),
  'keeping answers after a reload': (c) => 'remember' in c,
  'the shop\'s time zone': (c) => 'timeZone' in c.shop,
};
const ZONES = ['Asia/Kolkata', 'Asia/Kathmandu', 'Asia/Dhaka', 'Asia/Colombo', 'Asia/Dubai', 'Asia/Singapore', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Australia/Sydney'];
const TYPES = {
  choice: 'Pick one', multi: 'Pick any number', quantity: 'Quantity', size: 'Size or area', box: 'Fill a box', text: 'Text', date: 'Date',
};
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'AUD', 'CAD', 'NPR', 'LKR', 'BDT', 'JPY', 'KWD'];
const clone = (x) => JSON.parse(JSON.stringify(x));
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

let cfg;
let form;
let editLang = 'en';
let undoStack = [];
let openId = null;
let timer;
let unsaved = false;
let settled = ''; // the form as it was after the last change, for undo
let touching = null; // the box being used now
let typingIn = null; // the box the latest undo step belongs to

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (['value', 'checked', 'open', 'disabled', 'className'].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) if (c !== null && c !== undefined && c !== '' && c !== false) e.append(c);
  return e;
}
let toastTimer;
function toast(t) { $('toast').textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 4000); }

// ---- State ----
const main = () => cfg.language || 'en';
const textOf = (v, l = main()) => (isObj(v) ? v[l] || '' : l === main() ? v || '' : '');
const nameOf = (f) => textOf(f.label) || f.id;
function putText(o, k, val) {
  const old = o[k];
  if (editLang === main() && !isObj(old)) { if (val || k === 'label' || k === 'title') o[k] = val; else delete o[k]; return; }
  const t = isObj(old) ? old : { [main()]: old || '' };
  if (val || editLang === main()) t[editLang] = val; else delete t[editLang];
  const keys = Object.keys(t);
  if (!Object.values(t).some(Boolean) && k !== 'label' && k !== 'title') delete o[k];
  else o[k] = keys.length === 1 && keys[0] === main() ? t[main()] : t;
}
const freshId = (prefix, used) => { let n = 1; while (used.includes(prefix + n)) n++; return prefix + n; };

const showUndo = () => { for (const b of document.querySelectorAll('.undo')) b.disabled = !undoStack.length; };
function remember(json) {
  undoStack.push(json);
  if (undoStack.length > 50) undoStack.shift();
}
/** Call after typing in a box: updates the preview, not the editor. All typing in one box is one undo step. */
function typed() {
  const now = JSON.stringify(cfg);
  if (now !== settled && (!typingIn || typingIn !== touching)) { remember(settled); typingIn = touching; showUndo(); }
  settled = now;
  clearTimeout(timer);
  timer = setTimeout(check, 250);
}
/** Call to change the shape of the form: adds an undo step and redraws. */
function change(fn, focus) {
  remember(JSON.stringify(cfg));
  fn();
  draw();
  if (focus) { const e = document.querySelector(focus); if (e) e.focus(); }
}

function problemName(path) {
  const m = /^fields\[(\d+)\](?:\.(options|items)\[(\d+)\])?/.exec(path);
  if (m) {
    const f = cfg.fields[m[1]];
    let t = `Question ${Number(m[1]) + 1}${isObj(f) ? ` (${nameOf(f)})` : ''}`;
    if (m[2]) t += `, ${m[2] === 'items' ? 'item' : 'option'} ${Number(m[3]) + 1}`;
    return t;
  }
  const d = /^discounts\[(\d+)\]/.exec(path);
  if (d) return `Discount ${Number(d[1]) + 1}`;
  return { 'shop.whatsapp': 'WhatsApp number', 'shop.name': 'Shop name', title: 'Form title', fields: 'Questions', minimumCharge: 'Minimum charge', currency: 'Currency' }[path] || path || 'Form';
}
const unreleased = () => Object.keys(UNRELEASED).filter((k) => UNRELEASED[k](cfg));
function check() {
  clearTimeout(timer);
  const { errors, warnings } = TapQuote.validate(cfg);
  const list = (cls, title, items) => items.length > 0 && h('div', { className: cls, role: cls === 'bad' ? 'alert' : undefined }, h('strong', null, title),
    h('ul', null, items.slice(0, 12).map((e) => h('li', null, `${problemName(e.path)}: ${e.message}`))));
  const all = [list('bad', 'Please fix these', errors), list('warn', 'Before you publish', warnings)].filter(Boolean);
  const key = JSON.stringify([errors, warnings]);
  // Only touch the list when it changes, so screen readers do not repeat it.
  if ($('problems').dataset.key !== key) { $('problems').dataset.key = key; $('problems').replaceChildren(...all); }
  const ahead = errors.length ? [] : unreleased();
  const wait = $('wait');
  if (wait) {
    wait.hidden = !ahead.length;
    wait.textContent = ahead.length ? `Your form uses ${ahead.join(' and ')}. The published script does not have that yet, so the code to copy is not ready for this form. Download a ready page works now, because it carries its own script.` : '';
  }
  $('stale').hidden = errors.length === 0;
  $('stale').textContent = form ? 'Showing the last version that worked. Fix the problems in the list to update it.' : 'The preview appears once the problems in the list are fixed.';
  if (!errors.length) {
    if (form) form.update(clone(cfg)); else form = TapQuote.mount($('preview'), clone(cfg));
  }
  const json = $('json');
  if (json && document.activeElement !== json) json.value = JSON.stringify(cfg, null, 2);
  try { localStorage.setItem(KEY, JSON.stringify(cfg)); unsaved = false; } catch {
    // Private mode, or too many pictures for the browser's storage.
    if (!unsaved) toast('This browser could not save your work. Use "Save a copy of my form" to keep it.');
    unsaved = true;
  }
  return errors.length === 0;
}

// ---- Small controls ----
const field = (label, control, help) => h('label', { class: 'fl' }, h('span', null, label), control, help && h('small', null, help));
const text = (label, o, k, { help, long, max = 200 } = {}) => {
  const i = h(long ? 'textarea' : 'input', { value: textOf(o[k], editLang), maxlength: max, rows: long ? 2 : undefined, lang: editLang, placeholder: editLang !== main() ? textOf(o[k]) : undefined, oninput: () => { putText(o, k, i.value); typed(); } });
  return field(label, i, help);
};
const number = (label, o, k, { help, step = 'any', min = 0, after, scale } = {}) => {
  const show = scale ? scale.show(o[k]) : o[k];
  const i = h('input', {
    type: 'number', step, min: min === null ? undefined : min, value: show === undefined ? '' : show, inputmode: 'decimal',
    oninput: () => {
      if (i.value === '') delete o[k]; else o[k] = scale ? scale.read(Number(i.value)) : Number(i.value);
      if (after) after();
      typed();
    },
  });
  return field(label, i, help);
};
const select = (label, value, options, onpick, help) => {
  const s = h('select', { onchange: () => onpick(s.value) }, options.map(([v, t]) => { const o = h('option', { value: v }, t); o.selected = v === value; return o; }));
  return field(label, s, help);
};
const tick = (label, on, fn) => h('label', { class: 'ck' }, h('input', { type: 'checkbox', checked: on, onchange: (e) => fn(e.target.checked) }), h('span', null, label));
const button = (label, onclick, props) => h('button', { type: 'button', class: 'small', onclick, ...props }, label);
const flag = (label, o, k) => tick(label, !!o[k], (on) => { if (on) o[k] = true; else delete o[k]; typed(); });

const percent = {
  show: (m) => (m === undefined ? undefined : Number(((m - 1) * 100).toFixed(4))),
  read: (p) => Number((1 + p / 100).toFixed(6)),
};
const NUMERIC = ['quantity', 'size', 'box', 'multi'];

// ---- Prices ----
function priceEditor(o, f, where) {
  const simple = where === 'item' || f.type === 'text';
  const unitless = `Price (${cfg.currency})`;
  if (simple) return number(unitless, o, 'price', { help: f.type === 'text' ? 'Charged once if the customer writes something. Leave empty for free.' : 'For one piece' });
  const self = where === 'field';
  const p = o.price;
  const kind = p === undefined ? 'free' : typeof p !== 'object' ? (self ? 'unit' : 'fixed') : p.tiers ? 'tiers' : p.multiply === 'answer' ? 'answer' : p.multiply !== undefined ? 'change' : 'unit';
  const sources = cfg.fields.filter((x) => NUMERIC.includes(x.type));
  const kinds = [['free', 'No extra charge']];
  if (!self) kinds.push(['fixed', 'Fixed amount']);
  if (self || sources.length || kind === 'unit') kinds.push(['unit', self ? 'Price per unit' : 'Price per unit of another answer']);
  if (self || sources.length || kind === 'tiers') kinds.push(['tiers', 'Price per unit, cheaper in bulk']);
  if (!f.extra || kind === 'change') kinds.push(['change', 'Raise or lower the price by a percentage']);
  if (self && f.type === 'quantity' && (!f.extra || kind === 'answer')) kinds.push(['answer', 'Multiply the whole price by this number']);
  const pick = (k) => change(() => {
    const of = self ? {} : { of: (p && p.of) || sources[0]?.id };
    if (k === 'free') delete o.price;
    if (k === 'fixed') o.price = 100;
    if (k === 'unit') o.price = self ? 10 : { perUnit: 10, ...of };
    if (k === 'tiers') o.price = { ...of, tiers: [{ upTo: 10, rate: 10 }, { rate: 9 }] };
    if (k === 'change') o.price = { multiply: 1.1 };
    if (k === 'answer') { o.price = { multiply: 'answer' }; if (!f.min) delete f.min; }
  });
  const out = [select('How it is priced', kind, kinds, pick)];
  const source = () => !self && select('Multiply by the answer to', p.of || '', sources.map((x) => [x.id, nameOf(x)]), (v) => { p.of = v; typed(); });
  if (kind === 'fixed') out.push(number(unitless, o, 'price'));
  if (kind === 'unit') out.push(isObj(p) ? number(`Price per unit (${cfg.currency})`, p, 'perUnit') : number(`Price per unit (${cfg.currency})`, o, 'price'), source());
  if (kind === 'change') {
    const others = cfg.fields.filter((x) => x.id !== f.id && !x.extra);
    const on = p.on || [];
    const opts = [['', 'The whole price so far'], ...others.map((x) => [x.id, `Only “${nameOf(x)}”`])];
    if (on.length > 1) opts.push(['*', 'Several questions (set in the JSON)']);
    out.push(h('div', { class: 'two' }, number('Change in %', p, 'multiply', { min: null, scale: percent, help: '10 adds 10%. -10 takes 10% off.' }),
      select('Applies to', on.length > 1 ? '*' : on[0] || '', opts, (v) => { if (v === '*') return; if (v) p.on = [v]; else delete p.on; typed(); })));
  }
  if (kind === 'tiers') {
    out.push(source());
    out.push(h('div', null, p.tiers.map((t, i) => {
      const last = i === p.tiers.length - 1;
      return h('div', { class: 'tier' }, last ? field('Up to', h('input', { value: 'more', disabled: true })) : number('Up to', t, 'upTo'), number(`Rate (${cfg.currency})`, t, 'rate'),
        button('✕', () => change(() => { p.tiers.splice(i, 1); delete p.tiers[p.tiers.length - 1].upTo; }), { 'aria-label': `Remove step ${i + 1}`, disabled: p.tiers.length < 2 }));
    }), button('Add a step', () => change(() => {
      const last = p.tiers[p.tiers.length - 1];
      const before = p.tiers.length > 1 ? p.tiers[p.tiers.length - 2].upTo : 0;
      last.upTo = (before || 0) + 10;
      p.tiers.push({ rate: last.rate });
    }))));
    out.push(select('How the steps work', p.mode || 'whole', [['whole', 'All units get the rate of the step reached'], ['slab', 'Each part is charged at its own rate']], (v) => { if (v === 'slab') p.mode = v; else delete p.mode; typed(); }));
  }
  return h('div', { class: 'g' }, out);
}

// ---- Show or hide ----
function conditionEditor(o, index) {
  const before = cfg.fields.slice(0, index);
  const c = o.showIf;
  if (!before.length && !c) return null;
  const ops = c ? ['is', 'not', 'atLeast', 'atMost', 'answered'].filter((k) => k in c) : [];
  const remove = button('Always show', () => change(() => { delete o.showIf; }));
  if (c && (c.all || c.any || ops.length > 1 || [].concat(c.is || c.not || []).length > 1)) {
    return h('div', null, h('p', { class: 'tip' }, 'This has a detailed show rule. Change it in the JSON at the bottom.'), remove);
  }
  const start = (id) => {
    const f = cfg.fields.find((x) => x.id === id);
    if (['choice', 'multi'].includes(f.type)) return { field: id, is: f.options[0].id };
    if (NUMERIC.includes(f.type)) return { field: id, atLeast: 1 };
    return { field: id, answered: true };
  };
  const out = [select('When to show this', c ? c.field : '', [['', 'Always'], ...before.map((f) => [f.id, `Depends on “${nameOf(f)}”`])], (v) => change(() => { if (v) o.showIf = start(v); else delete o.showIf; }))];
  const ref = c && cfg.fields.find((f) => f.id === c.field);
  if (ref && ops.length) {
    const op = ops[0];
    if (['choice', 'multi'].includes(ref.type)) {
      const now = [].concat(c[op])[0];
      out.push(h('div', { class: 'two' }, select('Show if the answer', op, [['is', 'is'], ['not', 'is not']], (v) => { const x = c[op]; change(() => { delete c[op]; c[v] = x; }); }),
        select('Option', now, ref.options.map((x) => [x.id, nameOf(x)]), (v) => { c[op] = v; typed(); })));
    } else if (NUMERIC.includes(ref.type)) {
      out.push(h('div', { class: 'two' }, select('Show if the number is', op, [['atLeast', 'at least'], ['atMost', 'at most']], (v) => { const x = c[op]; change(() => { delete c[op]; c[v] = x; }); }), number('Number', c, op)));
    } else out.push(select('Show if the customer', String(c.answered), [['true', 'filled it in'], ['false', 'left it empty']], (v) => { c.answered = v === 'true'; typed(); }));
  }
  return h('div', { class: 'g' }, out);
}

// ---- Questions ----
/** Takes out everything that points at a question or option that is being deleted. */
function forget(fieldId, optionId) {
  const points = (c) => c && (c.all || c.any ? [...(c.all || []), ...(c.any || [])].some(points)
    : c.field === fieldId && (optionId === undefined || [].concat(c.is ?? c.not ?? []).includes(optionId)));
  const owners = cfg.fields.flatMap((f) => [f, ...(f.options || f.items || [])]);
  for (const o of owners) {
    if (points(o.showIf)) delete o.showIf;
    if (optionId !== undefined || !isObj(o.price)) continue;
    if (o.price.of === fieldId) delete o.price;
    else if (o.price.on) { o.price.on = o.price.on.filter((x) => x !== fieldId); if (!o.price.on.length) delete o.price; }
  }
  if (optionId === undefined && cfg.discounts) cfg.discounts = cfg.discounts.filter((d) => !d.when || d.when.field !== fieldId);
}
const move = (list, i, by) => { const [x] = list.splice(i, 1); list.splice(i + by, 0, x); };

function newField(type) {
  const id = freshId('q', cfg.fields.map((f) => f.id));
  const f = { id, type, label: `New question: ${TYPES[type].toLowerCase()}` };
  if (type === 'choice' || type === 'multi') f.options = [{ id: 'o1', label: 'First option', price: 100 }, { id: 'o2', label: 'Second option', price: 200 }];
  if (type === 'box') Object.assign(f, { min: 2, max: 6, items: [{ id: 'o1', label: 'First item', price: 50 }, { id: 'o2', label: 'Second item', price: 80 }] });
  if (type === 'quantity') Object.assign(f, { min: 1, max: 100, price: 10 });
  if (type === 'size') Object.assign(f, { unit: 'sq ft', price: 10 });
  if (type === 'text') f.maxLength = 100;
  return f;
}

// ---- Pictures ----
/** Cuts a photo to a small square and returns it as text that can sit inside the config. */
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(200, side);
    const g = canvas.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  } finally { URL.revokeObjectURL(url); }
}
function pictureEditor(o, name) {
  const file = h('input', {
    type: 'file', accept: 'image/png,image/jpeg,image/webp',
    onchange: async () => {
      if (!file.files[0]) return;
      const before = cfg;
      try {
        const data = await shrink(file.files[0]);
        if (cfg === before) change(() => { o.image = data; }); // the form may have been replaced while the photo was read
      } catch { toast('That picture could not be read. Try a JPG or PNG file.'); }
    },
  });
  const typed = o.image && !o.image.startsWith('data:');
  return h('div', { class: 'pic' },
    o.image && !typed && h('img', { src: o.image, alt: `Picture of ${name}`, width: 56, height: 56 }),
    h('div', null, field(o.image ? 'Change the picture' : 'Picture, if you want one', file, typed ? `Now uses the file ${o.image} on your website.` : 'It is made small and kept inside your form. It is not sent anywhere.'),
      o.image && button('Remove the picture', () => change(() => { delete o.image; }), { 'aria-label': `Remove the picture of ${name}` })));
}

// ---- Dates ----
const WEEK = [['mon', 'Monday'], ['tue', 'Tuesday'], ['wed', 'Wednesday'], ['thu', 'Thursday'], ['fri', 'Friday'], ['sat', 'Saturday'], ['sun', 'Sunday']];
function dateEditor(f) {
  const days = f.closedDays || [];
  const dates = f.closedDates || [];
  const pick = h('input', { type: 'date' });
  const until = h('input', { type: 'date' });
  const nextDay = (iso, n = 1) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
  // Days in a row are listed as one holiday.
  const runs = [];
  for (const d of dates.filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)).slice().sort()) { const r = runs.at(-1); if (r && nextDay(r[1]) === d) r[1] = d; else runs.push([d, d]); }
  const longDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return [
    h('div', { class: 'two' }, number('Days of notice you need', f, 'minDays', { step: 1, help: 'Empty or 0 lets customers pick today.' }),
      number('How many days ahead they can book', f, 'maxDays', { step: 1, min: 1, help: 'Empty means no limit.' })),
    h('fieldset', { class: 'days' }, h('legend', null, 'Closed every week on'), WEEK.map(([k, n]) => tick(n, days.includes(k), (on) => {
      const next = WEEK.map(([d]) => d).filter((d) => (d === k ? on : days.includes(d)));
      change(() => { if (next.length) f.closedDays = next; else delete f.closedDays; });
    }))),
    h('div', null, h('div', { class: 'two' }, field('Closed on', pick), field('Until, for a longer holiday', until)), button('Add these dates', () => {
      if (!pick.value) { toast('Choose the first day you are closed.'); return; }
      const end = until.value || pick.value;
      if (end < pick.value) { toast('The last day is before the first day.'); return; }
      const next = new Set(dates);
      for (let d = pick.value; d <= end && next.size <= 366; d = nextDay(d)) next.add(d);
      if (next.size > 366) { toast('That is too many closed dates. The most is 366.'); return; }
      change(() => { f.closedDates = [...next].sort(); });
    }, { style: 'margin-top:10px' }),
    dates.length > 0 && h('ul', { class: 'chips' }, runs.map(([a, b]) => [a, b, a === b ? longDate(a) : `${longDate(a)} to ${longDate(b)}`]).map(([a, b, name]) => h('li', null, name, button('Remove', () => change(() => {
      f.closedDates = dates.filter((x) => x < a || x > b);
      if (!f.closedDates.length) delete f.closedDates;
    }), { 'aria-label': `Remove ${name}` }))))),
  ];
}

function optionEditor(f, index, list, i) {
  const o = list[i];
  const item = f.type === 'box';
  const word = item ? 'item' : 'option';
  const dflt = [].concat(f.default || []);
  return h('div', { class: 'op', role: 'group', 'aria-label': `${word} ${i + 1}` },
    text(`Name of ${word} ${i + 1}`, o, 'label'),
    priceEditor(o, f, item ? 'item' : 'option'),
    pictureEditor(o, `${word} ${i + 1}`),
    tick('Sold out for now', !!o.soldOut, (on) => change(() => {
      if (!on) { delete o.soldOut; return; }
      o.soldOut = true;
      if (f.default === o.id) delete f.default;
      if (Array.isArray(f.default)) { f.default = f.default.filter((x) => x !== o.id); if (!f.default.length) delete f.default; }
    })),
    item && number('Most of this item in one box', o, 'max', { step: 1, min: 1, help: 'Leave empty for no limit' }),
    !item && !o.soldOut && tick('Chosen at the start', dflt.includes(o.id), (on) => change(() => {
      if (f.type === 'choice') { if (on) f.default = o.id; else delete f.default; } else {
        f.default = on ? [...dflt, o.id] : dflt.filter((x) => x !== o.id);
        if (!f.default.length) delete f.default;
      }
    })),
    h('details', { class: 'more', open: !!o.showIf }, h('summary', null, 'Note and when to show'), h('div', { class: 'g' }, text('Small note under it', o, 'help', { max: 500 }), conditionEditor(o, index))),
    h('div', { class: 'tools' }, button('Up', () => change(() => move(list, i, -1)), { disabled: i === 0, 'aria-label': `Move ${word} ${i + 1} up` }),
      button('Down', () => change(() => move(list, i, 1)), { disabled: i === list.length - 1, 'aria-label': `Move ${word} ${i + 1} down` }),
      button('Delete', () => change(() => {
        list.splice(i, 1);
        forget(f.id, o.id);
        if (f.type === 'choice' && f.default === o.id) delete f.default;
        if (Array.isArray(f.default)) { f.default = f.default.filter((x) => x !== o.id); if (!f.default.length) delete f.default; }
      }), { class: 'small del', disabled: list.length < 2, 'aria-label': `Delete ${word} ${i + 1}` })));
}

function fieldEditor(f, i) {
  const list = f.type === 'box' ? f.items : f.options;
  const counts = f.type === 'multi' || f.type === 'box';
  const sized = f.type === 'quantity' || f.type === 'size';
  const title = h('span', null, `${i + 1}. ${nameOf(f)}`);
  const name = text('Question', f, 'label');
  name.querySelector('input').addEventListener('input', () => { title.textContent = `${i + 1}. ${nameOf(f)}`; });
  const box = h('details', { class: 'q', open: openId === f.id, id: `q-${f.id}`, ontoggle: () => { if (box.open) openId = f.id; else if (openId === f.id) openId = null; } },
    h('summary', null, title, h('small', null, TYPES[f.type] + (list ? `, ${list.length} ${f.type === 'box' ? 'items' : 'options'}` : '') + (f.showIf ? ', shown only sometimes' : ''))),
    h('div', { class: 'in' }, name, text('Help text', f, 'help', { max: 500 }),
      flag('The customer must answer this', f, 'required'),
      sized && h('div', { class: 'two' }, number('Smallest', f, 'min'), number('Largest', f, 'max'), number('In steps of', f, 'step'), !f.dimensions && number('Starts at', f, 'default')),
      sized && h('div', { class: 'two' }, text('Unit, such as guests', f, 'unit', { max: 40 }), text('For one, such as guest', f, 'unitOne', { max: 40 })),
      f.type === 'size' && tick('Ask for length and width', !!f.dimensions, (on) => change(() => { if (on) { f.dimensions = true; delete f.default; } else delete f.dimensions; })),
      sized && priceEditor(f, f, 'field'),
      counts && h('div', { class: 'two' }, number('Pick at least', f, 'min', { step: 1 }), number('Pick at most', f, 'max', { step: 1 })),
      f.type === 'text' && h('div', { class: 'two' }, number('Longest text allowed', f, 'maxLength', { step: 1, min: 1 }), priceEditor(f, f, 'field')),
      f.type === 'text' && flag('Allow more than one line', f, 'multiline'),
      f.type === 'date' && dateEditor(f),
      list && list.map((o, n) => optionEditor(f, i, list, n)),
      list && h('div', null, button(f.type === 'box' ? 'Add an item' : 'Add an option', () => change(() => {
        list.push({ id: freshId('o', list.map((x) => x.id)), label: f.type === 'box' ? 'New item' : 'New option', price: 100 });
      }))),
      f.type !== 'date' && h('div', null, tick('Add this at the very end, like delivery', !!f.extra, (on) => change(() => { if (on) f.extra = true; else delete f.extra; })),
        h('small', { class: 'tip' }, 'It is then left out of discounts and percentage changes.')),
      conditionEditor(f, i),
      h('div', { class: 'tools' }, button('Move up', () => change(() => move(cfg.fields, i, -1)), { disabled: i === 0 }),
        button('Move down', () => change(() => move(cfg.fields, i, 1)), { disabled: i === cfg.fields.length - 1 }),
        button('Copy', () => change(() => { const c = clone(f); c.id = freshId('q', cfg.fields.map((x) => x.id)); cfg.fields.splice(i + 1, 0, c); openId = c.id; })),
        button('Delete question', () => { change(() => { cfg.fields.splice(i, 1); forget(f.id); }); toast('Question deleted. Use Undo to bring it back.'); }, { class: 'small del', disabled: cfg.fields.length < 2 }))));
  return box;
}

// ---- Discounts ----
const freshCode = () => { const used = cfg.discounts.map((d) => String(d.code).toUpperCase()); let n = 10; while (used.includes(`OFFER${n}`)) n++; return `OFFER${n}`; };
function codeBox(d) {
  const i = h('input', { value: d.code, maxlength: 20, autocomplete: 'off', spellcheck: 'false', oninput: () => { d.code = i.value.toUpperCase(); typed(); } });
  return field('Code', i, 'For example DIWALI10. A code is not a secret: someone who knows how can read it in your page.');
}
function discountEditor(d, i) {
  const w = d.when;
  const sources = cfg.fields.filter((x) => NUMERIC.includes(x.type));
  const kind = d.percent !== undefined || d.amount === undefined ? 'percent' : 'amount';
  return h('div', { class: 'op', role: 'group', 'aria-label': `Discount ${i + 1}` },
    h('div', { class: 'two' }, select('Take off', kind, [['percent', 'A percentage'], ['amount', 'A fixed amount']], (v) => change(() => { delete d.percent; delete d.amount; delete d.maxAmount; d[v] = v === 'percent' ? 10 : 100; })),
      number(kind === 'percent' ? 'Percent' : `Amount (${cfg.currency})`, d, kind), kind === 'percent' && number(`Never more than (${cfg.currency})`, d, 'maxAmount')),
    h('div', { class: 'two' }, select('When', !w ? '' : w.field || '$', [['', 'Always'], ['$', 'The price reaches'], ...sources.map((x) => [x.id, `“${nameOf(x)}” reaches`])], (v) => change(() => {
      if (!v) delete d.when; else d.when = v === '$' ? { subtotalAtLeast: 1000 } : { field: v, atLeast: 10 };
    })), w && (w.field ? number('Number', w, 'atLeast') : number(`Price (${cfg.currency})`, w, 'subtotalAtLeast'))),
    text('Name, if it has one', d, 'label'),
    tick('Customers must type a code', d.code !== undefined, (on) => change(() => { if (on) d.code = freshCode(); else delete d.code; })),
    d.code !== undefined && codeBox(d),
    h('div', { class: 'tools' }, button('Delete', () => change(() => { cfg.discounts.splice(i, 1); }), { class: 'small del', 'aria-label': `Delete discount ${i + 1}` })));
}

// ---- Export ----
// "<" is written as \u003c so that no text in the form can close the script tag.
const safeJson = (indent) => JSON.stringify(cfg, null, indent).replace(/</g, '\\u003c');
const embed = () => `<script src="${CDN}">\n${safeJson(1)}\n</script>`;
function download(name, type, body) {
  const a = h('a', { href: URL.createObjectURL(new Blob([body], { type })), download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const escapeHtml = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function wholePage() {
  const lib = (await (await fetch('dist/tapquote.min.js')).text()).replace(/<\/script/gi, '<\\/script');
  return `<!doctype html>
<html lang="${escapeHtml(main())}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(`${textOf(cfg.title)}, ${textOf(cfg.shop.name)}`)}</title>
<style>body{margin:0;padding:12px;font-family:system-ui,sans-serif;background:#f5f6f8}main{max-width:1000px;margin:0 auto}</style>
</head>
<body>
<main id="shop"></main>
<script>${lib}</script>
<script>TapQuote.mount(document.getElementById('shop'), ${safeJson()});</script>
</body>
</html>
`;
}
const guarded = (fn) => async () => {
  if (!check()) { toast('Please fix the problems first.'); $('problems').scrollIntoView({ block: 'center' }); return; }
  try { await fn(); } catch { toast('That did not work. Please try again.'); }
};
async function copyEmbed() {
  if (unreleased().length) { $('code').hidden = true; $('wait').scrollIntoView({ block: 'center' }); toast('This form needs a newer script. Download a ready page instead.'); return; }
  const code = embed();
  $('code').value = code;
  $('code').hidden = false;
  try { await navigator.clipboard.writeText(code); toast('Copied. Paste it into your page where the form should appear.'); } catch { $('code').focus(); $('code').select(); toast('Copy the selected code.'); }
}
function useJson(raw, message) {
  let next;
  try { next = JSON.parse(raw); } catch (e) { toast(`This is not valid JSON. ${e.message}`); return; }
  const { errors } = TapQuote.validate(next);
  if (errors.length) { toast(`Not used. ${errors[0].path}: ${errors[0].message}`); return; }
  change(() => { cfg = next; editLang = main(); openId = null; });
  toast(message);
}

// ---- Page ----
function draw() {
  const y = window.scrollY;
  const card = (title, ...kids) => h('section', { class: 'card' }, h('h2', null, title), kids);
  const others = (cfg.languages || []).filter((l) => l !== main());
  if (editLang !== main() && !others.includes(editLang)) editLang = main();
  const known = Object.entries(TapQuote.languages).map(([k, v]) => [k, v.languageName]);
  const langName = (l) => (TapQuote.languages[l] ? TapQuote.languages[l].languageName : l);
  if (!known.some(([k]) => k === main())) known.push([main(), main()]);
  const add = h('select', { 'aria-label': 'Kind of question' }, Object.entries(TYPES).map(([v, t]) => h('option', { value: v }, t)));
  const file = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => { if (file.files[0]) useJson(await file.files[0].text(), 'File opened.'); } });
  const json = h('textarea', { id: 'json', class: 'code', rows: 14, spellcheck: 'false', 'aria-label': 'JSON' });

  $('edit').replaceChildren(
    card('Start', h('div', { class: 'g w2' },
      select('Start from a sample', '', [['', 'Choose…'], ...Object.entries(TEMPLATES)], (v) => { if (v) load(v); }, 'This replaces your form. Undo brings it back.'),
      field('Or open a saved file', file))),
    h('div', { id: 'problems' }),
    card('Your shop', h('div', { class: 'g w2' },
      others.length > 0 && select('Write the words in', editLang, [main(), ...others].map((l) => [l, langName(l)]), (v) => { editLang = v; draw(); }),
      text('Shop name', cfg.shop, 'name'),
      field('WhatsApp number', h('input', { type: 'tel', value: cfg.shop.whatsapp, oninput: (e) => { cfg.shop.whatsapp = e.target.value; typed(); } }), 'With the country code: 91 and then your 10 digits'),
      text('Form title', cfg, 'title'), text('Short introduction', cfg, 'intro', { long: true, max: 1000 }), text('Note at the bottom', cfg, 'note', { long: true, max: 1000 }),
      select('Currency', cfg.currency, [...new Set([cfg.currency, ...CURRENCIES])].map((c) => [c, c]), (v) => change(() => { cfg.currency = v; })),
      select('Main language', main(), known, (v) => change(() => { cfg.language = v; if (cfg.languages) cfg.languages = [v, ...cfg.languages.filter((l) => l !== v)]; editLang = v; })),
      field('Colour', h('input', { type: 'color', value: (cfg.theme && cfg.theme.color) || '#0b6e4f', oninput: (e) => { cfg.theme = { color: e.target.value }; typed(); } }))),
    h('details', { class: 'more', open: !!(cfg.remember || cfg.shop.timeZone) }, h('summary', null, 'More settings'), h('div', { class: 'g' },
      select('Your time zone', cfg.shop.timeZone || '', [['', 'Use the customer\'s own clock'], ...[...new Set([cfg.shop.timeZone, ...ZONES])].filter(Boolean).map((z) => [z, z.replace(/_/g, ' ')])], (v) => change(() => { if (v) cfg.shop.timeZone = v; else delete cfg.shop.timeZone; }), 'Decides which day is today for date questions. Useful if customers order from other countries.'),
      h('div', null, tick('Keep answers if the page is reloaded', !!cfg.remember, (on) => change(() => { if (on) cfg.remember = true; else delete cfg.remember; })),
        h('small', { class: 'tip' }, 'They stay in the customer\'s own browser tab and go when the tab is closed.')))),
    known.filter(([k]) => k !== main()).map(([k, n]) => tick(`Let customers switch to ${n}`, others.includes(k), (on) => change(() => {
      const next = on ? [main(), ...others, k] : [main(), ...others.filter((l) => l !== k)];
      if (next.length > 1) cfg.languages = next; else delete cfg.languages;
    })))),
    card('Questions', cfg.fields.map(fieldEditor), h('div', { class: 'two' }, field('Add a question', add),
      button('Add', () => change(() => { const f = newField(add.value); cfg.fields.push(f); openId = f.id; }, `#q-${freshId('q', cfg.fields.map((f) => f.id))} input`), { class: 'btn' }))),
    card('Price rules', h('div', { class: 'g w2' },
      number(`Starting charge (${cfg.currency})`, cfg.base || { amount: undefined }, 'amount', { help: 'Added to every order. Leave empty for none.' }),
      cfg.base ? text('Name of the starting charge', cfg.base, 'label') : null,
      number(`Minimum charge (${cfg.currency})`, cfg, 'minimumCharge', { help: 'Smaller orders are raised to this.' })),
    h('h3', null, 'Discounts'), h('div', { class: 'g' }, (cfg.discounts || []).map(discountEditor),
      (cfg.discounts || []).length > 1 && select('If a customer earns more than one', cfg.discountMode || 'best', [['best', 'Use the biggest one'], ['all', 'Add them together']], (v) => { if (v === 'all') cfg.discountMode = v; else delete cfg.discountMode; typed(); }),
      h('div', null, button('Add a discount', () => change(() => { cfg.discounts = [...(cfg.discounts || []), { percent: 10, when: { subtotalAtLeast: 1000 } }]; })))),
    h('h3', null, 'Estimate'), tick('The price is only an estimate', !!cfg.estimate, (on) => change(() => { if (on) cfg.estimate = { below: 10, above: 10 }; else delete cfg.estimate; })),
    isObj(cfg.estimate) && h('div', { class: 'two' }, number('Could be lower by %', cfg.estimate, 'below'), number('Could be higher by %', cfg.estimate, 'above'), number(`Round the range to (${cfg.currency})`, cfg.estimate, 'roundTo'))),
    card('Put it on your site', h('p', { class: 'tip' }, 'If you have a website, copy the code and paste it into the page where the form should appear. If you do not, download a ready page. Customers can see it once someone puts that file online for you.'),
      h('div', { class: 'btns' }, h('button', { type: 'button', class: 'btn main', onclick: guarded(copyEmbed) }, 'Copy code for my website'),
        h('button', { type: 'button', class: 'btn', onclick: guarded(async () => download('price-form.html', 'text/html', await wholePage())) }, 'Download a ready page'),
        h('button', { type: 'button', class: 'btn', onclick: guarded(() => download('tapquote.json', 'application/json', `${JSON.stringify(cfg, null, 2)}\n`)) }, 'Save a copy of my form')),
      h('p', { id: 'wait', class: 'warn', role: 'status', hidden: true, style: 'margin-top:12px' }),
      h('textarea', { id: 'code', class: 'code', rows: 8, readonly: true, hidden: true, 'aria-label': 'Code for your website', style: 'margin-top:12px' }),
      h('details', { class: 'more' }, h('summary', null, 'Edit the JSON yourself'), json, h('p', { class: 'tools' }, button('Use this JSON', () => useJson(json.value, 'JSON applied.'))))),
  );
  // The starting charge has no group in the config until an amount is typed.
  const base = [...document.querySelectorAll('.fl')].find((e) => e.firstChild.textContent.startsWith('Starting charge'));
  base.querySelector('input').addEventListener('change', (e) => {
    const v = e.target.value;
    if (v !== '' && !cfg.base) change(() => { cfg.base = { label: 'Starting charge', amount: Number(v) }; });
    else if (v === '' && cfg.base) change(() => { delete cfg.base; });
  });
  settled = JSON.stringify(cfg);
  typingIn = null;
  showUndo();
  check();
  window.scrollTo(0, y);
}

async function load(name) {
  let next;
  try { next = await (await fetch(`templates/${name}.json`)).json(); } catch { toast('The sample could not be loaded. Check your connection and try again.'); return; }
  const go = () => { cfg = next; editLang = main(); openId = null; };
  if (cfg) change(go); else { go(); draw(); }
  if (form) form.update(clone(cfg), { reset: true });
}

const view = (v) => {
  $('cols').dataset.view = v;
  $('v-edit').setAttribute('aria-pressed', String(v === 'edit'));
  $('v-show').setAttribute('aria-pressed', String(v === 'show'));
  window.scrollTo(0, 0);
};
for (const type of ['input', 'change']) document.addEventListener(type, (e) => { touching = e.target; }, true);
$('v-edit').addEventListener('click', () => view('edit'));
$('v-show').addEventListener('click', () => view('show'));
for (const b of document.querySelectorAll('.undo')) b.addEventListener('click', () => { if (undoStack.length) { cfg = JSON.parse(undoStack.pop()); draw(); toast('Undone.'); } });
$('restart').addEventListener('click', () => { if (check()) form.update(clone(cfg), { reset: true }); });

/** Whether this editor can show a saved form. Mistakes are fine: they are listed for the owner to fix. */
const canEdit = (c) => isObj(c) && isObj(c.shop) && Array.isArray(c.fields) && c.fields.length > 0
  && c.fields.every((f) => isObj(f) && Object.prototype.hasOwnProperty.call(TYPES, f.type)
    && (!['choice', 'multi', 'box'].includes(f.type) || (Array.isArray(f.type === 'box' ? f.items : f.options) && (f.items || f.options).every(isObj))));

(async () => {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* start fresh */ }
  if (!canEdit(saved)) saved = null;
  const asked = new URLSearchParams(location.search).get('t');
  if (saved) { cfg = saved; editLang = main(); }
  if (Object.prototype.hasOwnProperty.call(TEMPLATES, asked)) await load(asked);
  else if (cfg) draw();
  else await load('cake');
  // Keep a reload from replacing later edits with the sample again.
  if (asked) window.history.replaceState(null, '', location.pathname);
})();
