// Runs the real editor page, with the built widget, in a simulated browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { validate } from '../src/validate.js';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const KEY = 'tapquote-editor';
const PHOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
const tick = (ms = 0) => new Promise((r) => { setTimeout(r, ms); });

/** Opens the editor. saved: what an earlier visit left in the browser. */
async function open({ saved, search = '', offline = false, storageFull = false } = {}) {
  const html = read('editor.html').replace(/<script src=.*<\/script>/g, '');
  const dom = new JSDOM(html, { url: `http://localhost/editor.html${search}`, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  const copied = [];
  const files = [];
  w.scrollTo = () => {};
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.fetch = async (path) => { if (offline) throw new Error('offline'); const body = read(path); return { ok: true, json: async () => JSON.parse(body), text: async () => body }; };
  Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async (t) => { copied.push(t); } } });
  w.URL.createObjectURL = (blob) => { files.push(blob); return 'blob:test'; };
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function click() { files.at(-1).saveAs = this.download; };
  // jsdom cannot draw, so the picture steps are stood in for.
  w.Image = class { constructor() { this.naturalWidth = 1200; this.naturalHeight = 800; } async decode() { if (w.badPicture) throw new Error('not a picture'); } };
  w.HTMLCanvasElement.prototype.getContext = function getContext() { w.canvas = this; return { fillRect() {}, drawImage(...a) { w.drawn = a.slice(1); } }; };
  w.HTMLCanvasElement.prototype.toDataURL = () => PHOTO;
  if (saved !== undefined) w.localStorage.setItem(KEY, typeof saved === 'string' ? saved : JSON.stringify(saved));
  if (storageFull) w.Storage.prototype.setItem = () => { throw new Error('full'); };
  w.eval(read('dist/tapquote.min.js'));
  w.eval(read('site/editor.js'));
  await tick(5);

  const d = w.document;
  const fire = (el, ...types) => types.forEach((t) => el.dispatchEvent(new w.Event(t, { bubbles: true })));
  const all = (sel, root = d) => [...root.querySelectorAll(sel)];
  const control = (label, root = d) => {
    const l = all('.fl', root).find((e) => e.firstChild.textContent.startsWith(label));
    assert.ok(l, `no box called "${label}"`);
    return l.querySelector('input,select,textarea');
  };
  const button = (name, root = d) => {
    const b = all('button', root).find((e) => e.textContent === name || e.getAttribute('aria-label') === name);
    assert.ok(b, `no button called "${name}"`);
    return b;
  };
  const check = (name, root = d) => all('.ck', root).find((e) => e.textContent === name).querySelector('input');
  return {
    w, d, all, control, button, copied, files,
    q: (id) => d.getElementById(`q-${id}`),
    cfg: () => JSON.parse(d.getElementById('json').value),
    stored: () => JSON.parse(w.localStorage.getItem(KEY)),
    type: async (el, v) => { el.focus(); el.value = v; fire(el, 'input', 'change'); await tick(270); },
    pick: (el, v) => { el.value = v; fire(el, 'change'); },
    tick: (name, root) => { const c = check(name, root); c.checked = !c.checked; fire(c, 'change'); },
    press: async (name, root) => { button(name, root).click(); await tick(10); },
    upload: async (el, file) => { Object.defineProperty(el, 'files', { value: [file], configurable: true }); fire(el, 'change'); await tick(10); },
    undo: () => all('.undo')[0].click(),
    canUndo: () => !all('.undo')[0].disabled,
    toast: () => d.getElementById('toast').textContent,
    problems: () => d.getElementById('problems').textContent,
    preview: () => d.querySelector('#preview > div')?.shadowRoot,
  };
}
const cake = () => JSON.parse(read('templates/cake.json'));

test('editor: opens with the cake sample, or the one the link names', async () => {
  assert.equal((await open()).cfg().title.en, cake().title.en);
  const e = await open({ search: '?t=painting' });
  assert.deepEqual(e.cfg(), JSON.parse(read('templates/painting.json')));
  assert.equal(e.w.location.search, '', 'a reload must not bring the sample back over later edits');
  assert.equal((await open({ search: '?t=../package' })).cfg().title.en, cake().title.en, 'only known names');
});

test('editor: work with a mistake in it is still there after a reload', async () => {
  const e = await open();
  await e.type(e.control('Shop name'), 'Made Up Bakery');
  await e.type(e.control('WhatsApp number'), '');
  assert.match(e.problems(), /Please fix these/);
  const again = await open({ saved: e.stored() });
  assert.equal(again.cfg().shop.name, 'Made Up Bakery');
  assert.equal(again.cfg().shop.whatsapp, '');
  assert.match(again.problems(), /WhatsApp number/);
  await again.type(again.control('WhatsApp number'), '910000000000');
  assert.ok(again.preview().querySelector('form'), 'the preview comes back once it is fixed');
});

