import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';
import { config, opt, choice, qty } from './helpers.js';

const lib = readFileSync('dist/tapquote.min.js', 'utf8');
const load = (n) => JSON.parse(readFileSync(`templates/${n}.json`, 'utf8'));
let win;
let doc;
let logs;

function page(html = '<main id="m"></main>', runLib = true) {
  const virtualConsole = new VirtualConsole();
  logs = [];
  virtualConsole.on('error', (...a) => logs.push(a.join(' ')));
  virtualConsole.on('jsdomError', (e) => { if (!/not implemented/i.test(e.message)) logs.push(e.message); });
  win = new JSDOM(`<!doctype html><html><head></head><body>${html}</body></html>`, { url: 'https://shop.example/', runScripts: 'dangerously', virtualConsole }).window;
  doc = win.document;
  win.Element.prototype.scrollIntoView = () => {};
  if (runLib) win.eval(`${lib};window.TapQuote=TapQuote`);
}
const mount = (cfg, o) => { const f = win.TapQuote.mount(doc.getElementById('m'), cfg, o); f.root = f.host.shadowRoot; f.$ = (q) => f.root.querySelector(q); f.$$ = (q) => [...f.root.querySelectorAll(q)]; return f; };
const type = (i, v) => { i.value = v; i.dispatchEvent(new win.Event('input', { bubbles: true })); };
const press = (e) => { const ev = new win.MouseEvent('click', { bubbles: true, cancelable: true }); e.dispatchEvent(ev); return ev; };
const totalOf = (f) => f.$('.tot b').textContent;

beforeEach(() => page());

test('the total and the link follow the answers', () => {
  const f = mount(load('cake'));
  assert.equal(totalOf(f), '₹850');
  f.$('input[value=two]').click();
  assert.equal(totalOf(f), '₹1,520');
  assert.match(decodeURIComponent(f.$('a.go').href), /Total so far: ₹1,520/);
  assert.deepEqual(logs, []);
});

test('hidden options leave the page, and their charge goes too', () => {
  const f = mount(load('cake'));
  const tier = f.$('input[value=tier]').closest('label');
  assert.equal(tier.hidden, true);
  f.$('input[value=two]').click();
  assert.equal(tier.hidden, false);
  f.$('input[value=tier]').click();
  assert.equal(totalOf(f), '₹1,995'); // (1600 + 500) less 5%
  f.$('input[value=half]').click();
  assert.equal(tier.hidden, true);
  assert.equal(totalOf(f), '₹450');
});

test('sending is held back until required answers are there, with focus on the first problem', () => {
  const f = mount(load('cake'), { today: '2027-01-01' });
  const link = f.$('a.go');
  assert.equal(press(link).defaultPrevented, true);
  const date = f.$('input[type=date]');
  assert.equal(f.root.activeElement, date);
  assert.equal(date.getAttribute('aria-invalid'), 'true');
  const err = date.getAttribute('aria-describedby').split(' ').map((id) => f.root.getElementById(id).textContent).join('');
  assert.equal(err, 'Earliest date: 2 January 2027.Please answer this.', 'the note about dates, then the problem');
  assert.equal(f.$('.msg').textContent, 'Please check the questions marked in red.');
  let sent;
  doc.addEventListener('tapquote:send', (e) => { sent = e.detail; });
  type(date, '2027-01-15');
  link.addEventListener('click', (e) => { assert.equal(e.defaultPrevented, false); e.preventDefault(); });
  press(link);
  assert.equal(sent.total, 85000);
  assert.ok(link.href.startsWith('https://wa.me/910000000000?text=Hello'));
});

test('box buttons count up, stop at the limits and can be typed in', () => {
  const f = mount(load('hamper'));
  const more = (name) => f.$$('.box .step button').find((b) => b.getAttribute('aria-label') === `Add one: ${name}`);
  assert.equal(f.$('.prog').textContent, '0 of 8 chosen. Add 4 more.');
  for (let i = 0; i < 4; i++) press(more('Scented candle'));
  assert.equal(f.$('.prog').textContent, '2 of 8 chosen. Add 2 more.', 'this item stops at 2');
  assert.equal(more('Scented candle').getAttribute('aria-disabled'), 'true');
  const almonds = f.$$('.box input')[0];
  type(almonds, '6');
  assert.equal(f.$('.prog').textContent, '8 of 8 chosen');
  assert.equal(more('Masala tea tin').disabled, true);
  type(almonds, '9');
  assert.match(f.$('.box ~ .e').textContent, /no more than 8/);
});

