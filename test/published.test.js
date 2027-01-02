// The editor hands out code that loads a published version. This runs that code with the
// real published file, so a shop never gets a form that its script cannot show.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const tick = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function copiedCode(sample, saved) {
  const dom = new JSDOM(read('editor.html').replace(/<script(?![^>]*ld\+json)[^>]*src=[^>]*><\/script>/g, ''), { url: `http://localhost/editor.html${sample && `?t=${sample}`}`, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  let code;
  w.scrollTo = () => {};
  w.fetch = async (path) => ({ json: async () => JSON.parse(read(path)) });
  Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async (t) => { code = t; } } });
  if (saved) w.localStorage.setItem('tapquote-editor', JSON.stringify(saved));
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.eval(read('dist/tapquote.min.js'));
  w.eval(read('site/editor.js'));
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

test('a form that the published script cannot show gets no code to copy, only a page that carries its own script', async () => {
  const { window: old } = new JSDOM('', { url: 'http://localhost/', runScripts: 'outside-only' });
  old.eval(read('test/fixtures/tapquote-0.2.0.min.js'));
  const plain = JSON.parse(read('templates/cake.json'));
  const changes = {
    soldOut: (c) => { c.fields[0].options[0].soldOut = true; }, code: (c) => { c.discounts[0].code = 'SAVE10'; },
    remember: (c) => { c.remember = true; }, timeZone: (c) => { c.shop.timeZone = 'Asia/Kolkata'; },
  };
  for (const [name, make] of Object.entries(changes)) {
    const cfg = JSON.parse(JSON.stringify(plain));
    make(cfg);
    old.cfg = cfg;
    assert.ok(old.eval('TapQuote.validate(cfg).errors.length') > 0, `0.2.0 knows ${name}, so it need not be held back`);
    assert.equal(await copiedCode('', cfg), undefined, name);
  }
  assert.match(await copiedCode('', plain), /@v0\.2\.0/);
});

test('every setting that came after the published version is held back', () => {
  const words = (file) => [/const TOP = \[(.*?)\];/s, /const COMMON = \[(.*?)\];/s, /const FIELD_KEYS = \{(.*?)\};/s].map((re) => re.exec(read(file))[1]).join() + [...read(file).matchAll(/keys\([^[]*\[(.*?)\]/g)].map((m) => m[1]).join();
  const now = new Set([...words('src/validate.js').matchAll(/'(\w+)'/g)].map((m) => m[1]));
  const published = read('test/fixtures/tapquote-0.2.0.min.js');
  const added = [...now].filter((k) => !new RegExp(`["'\`]${k}["'\`]`).test(published));
  const held = /const UNRELEASED = \{(.*?)\n\};/s.exec(read('site/editor.js'))[1];
  assert.deepEqual(added.filter((k) => !held.includes(`'${k}'`)), []);
  assert.ok(added.length >= 4);
});
