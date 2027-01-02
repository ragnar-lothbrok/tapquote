// The editor hands out code that loads a published version. This runs that code with the
// real published file, so a shop never gets a form that its script cannot show.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const tick = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function copiedCode(sample, saved, unreleased = '') {
  const dom = new JSDOM(read('editor.html').replace(/<script(?![^>]*ld\+json)[^>]*src=[^>]*><\/script>/g, ''), { url: `http://localhost/editor.html${sample && `?t=${sample}`}`, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  let code;
  w.scrollTo = () => {};
  w.fetch = async (path) => ({ json: async () => JSON.parse(read(path)) });
  Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async (t) => { code = t; } } });
  if (saved) w.localStorage.setItem('tapquote-editor', JSON.stringify(saved));
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.eval(read('dist/tapquote.min.js'));
  w.eval(read('site/editor.js').replace('const UNRELEASED = {', (m) => m + unreleased));
  await tick(5);
  [...w.document.querySelectorAll('button')].find((b) => b.textContent === 'Copy code for my website').click();
  await tick(5);
  return code;
}

test('copied code for every sample works with the published script it loads', async () => {
  for (const sample of readdirSync('templates').map((f) => f.replace('.json', ''))) {
    const code = await copiedCode(sample);
    const [, version] = code.match(/@v([\d.]+)\/dist/);
    const file = `test/fixtures/tapquote-${version}.min.js`;
    assert.ok(existsSync(file), `v${version} is handed out, but there is no published copy of it in test/fixtures`);
    const config = code.slice(code.indexOf('>') + 1, code.lastIndexOf('</script>'));
    const { window: w } = new JSDOM('<div id="shop"></div>', { url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true });
    w.eval(read(file));
    assert.equal(w.eval('TapQuote.version'), version);
    w.config = JSON.parse(config);
    const errors = w.eval('TapQuote.validate(config).errors');
    assert.equal(errors.length, 0, `${sample}: ${JSON.stringify(errors)}`);
    w.eval('form = TapQuote.mount(document.getElementById("shop"), config)');
    const root = w.document.querySelector('#shop > div').shadowRoot;
    assert.ok(root.querySelector('a.go'), sample);
    assert.match(root.querySelector('.tot b').textContent, /₹/, sample);
  }
});

const NEW = {
  soldOut: (c) => { c.fields[0].options[0].soldOut = true; }, code: (c) => { c.discounts[0].code = 'SAVE10'; },
  remember: (c) => { c.remember = true; }, timeZone: (c) => { c.shop.timeZone = 'Asia/Kolkata'; },
};
const cake = (make) => { const c = JSON.parse(read('templates/cake.json')); make(c); return c; };

test('the settings that came with 0.3.0 work in copied code, and 0.2.0 refuses them', async () => {
  const load = (version) => { const { window: w } = new JSDOM('', { url: 'http://localhost/', runScripts: 'outside-only' }); w.eval(read(`test/fixtures/tapquote-${version}.min.js`)); return w; };
  const old = load('0.2.0');
  for (const [name, make] of Object.entries(NEW)) {
    const code = await copiedCode('', cake(make));
    const now = load(code.match(/@v([\d.]+)\/dist/)[1]);
    const count = (w) => { w.cfg = JSON.parse(code.slice(code.indexOf('>') + 1, code.lastIndexOf('</script>'))); return w.eval('TapQuote.validate(cfg).errors.length'); };
    assert.equal(count(now), 0, name);
    assert.ok(count(old) > 0, name);
  }
});

test('a form that needs something not published yet gets no code to copy', async () => {
  const entry = "'discount codes': (c) => (c.discounts || []).some((d) => 'code' in d),";
  assert.equal(await copiedCode('', cake(NEW.code), entry), undefined);
  assert.match(await copiedCode('', cake(() => {}), entry), /@v[\d.]+\/dist/, 'other forms are not held back');
});

test('every setting that came after the published version is held back', () => {
  const words = (file) => [/const TOP = \[(.*?)\];/s, /const COMMON = \[(.*?)\];/s, /const FIELD_KEYS = \{(.*?)\};/s].map((re) => re.exec(read(file))[1]).join() + [...read(file).matchAll(/keys\([^[]*\[(.*?)\]/g)].map((m) => m[1]).join();
  const now = new Set([...words('src/validate.js').matchAll(/'(\w+)'/g)].map((m) => m[1]));
  const since = (version) => [...now].filter((k) => !new RegExp(`["'\`]${k}["'\`]`).test(read(`test/fixtures/tapquote-${version}.min.js`)));
  assert.ok(since('0.2.0').length >= 4, 'this check can tell versions apart');
  const held = /const UNRELEASED = \{(.*?)\n\};/s.exec(read('site/editor.js'))[1];
  const { version } = JSON.parse(read('package.json'));
  assert.deepEqual(since(version).filter((k) => !held.includes(`'${k}'`)), []);
});