test('typed numbers show a problem straight away and are not priced', () => {
  const f = mount(config([qty('n', { min: 5, max: 10, price: 10 })]));
  const i = f.$('input');
  type(i, '20');
  assert.equal(f.$('.e').textContent, 'The largest allowed is 10.');
  assert.equal(totalOf(f), '₹0');
  type(i, '10');
  assert.equal(f.$('.e').hidden, true);
  assert.equal(totalOf(f), '₹100');
});

test('changing language keeps the answers', () => {
  const f = mount(load('cake'));
  f.$('input[value=two]').click();
  press(f.$('.langs [lang=hi]'));
  assert.equal(f.$('h2').textContent, 'अपनी पसंद का केक मँगाएँ');
  assert.equal(f.$('input[value=two]').checked, true);
  assert.equal(totalOf(f), '₹1,520');
  assert.equal(f.$('.w').lang, 'hi');
  assert.equal(f.root.activeElement.lang, 'hi');
});

test('every control has a name', () => {
  for (const t of ['cake', 'hamper', 'painting', 'event', 'website']) {
    page();
    const f = mount(load(t));
    for (const i of f.$$('input,textarea,button,a')) {
      const name = i.getAttribute('aria-label') || (i.labels && [...i.labels].map((l) => l.textContent).join(' ')) || i.textContent;
      assert.ok(name.trim(), `${t}: ${i.outerHTML}`);
    }
    const ids = f.$$('[id]').map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length, 'ids are different');
    for (const e of f.$$('[aria-describedby],[aria-labelledby]')) {
      for (const id of (e.getAttribute('aria-describedby') || e.getAttribute('aria-labelledby')).split(' ')) assert.ok(f.root.getElementById(id), id);
    }
  }
});

test('script and HTML in the config or answers stay as text', () => {
  const evil = '<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>';
  const f = mount(config([
    choice('a', [opt('x', 5, { label: evil, help: evil })], { label: evil, help: evil }),
    { id: 'b', type: 'box', label: evil, items: [opt('y', 5, { label: evil })] },
    qty('n', { label: evil, unit: '<b>u</b>', price: 5 }),
    { id: 't', type: 'text', label: evil, placeholder: evil },
  ], { title: evil, intro: evil, note: evil, shop: { name: evil, whatsapp: '910000000000' }, base: { label: evil, amount: 5 }, discounts: [{ label: evil, percent: 5 }], strings: { en: { send: evil, total: evil } } }));
  f.$('input[value=x]').click();
  type(f.$$('.in').at(-1), evil);
  type(f.$('.box input'), '2');
  assert.equal(f.$$('img,script,b b').length, 0);
  assert.equal(f.$('h2').textContent, evil);
  assert.equal(win.hacked, undefined);
  const u = new URL(f.$('a.go').href);
  assert.equal(u.origin, 'https://wa.me');
  assert.deepEqual(logs, []);
});

test('printing uses a separate frame with text only', () => {
  const f = mount(config([{ id: 't', type: 'text', label: 'Note', required: true }]));
  type(f.$('.in'), '<b>bold</b>');
  f.$$('.two button')[1].click();
  const frame = doc.querySelector('iframe');
  assert.match(frame.contentDocument.body.textContent, /<b>bold<\/b>/);
  assert.equal(frame.contentDocument.querySelector('b'), null);
});

test('if the clipboard is blocked, the summary is shown to copy by hand', async () => {
  const f = mount(config([choice('a', [opt('x', 100)], { default: 'x' })]));
  f.$$('.two button')[0].click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(f.$('.sum textarea').hidden, false);
  assert.match(f.$('.sum textarea').value, /\*Total: ₹100\*/);
});