test('editor: saved text that is not a form is replaced by the sample', async () => {
  for (const saved of ['{oops', 'null', '[]', '{"fields":5}', '{"tapquote":1,"shop":{},"fields":[{"type":"magic"}]}', '{"shop":{},"fields":[{"id":"a","type":"choice"}]}', '{"shop":{},"fields":[null]}']) {
    const e = await open({ saved });
    assert.equal(e.cfg().title.en, cake().title.en, saved);
  }
});

test('editor: undo takes back typing one box at a time, and never loses other typing', async () => {
  const e = await open();
  const first = e.cfg().shop.name;
  assert.equal(e.canUndo(), false);
  await e.press('Add a discount');
  await e.type(e.control('Shop name'), 'One');
  await e.type(e.control('Shop name'), 'One Two');
  await e.type(e.control('WhatsApp number'), '911111111111');
  e.undo();
  assert.equal(e.cfg().shop.whatsapp, '910000000000');
  assert.equal(e.cfg().shop.name, 'One Two', 'the other box is left alone');
  e.undo();
  assert.equal(e.cfg().shop.name, first, 'typing in one box is one step');
  const n = e.cfg().discounts.length;
  e.undo();
  assert.equal((e.cfg().discounts || []).length, n - 1);
  assert.equal(e.canUndo(), false);
});

test('editor: says so when a sample cannot be loaded', async () => {
  assert.match((await open({ offline: true })).toast(), /could not be loaded/);
});

test('editor: says so when the browser cannot save, and only once', async () => {
  const e = await open({ storageFull: true });
  assert.match(e.toast(), /could not save your work/);
  e.d.getElementById('toast').textContent = '';
  await e.type(e.control('Shop name'), 'X');
  assert.equal(e.toast(), '');
  assert.equal(e.cfg().shop.name, 'X', 'editing still works');
});

test('editor: every kind of question can be added and is correct as it stands', async () => {
  const e = await open();
  const kinds = [...e.d.querySelector('[aria-label="Kind of question"]').options].map((o) => o.value);
  assert.deepEqual(kinds.sort(), ['box', 'choice', 'date', 'multi', 'quantity', 'size', 'text']);
  for (const k of kinds) {
    e.pick(e.d.querySelector('[aria-label="Kind of question"]'), k);
    await e.press('Add');
    assert.equal(e.cfg().fields.at(-1).type, k);
    assert.deepEqual(validate(e.cfg()).errors, [], k);
  }
  assert.equal(new Set(e.cfg().fields.map((f) => f.id)).size, e.cfg().fields.length, 'ids stay different');
});

test('editor: every way of pricing an option gives a correct form', async () => {
  const e = await open();
  const id = e.cfg().fields[0].id;
  const box = () => e.q(id).querySelector('.op');
  for (const [kind, want] of [['free', undefined], ['fixed', 100], ['change', { multiply: 1.1 }]]) {
    e.pick(e.control('How it is priced', box()), kind);
    assert.deepEqual(e.cfg().fields[0].options[0].price, want);
    assert.deepEqual(validate(e.cfg()).errors, []);
  }
  await e.type(e.control('Change in %', box()), '-15');
  assert.equal(e.cfg().fields[0].options[0].price.multiply, 0.85);
});

test('editor: bulk price steps can be added and removed', async () => {
  const e = await open();
  e.pick(e.d.querySelector('[aria-label="Kind of question"]'), 'quantity');
  await e.press('Add');
  const last = () => e.cfg().fields.at(-1);
  const box = () => e.q(last().id);
  e.pick(e.control('How it is priced', box()), 'tiers');
  await e.press('Add a step', box());
  assert.deepEqual(last().price.tiers, [{ upTo: 10, rate: 10 }, { upTo: 20, rate: 9 }, { rate: 9 }]);
  await e.press('Remove step 3', box());
  assert.deepEqual(last().price.tiers, [{ upTo: 10, rate: 10 }, { rate: 9 }], 'the last step has no end');
  assert.deepEqual(validate(e.cfg()).errors, []);
});

