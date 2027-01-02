// The form a customer sees. Every piece of text goes in through textContent,
// so nothing in a config file or an answer can become HTML.
import css from './style.js';
import { validate, isObj } from './validate.js';
import { price, defaults } from './price.js';
import { speaker, languages } from './words.js';
import { message, summary } from './message.js';
import { todayIn, dateLimits, isRealDate } from './dates.js';
import { readNumber, dec, add, sub, toText, cmp } from './money.js';

let serial = 0;

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'value') e.value = v;
    else if (k === 'checked' || k === 'hidden') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) if (c !== null && c !== undefined && c !== '' && c !== false) e.append(c);
  return e;
}

/** Black or white, whichever is easier to read on the shop's colour. */
export function textOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.05 ? '#ffffff' : '#000000';
}

function addStyle(root) {
  if (root.adoptedStyleSheets && typeof CSSStyleSheet === 'function' && CSSStyleSheet.prototype.replaceSync) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    root.adoptedStyleSheets = [sheet];
  } else root.append(h('style', null, css));
}

/**
 * Puts a price form inside an element.
 * Returns { update(config), destroy(), result(), host }.
 */
export function mount(target, config, options = {}) {
  const host = h('div');
  target.append(host);
  const root = host.attachShadow({ mode: 'open' });
  addStyle(root);
  const wrap = h('div', { class: 'w' });
  root.append(wrap);

  const uid = `tq${++serial}`;
  // The date that date questions count from. Shops leave this out; tests set it.
  let today;
  const picture = (o) => o.image && h('img', { class: 'ph', src: o.image, alt: '', loading: 'lazy', decoding: 'async', width: 56, height: 56, onerror: (e) => e.target.remove() });
  let cfg;
  let lang;
  let answers;
  let s;
  let touched;
  let tried;
  let result;
  let nodes;
  let watcher;
  let timer;
  let code = '';
  let asked = false; // "Start again" was tapped once
  let printed = new Set(); // the receipt lines already on paper

  const set = (id, value) => { answers[id] = value; touched.add(id); update(); };

  // Only if the shop asks for it: answers stay in this browser tab, so that a reload does not lose them.
  const KEY = () => `tapquote:${cfg.shop.whatsapp}:${cfg.fields.map((f) => f.id)}`;
  const keep = () => {
    if (!cfg.remember) return;
    try { sessionStorage.setItem(KEY(), JSON.stringify({ answers, code })); } catch { /* storage is blocked or full: the form still works */ }
  };
  const kept = () => {
    if (!cfg.remember) return {};
    try { const k = JSON.parse(sessionStorage.getItem(KEY())); return isObj(k) ? k : {}; } catch { return {}; }
  };
  /** Takes only answers that fit their question. Anything else is ignored. */
  function fill(from) {
    if (!isObj(from)) return;
    for (const f of cfg.fields) {
      if (!Object.prototype.hasOwnProperty.call(from, f.id)) continue;
      let v = from[f.id];
      if (typeof v === 'number') v = String(v);
      if (f.type === 'multi' ? Array.isArray(v) : f.type === 'box' || f.dimensions ? isObj(v) : typeof v === 'string') answers[f.id] = v;
    }
  }

  function stepper({ id, label, item, get, put, min, max, step, onblur, describedby }) {
    const input = h('input', { class: 'in', type: 'text', inputmode: Number.isInteger(step) ? 'numeric' : 'decimal', id, value: get(), autocomplete: 'off', 'aria-label': label, 'aria-describedby': describedby, maxlength: 16 });
    const move = (dir) => {
      const now = readNumber(input.value);
      let to;
      if (!now) to = dec(min || (dir > 0 && min === undefined ? step : 0));
      else to = dir > 0 ? add(now, dec(step)) : sub(now, dec(step));
      if (cmp(to, dec(min || 0)) < 0) to = dec(min || 0);
      if (max() !== undefined && cmp(to, dec(max())) > 0) to = dec(max());
      input.value = toText(to);
      put(input.value);
    };
    const less = h('button', { type: 'button', 'aria-label': s.t('removeOne', { item }), onclick: () => move(-1) }, '−');
    const more = h('button', { type: 'button', 'aria-label': s.t('addOne', { item }), onclick: () => move(1) }, '+');
    input.addEventListener('input', () => put(input.value));
    if (onblur) input.addEventListener('blur', () => onblur(input));
    const refresh = () => {
      const v = readNumber(input.value) || dec(0);
      // Keep the button usable while it has focus, so keyboard users do not lose their place.
      const off = (b, x) => { if (root.activeElement !== b) b.disabled = x; b.setAttribute('aria-disabled', x); };
      off(less, cmp(v, dec(min || 0)) <= 0);
      off(more, max() !== undefined && cmp(v, dec(max())) >= 0);
    };
    return { el: h('span', { class: 'step' }, less, input, more), input, refresh };
  }

  function question(f) {
    const id = `${uid}-${f.id}`;
    const error = h('p', { class: 'e', id: `${id}-e`, hidden: true });
    const help = f.help ? h('p', { class: 'help', id: `${id}-h` }, s.say(f.help)) : null;
    const described = [help && help.id, error.id].filter(Boolean).join(' ');
    const optional = f.required || (f.type === 'box' && f.min) ? '' : h('small', null, ` (${s.t('optional')})`);
    const tag = (p) => { const t = s.tag(p, f, cfg.fields); return t && h('span', { class: 'p' }, t); };
    const parts = { field: f, error, options: new Map(), controls: [], refresh: [] };
    const group = ['choice', 'multi', 'box'].includes(f.type) || f.dimensions;
    const ownPrice = !group || f.dimensions ? s.tag(f.price, f, cfg.fields) : '';
    const caption = [s.say(f.label), optional, ownPrice && h('small', null, ` · ${ownPrice}`)];
    const body = [];

    if (f.type === 'choice' || f.type === 'multi') {
      const radio = f.type === 'choice';
      const list = f.options.slice();
      if (radio && !f.required) list.unshift({ id: '', label: s.t('none') });
      body.push(h('div', { class: 'opts' }, list.map((o) => {
        const now = answers[f.id];
        const input = h('input', {
          type: radio ? 'radio' : 'checkbox', name: id, value: o.id,
          checked: !o.soldOut && (radio ? (now || '') === o.id : Array.isArray(now) && now.includes(o.id)), disabled: o.soldOut,
          onchange: () => set(f.id, radio ? o.id : [...parts.options.values()].map((x) => x.input).filter((x) => x.checked).map((x) => x.value)),
        });
        const row = h('label', { class: o.soldOut ? 'o out' : 'o' }, input, picture(o),
          h('span', { class: 'n' }, s.say(o.label), o.help && h('small', null, s.say(o.help))), o.soldOut ? h('span', { class: 'p' }, s.t('soldOut')) : tag(o.price));
        if (o.id) parts.options.set(o.id, { row, input });
        parts.controls.push(input);
        return row;
      })));
    } else if (f.type === 'box') {
      const progress = h('p', { class: 'prog' });
      body.push(h('div', { class: 'opts box' }, f.items.map((o) => {
        const name = s.say(o.label);
        if (o.soldOut) {
          const row = h('div', { class: 'o out' }, picture(o), h('span', { class: 'n' }, name, o.help && h('small', null, s.say(o.help))), h('span', { class: 'p' }, s.t('soldOut')));
          parts.options.set(o.id, { row });
          return row;
        }
        const get = () => (answers[f.id] && answers[f.id][o.id]) || '0';
        const st = stepper({
          label: name, item: name, get, step: 1, min: 0,
          max: () => {
            const others = result ? Number(result.fields.find((x) => x.field === f)?.value.units?.n || 0) - Number(readNumber(get())?.n || 0) : 0;
            const room = f.max === undefined ? Infinity : Math.max(0, f.max - others);
            const m = Math.min(room, o.max === undefined ? Infinity : o.max);
            return m === Infinity ? undefined : m;
          },
          put: (v) => set(f.id, { ...(answers[f.id] || {}), [o.id]: v }),
          onblur: (i) => { if (i.value.trim() === '') i.value = '0'; },
          describedby: error.id,
        });
        parts.refresh.push(st.refresh);
        parts.controls.push(st.input);
        const row = h('div', { class: 'o' }, picture(o), h('span', { class: 'n' }, name, o.help && h('small', null, s.say(o.help)), tag(o.price)), st.el);
        parts.options.set(o.id, { row });
        return row;
      })), progress);
      parts.progress = progress;
    } else if (f.dimensions) {
      const get = (k) => (answers[f.id] && answers[f.id][k]) || '';
      body.push(h('div', { class: 'row' }, ['length', 'width'].map((k) => {
        const input = h('input', { class: 'in', type: 'text', inputmode: 'decimal', autocomplete: 'off', maxlength: 12, value: get(k), oninput: () => set(f.id, { ...(answers[f.id] || {}), [k]: input.value }) });
        parts.controls.push(input);
        return h('label', null, s.t(k), input);
      })));
      parts.area = h('p', { class: 'prog' });
      body.push(parts.area);
    } else if (f.type === 'quantity') {
      const st = stepper({
        id, item: s.say(f.label), get: () => answers[f.id] ?? '', put: (v) => set(f.id, v),
        min: f.min === undefined ? 1 : f.min, max: () => f.max, step: f.step === undefined ? 1 : f.step, describedby: described,
      });
      parts.refresh.push(st.refresh);
      parts.controls.push(st.input);
      body.push(h('div', { class: 'row' }, st.el, f.unit && h('span', null, s.say(f.unit))));
    } else if (f.type === 'size') {
      const input = h('input', { class: 'in', id, type: 'text', inputmode: 'decimal', autocomplete: 'off', maxlength: 12, style: 'width:140px', value: answers[f.id] ?? '', 'aria-describedby': described, oninput: () => set(f.id, input.value) });
      parts.controls.push(input);
      body.push(h('div', { class: 'row' }, input, f.unit && h('span', null, s.say(f.unit))));
    } else {
      const common = { class: 'in', id, value: answers[f.id] ?? '', 'aria-describedby': described, oninput: (e) => set(f.id, e.target.value) };
      const limits = f.type === 'date' && dateLimits(f, today);
      const note = limits && s.dateNote(f, today);
      if (note) common['aria-describedby'] = `${id}-d ${described}`;
      const input = f.type === 'date'
        ? h('input', { ...common, type: 'date', min: limits.min, max: limits.max })
        : h(f.multiline ? 'textarea' : 'input', { ...common, type: f.multiline ? undefined : 'text', maxlength: f.maxLength || 300, placeholder: s.say(f.placeholder) });
      parts.controls.push(input);
      body.push(input, note && h('p', { class: 'help', id: `${id}-d`, style: 'margin-top:6px' }, note));
    }

    parts.el = group
      ? h('fieldset', { 'aria-describedby': described }, h('legend', { class: 'q' }, caption), help, body, error)
      : h('div', { class: 'f' }, h('label', { class: 'q', for: id }, caption), help, body, error);
    if (group && help) help.style.marginBottom = '8px';
    return parts;
  }

  function problemText(p) {
    if (p.code === 'dateMin' || p.code === 'dateMax') return s.t(p.code, { date: s.date(p.n) });
    if (p.code === 'pickMin' || p.code === 'pickMax' || p.code === 'min' || p.code === 'max' || p.code === 'step') return s.t(p.code, { n: s.num(p.n) });
    return s.t(p.code);
  }

  function render() {
    s = speaker(cfg, lang);
    clearTimeout(timer);
    if (watcher) watcher.disconnect();
    wrap.replaceChildren();
    wrap.lang = s.code;
    const color = (cfg.theme && cfg.theme.color) || '#0b6e4f';
    wrap.style.setProperty('--c', color);
    wrap.style.setProperty('--ct', textOn(color));

    const list = cfg.languages && cfg.languages.length > 1 ? cfg.languages : [];
    const langs = list.length ? h('div', { class: 'langs', role: 'group', 'aria-label': s.t('language') }, list.map((l) => {
      const b = h('button', { type: 'button', lang: l, 'aria-pressed': String(l === s.code), onclick: () => { lang = l; render(); root.querySelector(`.langs [lang="${l}"]`).focus(); } },
        speaker(cfg, l).t('languageName') === languages.en.languageName && !l.startsWith('en') ? l : speaker(cfg, l).t('languageName'));
      return b;
    })) : null;

    nodes = { fields: cfg.fields.map(question) };
    nodes.lamp = h('span', { class: 'lamp', 'aria-hidden': 'true' }); // filled and green once the order can be sent
    nodes.lines = h('ul');
    nodes.empty = h('p', { class: 'help' }, s.t('nothing'));
    nodes.totalLabel = h('span');
    nodes.total = h('b');
    nodes.hint = h('p', { class: 'hint', hidden: true });
    nodes.estimate = h('p', { class: 'note' }, s.t('estimateNote'));
    nodes.send = h('a', { class: 'go', href: 'https://wa.me/', target: '_blank', rel: 'noopener noreferrer', onclick: send }, s.t('send'));
    nodes.long = h('p', { class: 'note', hidden: true }, s.t('tooLong'));
    nodes.msg = h('p', { class: 'msg', role: 'status' });
    const codes = (cfg.discounts || []).some((d) => d.code !== undefined);
    nodes.codeSays = h('p', { class: 'msg', id: `${uid}-code-s`, role: 'status' });
    nodes.code = codes ? h('input', { class: 'in', id: `${uid}-code`, value: code, maxlength: 30, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-describedby': `${uid}-code-s`, oninput: (e) => { code = e.target.value; update(); }, onchange: () => sayCode(true) }) : null;
    nodes.again = h('button', { type: 'button', class: 'again', hidden: true, onclick: again, onblur: () => calm() }, s.t('restart'));
    nodes.manual = h('textarea', { class: 'in', readonly: true, rows: 8, hidden: true, 'aria-label': s.t('breakdown') });
    nodes.sum = h('section', { class: 'sum', 'aria-labelledby': `${uid}-sum` },
      h('h3', { id: `${uid}-sum`, tabindex: '-1' }, s.t('breakdown'), nodes.lamp), h('div', { class: 'slot' }),
      h('div', { class: 'paper' }, h('p', { class: 'shop' }, s.say(cfg.shop.name)), nodes.empty, nodes.lines,
        h('div', { class: 'tot' }, nodes.totalLabel, nodes.total), nodes.hint, nodes.estimate,
        h('p', { class: 'note' }, s.t('confirmNote')), cfg.note && h('p', { class: 'note' }, s.say(cfg.note))),
      codes && h('div', { class: 'code' }, h('label', { for: `${uid}-code` }, s.t('code')), nodes.code, nodes.codeSays),
      nodes.send, h('div', { class: 'two' }, h('button', { type: 'button', onclick: copy }, s.t('copy')), h('button', { type: 'button', onclick: print }, s.t('print'))),
      nodes.msg, nodes.manual, nodes.long, nodes.again);
    nodes.barLabel = h('small');
    nodes.barTotal = h('b');
    nodes.bar = h('div', { class: 'bar' }, h('span', null, nodes.barLabel, nodes.barTotal),
      h('button', { type: 'button', class: 'go', onclick: () => { nodes.sum.scrollIntoView({ block: 'start' }); nodes.sum.querySelector('h3').focus({ preventScroll: true }); } }, s.t('review')));
    nodes.live = h('p', { class: 'sr', role: 'status' });

    wrap.append(
      h('div', { class: 'top' }, langs, h('h2', null, s.say(cfg.title)), cfg.intro && h('p', { class: 'intro' }, s.say(cfg.intro))),
      h('div', { class: 'main' }, h('form', { onsubmit: (e) => e.preventDefault(), novalidate: true, 'aria-label': s.say(cfg.title), autocomplete: 'off' }, nodes.fields.map((x) => x.el)), nodes.sum),
      nodes.live, nodes.bar,
    );
    if (typeof IntersectionObserver === 'function') {
      watcher = new IntersectionObserver((e) => { nodes.bar.hidden = e[e.length - 1].isIntersecting; }, { rootMargin: '0px 0px -120px 0px' });
      watcher.observe(nodes.sum);
    }
    update(true);
    if (code) sayCode(true);
  }

  /** A wrong code is pointed out only once the customer has finished typing it. */
  function sayCode(finished) {
    if (!nodes.code) return;
    const state = result && result.code && result.code.state;
    const text = { used: 'codeUsed', beaten: 'codeBeaten', waiting: 'codeWaiting', unknown: finished ? 'codeUnknown' : '' }[state];
    nodes.codeSays.textContent = text ? s.t(text) : '';
    nodes.codeSays.className = state === 'unknown' ? 'msg e' : 'msg';
  }

  function calm() { asked = false; nodes.again.textContent = s.t('restart'); }
  function again() {
    if (!asked) { asked = true; nodes.again.textContent = s.t('restartSure'); return; }
    asked = false;
    code = '';
    answers = defaults(cfg);
    touched = new Set();
    tried = false;
    try { sessionStorage.removeItem(KEY()); } catch { /* nothing was kept */ }
    render();
    say('restarted');
    const first = nodes.fields[0].controls.find((c) => c.checked) || nodes.fields[0].controls[0];
    if (first) first.focus();
  }

  function update(first) {
    let tooLarge = false;
    try { result = price(cfg, answers, { today, code }); } catch (e) {
      if (!(e instanceof RangeError)) throw e;
      tooLarge = true;
    }
    if (tooLarge) {
      result = null;
      nodes.lines.replaceChildren();
      nodes.lamp.classList.remove('on');
      nodes.total.textContent = nodes.barTotal.textContent = '';
      nodes.hint.hidden = true;
      nodes.msg.textContent = s.t('tooLarge');
      nodes.msg.className = 'msg e';
      return;
    }
    if (!first) { nodes.msg.textContent = ''; nodes.msg.className = 'msg'; nodes.manual.hidden = true; }

    for (const x of nodes.fields) {
      const now = result.fields.find((r) => r.field === x.field);
      x.el.hidden = !now;
      if (!now) continue;
      const shown = new Set(now.options.map((o) => o.id));
      for (const [id, o] of x.options) o.row.hidden = !shown.has(id);
      const p = now.value.problem;
      // Say "please answer" only after the customer tries to send. Say "not a number" straight away.
      const show = p && (tried || (touched.has(x.field.id) && !['required', 'pickMin'].includes(p.code)));
      x.error.textContent = show ? problemText(p) : '';
      x.error.hidden = !show;
      x.el.classList.toggle('bad', !!show);
      for (const c of x.controls) if (show) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
      if (x.progress) {
        const n = Number(now.value.units.n);
        const need = (x.field.min || 0) - n;
        x.progress.textContent = [x.field.max === undefined ? s.t('chosen', { n: s.num(n) }) : s.t('chosenOf', { n: s.num(n), max: s.num(x.field.max) }),
          need > 0 && (n > 0 || x.field.required) ? s.t('addMore', { n: s.num(need) }) : ''].filter(Boolean).join('. ').replace('।.', '।');
      }
      if (x.area) x.area.textContent = now.value.answered ? s.answer(now) : '';
      for (const r of x.refresh) r();
    }

    nodes.lamp.classList.toggle('on', result.complete);
    // Only lines that are new or changed are printed again.
    const before = printed;
    printed = new Set();
    nodes.lines.replaceChildren(...result.lines.map((l) => {
      const { label, detail } = s.line(l);
      const key = `${label}|${detail}|${l.amount}`;
      printed.add(key);
      return h('li', { class: before.has(key) ? undefined : 'new' }, h('span', null, label, detail && h('small', null, detail)), h('span', null, s.money(l.amount).replace(/^-/, '−')));
    }));
    sayCode(false);
    if (!first) keep();
    nodes.again.hidden = !touched.size && !code;
    nodes.empty.hidden = result.lines.length > 0;
    nodes.totalLabel.textContent = nodes.barLabel.textContent = s.totalLabel(result);
    nodes.total.textContent = nodes.barTotal.textContent = s.total(result);
    nodes.total.className = nodes.total.textContent.length > 10 ? 'long' : ''; // a range or a very large amount
    nodes.hint.textContent = s.hint(result.next);
    nodes.hint.hidden = !result.next;
    nodes.estimate.hidden = !result.estimate;
    const m = message(cfg, result, s);
    nodes.send.href = m.url;
    nodes.long.hidden = !m.shortened;

    // Tell screen readers about the new total once the customer pauses.
    clearTimeout(timer);
    if (!first) timer = setTimeout(() => { nodes.live.textContent = `${s.totalLabel(result)}: ${s.total(result)}. ${s.hint(result.next)}`; }, 700);
    if (options.onchange) options.onchange(result);
  }

  function ready() {
    if (!result) return false;
    if (result.complete) return true;
    tried = true;
    update();
    nodes.msg.textContent = s.t('fix');
    nodes.msg.className = 'msg e';
    const x = nodes.fields.find((n) => n.field.id === result.problems[0].field);
    x.el.scrollIntoView({ block: 'center' });
    const c = x.controls.find((i) => i.checked) || x.controls.find((i) => !i.closest('[hidden]'));
    if (c) c.focus({ preventScroll: true });
    return false;
  }

  const say = (key) => { nodes.msg.className = 'msg'; nodes.msg.textContent = s.t(key); };

  // The link opens WhatsApp with the text filled in. The customer still has to press send there.
  function send(e) {
    if (!ready()) { e.preventDefault(); return; }
    say('sent');
    host.dispatchEvent(new CustomEvent('tapquote:send', { bubbles: true, composed: true, detail: { total: result.total, low: result.low, high: result.high, currency: cfg.currency } }));
  }

  async function copy() {
    if (!ready()) return;
    const text = summary(cfg, result, s);
    try { await navigator.clipboard.writeText(text); say('copied'); } catch {
      nodes.manual.value = text;
      nodes.manual.hidden = false;
      say('copyFailed');
      nodes.manual.focus();
      nodes.manual.select();
    }
  }

  // Prints only the summary, from a small hidden frame, not the whole page around it.
  function print() {
    if (!ready()) return;
    const frame = h('iframe', { title: s.t('print'), style: 'position:fixed;width:0;height:0;border:0;right:0;bottom:0', 'aria-hidden': 'true', tabindex: '-1' });
    document.body.append(frame);
    const d = frame.contentDocument;
    d.title = s.say(cfg.title);
    d.documentElement.lang = s.code;
    d.body.style.cssText = 'font:16px/1.5 system-ui,sans-serif;margin:24px;white-space:pre-wrap;overflow-wrap:anywhere';
    for (const line of summary(cfg, result, s).split('\n')) {
      const b = /^\*(.*)\*$/.exec(line);
      const p = d.createElement(b ? 'strong' : 'div');
      p.style.display = 'block';
      p.style.minHeight = '1em';
      p.textContent = b ? b[1] : line;
      d.body.append(p);
    }
    frame.contentWindow.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0));
    frame.contentWindow.focus();
    frame.contentWindow.print();
  }

  function broken(errors) {
    clearTimeout(timer);
    if (watcher) watcher.disconnect();
    result = null;
    const w = { ...languages.en, ...(isObj(cfg) && Object.prototype.hasOwnProperty.call(languages, cfg.language) ? languages[cfg.language] : {}) };
    wrap.replaceChildren(h('div', { class: 'oops', role: 'alert' }, h('p', null, w.broken),
      h('details', null, h('summary', null, w.brokenDetails), h('ul', null, errors.slice(0, 20).map((e) => h('li', null, e.path ? `${e.path}: ${e.message}` : e.message))))));
    if (!options.quiet) console.error('tapquote: the config has problems.\n' + errors.map((e) => `- ${e.path || 'file'}: ${e.message}`).join('\n'));
  }

  function load(next, hold) {
    cfg = next;
    const { errors } = validate(cfg);
    if (errors.length) { broken(errors); return; }
    today = isRealDate(options.today) ? options.today : todayIn(cfg.shop.timeZone);
    if (!hold) {
      const first = !answers;
      answers = defaults(cfg);
      code = '';
      fill(options.answers);
      const k = first ? kept() : {}; // clearing the form must not bring old answers back
      fill(k.answers);
      touched = new Set(Object.keys(isObj(k.answers) ? k.answers : {}));
      if (typeof k.code === 'string') code = k.code;
      tried = false;
      lang = options.language;
    }
    render();
  }
  load(config, false);

  return {
    host,
    /** Shows a new config and keeps what was already filled in. */
    update: (next, { reset = false } = {}) => load(next, !reset && !!answers),
    showError: (text) => broken([{ path: '', message: text }]),
    result: () => result,
    /** What the customer has filled in so far, as plain data. Pass it to mount() as options.answers to start from it. */
    answers: () => JSON.parse(JSON.stringify(answers || {})),
    destroy: () => { clearTimeout(timer); if (watcher) watcher.disconnect(); host.remove(); },
  };
}