test('a broken config shows a message with details for the owner', () => {
  const f = mount(config([choice('a', [opt('x', 'ten')])]));
  assert.match(f.$('[role=alert]').textContent, /contact the shop directly/);
  assert.match(f.$('details li').textContent, /fields\[0\]\.options\[0\]\.price/);
  assert.match(logs[0], /tapquote: the config has problems/);
  f.update(config([choice('a', [opt('x', 10)], { default: 'x' })]));
  assert.equal(totalOf(f), '₹10');
});

test('nothing in the built file runs code from text', () => {
  assert.doesNotMatch(lib, /\beval\(|new Function|innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
});

test('one script tag with the config inside, or a link to a file', async () => {
  const wait = () => new Promise((r) => setTimeout(r, 60));
  const src = `data:text/javascript;base64,${Buffer.from(lib).toString('base64')}`;
  const go = async (tag, fetch) => {
    logs = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('error', (...a) => logs.push(a.join(' ')));
    const w = new JSDOM(`<!doctype html><body><p id="before"></p>${tag}<p id="after"></p></body>`, { url: 'https://shop.example/', runScripts: 'dangerously', resources: 'usable', virtualConsole, beforeParse(x) { x.fetch = fetch; } }).window;
    await wait();
    return w.document;
  };
  const cfg = JSON.stringify(config([choice('a', [opt('x', 10, { label: '</script>' })], { default: 'x' })])).replace(/</g, '\\u003c');
  const a = await go(`<script src="${src}">${cfg}</script>`);
  const host = a.querySelector('body > div > div');
  assert.equal(host.shadowRoot.querySelector('.tot b').textContent, '₹10');
  assert.equal(host.parentNode.nextElementSibling.id, 'after', 'the form is where the tag is');
  const b = await go(`<script src="${src}" data-config="shop.json"></script>`, async (u) => { assert.equal(u, 'shop.json'); return { ok: true, text: async () => cfg }; });
  assert.equal(b.querySelector('body > div > div').shadowRoot.querySelector('.tot b').textContent, '₹10');
  const c = await go(`<script src="${src}" data-config="shop.json"></script>`, async () => ({ ok: false, status: 404 }));
  assert.match(c.querySelector('body > div > div').shadowRoot.textContent, /Could not load shop.json \(404\)/);
  const d = await go(`<script src="${src}">{ oops }</script>`);
  assert.match(d.querySelector('body > div > div').shadowRoot.textContent, /not valid JSON/);
});

test('the examples in the README are true', () => {
  const readme = readFileSync('README.md', 'utf8');
  const cfg = JSON.parse(readme.split('## The config file')[1].match(/```json\n([^]*?)```/)[1]);
  assert.equal(win.TapQuote.price(cfg, { size: 'one' }).total, 85000);
  const f = mount({ ...cfg, estimate: { below: 10, above: 20 } }, { language: 'hi' });
  assert.equal(f.$('.w').lang, 'hi');
  assert.equal(f.result().complete, false);
  f.$('input[value=one]').click();
  assert.equal(f.result().total, 85000);
  let detail;
  doc.addEventListener('tapquote:send', (e) => { detail = e.detail; });
  press(f.$('a.go'));
  assert.deepEqual({ ...detail }, { total: 85000, low: 76500, high: 102000, currency: 'INR' });
  const half = config([qty('n', { step: 0.5, min: 0.5, price: 10 })]);
  assert.equal(win.TapQuote.price(half, { n: '1.5' }).total, 1500);
  assert.equal(win.TapQuote.price(config([qty('n', { price: 10 })]), { n: '1.5' }).problems[0].code, 'whole');
  f.update({ ...cfg, title: '' });
  assert.equal(f.result(), null);
});

test('the version is the same everywhere', () => {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(win.TapQuote.version, version);
  assert.ok(lib.startsWith(`/*! tapquote ${version} `));
  assert.ok(readFileSync('README.md', 'utf8').includes(`tapquote@v${version}/dist/`));
});

test('a date question shows its limits and refuses days the shop is closed', () => {
  const day = { id: 'day', type: 'date', label: 'Day', required: true, minDays: 2, maxDays: 30, closedDays: ['sun', 'mon'], closedDates: ['2027-01-26'] };
  const f = mount(config([choice('a', [opt('x', 100)], { default: 'x' }), day]), { today: '2027-01-01' });
  const input = f.$('input[type=date]');
  assert.equal(input.min, '2027-01-03');
  assert.equal(input.max, '2027-01-31');
  const told = () => input.getAttribute('aria-describedby').split(' ').map((id) => f.root.getElementById(id).textContent).filter(Boolean);
  assert.deepEqual(told(), ['Earliest date: 3 January 2027. Latest date: 31 January 2027. Closed on Sunday, Monday.']);
  const tryDay = (d) => { type(input, d); return [input.closest('.f').querySelector('.e').textContent, f.result().complete]; };
  assert.deepEqual(tryDay('2027-01-02'), ['The earliest date is 3 January 2027.', false]);
  assert.deepEqual(tryDay('2027-02-01'), ['The latest date is 31 January 2027.', false]);
  assert.deepEqual(tryDay('2027-01-03'), ['We are closed on that day. Please choose another date.', false], 'a Sunday');
  assert.deepEqual(tryDay('2027-01-26'), ['We are closed on that day. Please choose another date.', false], 'a listed date');
  assert.equal(input.getAttribute('aria-invalid'), 'true');
  assert.equal(press(f.$('a.go')).defaultPrevented, true, 'a refused date cannot be sent');
  assert.doesNotMatch(decodeURIComponent(f.$('a.go').href), /Day:/);
  assert.deepEqual(tryDay('2027-01-05'), ['', true]);
  assert.match(decodeURIComponent(f.$('a.go').href), /- Day: 5 January 2027/);
});

test('a date question with no settings allows any day from today, and says nothing extra', () => {
  const f = mount(config([{ id: 'day', type: 'date', label: 'Day' }]), { today: '2027-01-01' });
  const input = f.$('input[type=date]');
  assert.equal(input.min, '2027-01-01');
  assert.equal(input.hasAttribute('max'), false);
  assert.equal(f.$$('form .help').length, 0);
  type(input, '2027-01-01');
  assert.equal(f.result().complete, true);
  type(input, '2026-12-31');
  assert.equal(f.$('.e').textContent, 'The earliest date is 1 January 2027.');
});

test('the date note is written in Hindi too', () => {
  const f = mount(config([{ id: 'day', type: 'date', label: 'Day', minDays: 1, closedDays: ['sun'] }], { language: 'hi' }), { today: '2027-01-01' });
  assert.equal(f.$('form .help').textContent, 'सबसे पहले की तारीख: 2 जनवरी 2027। रविवार को बंद।');
});

test('pictures show beside options and box items, and only where one is set', () => {
  const dot = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  const f = mount(config([
    choice('a', [opt('x', 5, { image: dot }), opt('y', 6)]),
    { id: 'm', type: 'multi', label: 'm', options: [opt('p', 1, { image: 'images/bow.jpg' })] },
    { id: 'b', type: 'box', label: 'b', items: [opt('tea', 5, { image: dot }), opt('nuts', 5)] },
  ]));
  const imgs = f.$$('img.ph');
  assert.deepEqual(imgs.map((i) => i.getAttribute('src')), [dot, 'images/bow.jpg', dot]);
  for (const i of imgs) {
    assert.equal(i.alt, '', 'the name is beside it, so screen readers skip the picture');
    assert.equal(i.getAttribute('loading'), 'lazy');
  }
  assert.equal(f.$('input[value=y]').closest('label').querySelector('img'), null);
  assert.equal(f.$('input[value=x]').closest('label').querySelector('img'), imgs[0], 'tapping the picture picks the option');
  imgs[1].dispatchEvent(new win.Event('error'));
  assert.equal(f.$$('img.ph').length, 2, 'a picture that fails to load is taken away');
  assert.doesNotMatch(decodeURIComponent(f.$('a.go').href), /data:|images\//);
});

test('a picture from another website stops the form from showing at all', () => {
  for (const image of ['https://other.example/cake.jpg', '//other.example/cake.jpg', 'javascript:alert(1)', 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=', 'data:text/html;base64,PGI+']) {
    page();
    const f = mount(config([choice('a', [opt('x', 5, { image })])]));
    assert.equal(f.$$('img').length, 0, image);
    assert.match(f.$('[role=alert]').textContent, /contact the shop directly/);
  }
});

test('no form ever shows a stray "false", "undefined", "null" or "NaN"', () => {
  const every = config([
    choice('a', [opt('x', 1), opt('y')]), { id: 'm', type: 'multi', label: 'm', options: [opt('p', 1)] }, qty('n'),
    { id: 's', type: 'size', label: 's', price: 2 }, { id: 's2', type: 'size', label: 's2', price: 2, dimensions: true },
    { id: 't', type: 'text', label: 't' }, { id: 'd', type: 'date', label: 'd' }, { id: 'b', type: 'box', label: 'b', items: [opt('tea', 5)] },
  ]);
  const shown = (root) => [...root.querySelectorAll('*')].flatMap((e) => [...e.childNodes]).filter((n) => n.nodeType === 3 && n.parentNode.localName !== 'style').map((n) => n.data.trim());
  for (const cfg of [every, ...['cake', 'hamper', 'painting', 'event', 'website'].map(load)]) {
    for (const language of ['en', 'hi']) {
      page();
      const f = mount(cfg, { language });
      assert.deepEqual(shown(f.root).filter((t) => /^(false|true|undefined|null|NaN|\[object.*)$/.test(t)), [], `${JSON.stringify(cfg.title)} ${language}`);
    }
  }
});

test('the receipt: the shop name on top, only changed lines print again, and the lamp shows when it can be sent', () => {
  const f = mount(config([choice('a', [opt('x', 100), opt('y', 200)], { default: 'x' }), qty('n', { price: 5 }), { id: 't', type: 'text', label: 't', required: true }]));
  const fresh = () => f.$$('.sum li.new').map((l) => l.textContent);
  assert.equal(f.$('.paper .shop').textContent, 'Test Shop');
  assert.equal(fresh().length, 1, 'the first print');
  type(f.$('input[inputmode]'), '2');
  assert.equal(f.$$('.sum li').length, 2);
  assert.equal(fresh().length, 1, 'only the new line');
  assert.match(fresh()[0], /^n/);
  assert.equal(f.$('.lamp').classList.contains('on'), false);
  type(f.$('input[maxlength="300"]'), 'hello');
  assert.equal(fresh().length, 0, 'text has no price, so nothing prints');
  assert.equal(f.$('.lamp').classList.contains('on'), true);
  assert.equal(f.$('.lamp').getAttribute('aria-hidden'), 'true', 'the missing answers are also told in words');
});

test('a sold-out option is shown but cannot be picked, in every kind of list', () => {
  const sold = { soldOut: true };
  const f = mount(config([choice('a', [opt('x', 100), opt('y', 200, sold)], { required: true, default: 'x' }), { id: 'b', type: 'box', label: 'b', items: [opt('r', 5), opt('s', 7, sold)] }]));
  const out = f.$$('.out');
  assert.equal(out.length, 2);
  for (const row of out) assert.match(row.textContent, /Sold out/);
  assert.doesNotMatch(out[0].textContent, /200/);
  assert.equal(out[0].querySelector('input').disabled, true);
  assert.equal(out[1].querySelectorAll('button,input').length, 0);
  f.update(config([choice('a', [opt('x', 100, sold), opt('y', 200)], { required: true })]));
  assert.equal(f.$$('input').some((i) => i.checked), false, 'a choice that sells out is let go');
  assert.equal(totalOf(f), '₹0');
});

test('a discount code: typed, explained, and sent', () => {
  const c = config([choice('a', [opt('x', 100)], { default: 'x' })], { discounts: [{ percent: 10, code: 'SAVE10' }] });
  const f = mount(c);
  const box = f.$('.code input');
  const says = () => f.$('.code .msg').textContent;
  type(box, 'sav');
  assert.equal(says(), '', 'no complaint while the customer is still typing');
  box.dispatchEvent(new win.Event('change'));
  assert.equal(says(), 'This code is not valid.');
  type(box, 'save10');
  assert.deepEqual([says(), totalOf(f)], ['Code added.', '₹90']);
  assert.match(decodeURIComponent(f.$('a.go').href), /SAVE10/);
  assert.equal(f.root.querySelector('.code label').htmlFor, box.id);
  f.update(config([choice('a', [opt('x', 100)], { default: 'x' })]));
  assert.equal(f.$('.code'), null, 'a shop without codes shows no box');
});

test('start again needs two taps and clears everything', () => {
  const f = mount(config([choice('a', [opt('x', 100), opt('y', 200)], { default: 'x' }), { id: 't', type: 'text', label: 't' }]));
  const b = () => f.$('.again');
  assert.equal(b().hidden, true, 'nothing to clear yet');
  f.$$('input[type=radio]').at(-1).click();
  type(f.$('input[maxlength="300"]'), 'hello');
  assert.equal(b().hidden, false);
  b().click();
  assert.deepEqual([b().textContent, totalOf(f)], ['Tap again to clear your answers', '₹200']);
  b().dispatchEvent(new win.Event('blur'));
  assert.equal(b().textContent, 'Start again', 'moving away takes the question back');
  b().click();
  b().click();
  assert.deepEqual([totalOf(f), f.$('input[maxlength="300"]').value, f.$('.sum > .msg').textContent, b().hidden], ['₹100', '', 'Your answers are cleared.', true]);
});

test('answers are kept in the tab only if the shop asks, and nothing odd gets in', () => {
  const fields = [choice('a', [opt('x', 100), opt('y', 200)], { default: 'x' }), { id: 't', type: 'text', label: 't' }, { id: 'm', type: 'multi', label: 'm', options: [opt('p', 1)] }];
  const on = config(fields, { remember: true, discounts: [{ percent: 10, code: 'SAVE10' }] });
  const fillIn = (f) => { type(f.$('input[maxlength="300"]'), 'hello'); };
  const text = (f) => f.$('input[maxlength="300"]').value;
  let f = mount(config(fields));
  fillIn(f);
  assert.equal(win.sessionStorage.length, 0, 'off unless asked for');
  f.destroy();
  f = mount(on);
  fillIn(f);
  type(f.$('.code input'), 'SAVE10');
  f.destroy();
  f = mount(on);
  assert.deepEqual([text(f), totalOf(f), f.$('.code .msg').textContent], ['hello', '₹90', 'Code added.']);
  f.update(on, { reset: true });
  assert.deepEqual([text(f), totalOf(f)], ['', '₹100'], 'clearing the form does not bring them back');
  fillIn(f);
  f.$('.again').click();
  f.$('.again').click();
  assert.equal(win.sessionStorage.length, 0);
  f.destroy();
  const [key] = (() => { const g = mount(on); fillIn(g); const k = Object.keys(win.sessionStorage); g.destroy(); return k; })();
  for (const bad of ['{', '5', 'null', '{"answers":5}', '{"answers":{"a":["y"],"t":{"x":1},"m":"p","zzz":1,"__proto__":{"q":1}},"code":{}}']) {
    win.sessionStorage.setItem(key, bad);
    const g = mount(on);
    assert.deepEqual([text(g), totalOf(g)], ['', '₹100'], bad);
    g.destroy();
  }
  assert.deepEqual(logs, []);
});

test('a page can start the form from answers it already knows, and read them back', () => {
  const c = config([choice('a', [opt('x', 100), opt('y', 200)], { default: 'x' }), qty('n', { price: 5 })]);
  const f = mount(c, { answers: { a: 'y', n: 3, nope: 'z' } });
  assert.equal(totalOf(f), '₹215');
  assert.deepEqual(JSON.parse(JSON.stringify(f.answers())), { a: 'y', n: '3' });
  f.answers().a = 'x';
  assert.equal(totalOf(f), '₹215', 'the copy is only a copy');
  assert.equal(totalOf(mount(c, { answers: { a: 'gone' } })), '₹0');
});