test('editor: deleting a question also removes what pointed at it', async () => {
  const saved = {
    tapquote: 1, title: 'T', shop: { name: 'S', whatsapp: '910000000000' }, currency: 'INR',
    fields: [
      { id: 'n', type: 'quantity', label: 'N', price: 5 },
      { id: 'a', type: 'choice', label: 'A', showIf: { field: 'n', atLeast: 2 }, options: [{ id: 'x', label: 'X', price: { perUnit: 3, of: 'n' } }, { id: 'y', label: 'Y', price: { multiply: 2, on: ['n'] } }] },
      { id: 'b', type: 'text', label: 'B', showIf: { field: 'a', is: 'x' } },
    ],
    discounts: [{ percent: 5, when: { field: 'n', atLeast: 10 } }, { percent: 1 }],
  };
  assert.deepEqual(validate(saved).errors, []);
  const e = await open({ saved });
  await e.press('Delete option 1', e.q('a'));
  assert.equal(e.cfg().fields[2].showIf, undefined);
  e.undo();
  await e.press('Delete question', e.q('n'));
  assert.deepEqual(validate(e.cfg()).errors, []);
  assert.equal(e.cfg().fields[0].showIf, undefined);
  assert.deepEqual(e.cfg().discounts, [{ percent: 1 }]);
  e.undo();
  assert.deepEqual(e.cfg(), saved);
});

test('editor: date rules', async () => {
  const e = await open();
  const day = () => e.cfg().fields.find((f) => f.type === 'date');
  const box = () => e.q(day().id);
  await e.type(e.control('Days of notice you need', box()), '3');
  e.tick('Sunday', box());
  e.tick('Monday', box());
  for (const date of ['2027-03-04', '2027-01-26', '2027-01-26']) { box().querySelector('input[type=date]').value = date; await e.press('Add these dates', box()); }
  assert.deepEqual([day().minDays, day().closedDays, day().closedDates], [3, ['mon', 'sun'], ['2027-01-26', '2027-03-04']]);
  assert.deepEqual(validate(e.cfg()).errors, []);
  e.tick('Sunday', box());
  e.tick('Monday', box());
  await e.press('Remove 26 January 2027', box());
  await e.press('Remove 4 March 2027', box());
  assert.deepEqual([day().closedDays, day().closedDates], [undefined, undefined]);
});

test('editor: a picture is cut to a small square, shown, and can be removed', async () => {
  const e = await open();
  const option = () => e.cfg().fields[0].options[0];
  const box = () => e.q(e.cfg().fields[0].id).querySelector('.op');
  await e.upload(box().querySelector('input[type=file]'), {});
  assert.equal(option().image, PHOTO);
  assert.deepEqual([e.w.canvas.width, e.w.canvas.height], [200, 200]);
  assert.deepEqual(e.w.drawn, [200, 0, 800, 800, 0, 0, 200, 200], 'the middle of a 1200 by 800 photo');
  assert.equal(e.preview().querySelector('img.ph').src, PHOTO);
  await e.press('Remove the picture of option 1', box());
  assert.equal(option().image, undefined);
  e.w.badPicture = true;
  await e.upload(box().querySelector('input[type=file]'), {});
  assert.match(e.toast(), /could not be read/);
  assert.equal(option().image, undefined);
});

/** Opens a page in a fresh browser window with its scripts running. */
const visit = (html) => new JSDOM(html, { url: 'http://localhost/', runScripts: 'dangerously' }).window;

test('editor: the three exports carry the whole form, pictures and hostile text included', async () => {
  const saved = cake();
  saved.fields[0].options[0].image = PHOTO;
  saved.fields[0].options[1].label = '</script><img src=x onerror=alert(1)>';
  saved.title = { ...saved.title, en: '</title><b>Cakes & more' };
  const e = await open({ saved });
  await e.press('Copy code for my website');
  await e.press('Download a ready page');
  await e.press('Save a copy of my form');
  const code = e.copied[0];
  assert.match(code, /^<script src="https:\/\/cdn\.jsdelivr\.net\/gh\/ragnar-lothbrok\/tapquote@v[\d.]+\/dist\/tapquote\.min\.js">\n/);
  assert.equal(code.match(/<\/script/g).length, 1);
  assert.deepEqual(JSON.parse(new JSDOM(code).window.document.querySelector('script').textContent), saved);
  assert.deepEqual(e.files.map((f) => f.saveAs), ['price-form.html', 'tapquote.json']);
  const text = (blob) => new Promise((done) => { const r = new e.w.FileReader(); r.onload = () => done(r.result); r.readAsText(blob); });
  assert.deepEqual(JSON.parse(await text(e.files[1])), saved);

  const page = visit(await text(e.files[0])).document;
  assert.equal(page.title, '</title><b>Cakes & more, Sample Cake Corner');
  const form = page.querySelector('#shop > div').shadowRoot;
  assert.equal(form.querySelector('img.ph').src, PHOTO);
  assert.equal(form.querySelectorAll('img').length, 1, 'the hostile label stayed text');
  assert.equal(page.querySelectorAll('img, b').length, 0);
});

test('editor: nothing is exported while there is a mistake', async () => {
  const e = await open();
  await e.type(e.control('WhatsApp number'), '12');
  for (const name of ['Copy code for my website', 'Download a ready page', 'Save a copy of my form']) await e.press(name);
  assert.deepEqual([e.copied, e.files], [[], []]);
  assert.match(e.toast(), /fix the problems first/);
});

test('editor: a saved file opens, and a wrong one changes nothing', async () => {
  const e = await open();
  const file = () => e.control('Or open a saved file');
  await e.upload(file(), { text: async () => read('templates/event.json') });
  assert.deepEqual(e.cfg(), JSON.parse(read('templates/event.json')));
  for (const [body, says] of [['{', /not valid JSON/], ['{"tapquote":1}', /Not used/]]) {
    await e.upload(file(), { text: async () => body });
    assert.match(e.toast(), says);
    assert.deepEqual(e.cfg(), JSON.parse(read('templates/event.json')));
  }
});

test('editor: a second language is written beside the first', async () => {
  const saved = { tapquote: 1, title: 'Sweets', shop: { name: 'S', whatsapp: '910000000000' }, currency: 'INR', fields: [{ id: 'n', type: 'quantity', label: 'N', price: 5 }] };
  const e = await open({ saved });
  e.tick('Let customers switch to हिन्दी');
  e.pick(e.control('Write the words in'), 'hi');
  await e.type(e.control('Form title'), 'मिठाई');
  assert.deepEqual(e.cfg().title, { en: 'Sweets', hi: 'मिठाई' });
  await e.type(e.control('Form title'), '');
  assert.equal(e.cfg().title, 'Sweets');
});

test('editor: a starting charge appears when typed and goes when emptied', async () => {
  const e = await open();
  const had = e.cfg().base;
  if (had) await e.type(e.control('Starting charge'), '');
  assert.equal(e.cfg().base, undefined);
  await e.type(e.control('Starting charge'), '250');
  assert.deepEqual(e.cfg().base, { label: 'Starting charge', amount: 250 });
  assert.deepEqual(validate(e.cfg()).errors, []);
});

test('editor: sold out, a discount code, the time zone and kept answers', async () => {
  const e = await open();
  const first = () => e.cfg().fields[0];
  const ops = () => e.all('.op', e.q(first().id));
  const start = first().options.findIndex((o) => o.id === first().default);
  e.tick('Sold out for now', ops()[start]);
  assert.equal(first().options[start].soldOut, true);
  assert.equal(first().default, undefined, 'it can no longer be the one chosen at the start');
  assert.deepEqual(validate(e.cfg()).errors, []);
  e.tick('Customers must type a code', e.all('.op[aria-label="Discount 1"]')[0]);
  assert.equal(e.cfg().discounts[0].code, 'OFFER10');
  await e.type(e.control('Code'), 'diwali10');
  assert.equal(e.cfg().discounts[0].code, 'DIWALI10');
  e.pick(e.control('Your time zone'), 'Asia/Kolkata');
  e.tick('Keep answers if the page is reloaded');
  assert.deepEqual([e.cfg().shop.timeZone, e.cfg().remember], ['Asia/Kolkata', true]);
  assert.deepEqual(validate(e.cfg()).errors, []);
  e.tick('Sold out for now', ops()[start]);
  e.tick('Customers must type a code', e.all('.op[aria-label="Discount 1"]')[0]);
  e.pick(e.control('Your time zone'), '');
  e.tick('Keep answers if the page is reloaded');
  assert.doesNotMatch(JSON.stringify(e.cfg()), /soldOut|"code"|timeZone|remember/);
});

test('editor: a holiday of several days is added and removed in one step', async () => {
  const e = await open();
  const day = () => e.cfg().fields.find((f) => f.type === 'date');
  const box = () => e.q(day().id);
  const add = async (from, to) => { e.control('Closed on', box()).value = from; e.control('Until', box()).value = to; await e.press('Add these dates', box()); };
  await add('2027-02-27', '2027-03-02');
  assert.deepEqual(day().closedDates, ['2027-02-27', '2027-02-28', '2027-03-01', '2027-03-02']);
  await add('2027-05-01', '2027-04-01');
  assert.match(e.d.getElementById('toast').textContent, /before the first day/);
  await add('', '2027-04-01');
  await add('2027-01-01', '2032-01-01');
  assert.match(e.d.getElementById('toast').textContent, /too many/);
  assert.equal(day().closedDates.length, 4, 'nothing was added by the mistakes');
  await add('2027-05-01', '');
  await e.press('Remove 27 February 2027 to 2 March 2027', box());
  assert.deepEqual(day().closedDates, ['2027-05-01']);
});
