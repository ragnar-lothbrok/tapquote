// Fails when the docs fall behind the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { JSDOM } from 'jsdom';
import { validate } from '../src/validate.js';
import { price } from '../src/price.js';

const read = (p) => readFileSync(p, 'utf8');
const pages = readdirSync('docs').filter((f) => f.endsWith('.html'));
const dom = (file) => new JSDOM(read(`docs/${file}`)).window.document;
const codes = (doc) => new Set([...doc.querySelectorAll('code')].flatMap((c) => c.textContent.match(/[A-Za-z_][\w:-]*/g) || []));
const names = (text) => [...text.matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);
const { version } = JSON.parse(read('package.json'));

test('the config page names every setting the checker accepts', () => {
  const src = read('src/validate.js');
  const lists = src.slice(src.indexOf('const TOP'), src.indexOf('function near'));
  const inKeys = src.split('\n').filter((l) => /(?<![.\w])keys\(/.test(l)).join('\n');
  const settings = new Set([...names(lists), ...names(inKeys)]);
  assert.ok(settings.size > 55, `found only ${settings.size} settings`);
  const have = codes(dom('config.html'));
  const missing = [...settings].filter((s) => !have.has(s));
  assert.deepEqual(missing, [], 'add these to docs/config.html');
});

test('the config page states the real limits', () => {
  const text = dom('config.html').querySelector('#limits + .tw').textContent.replace(/\s+/g, ' ');
  const src = read('src/validate.js');
  for (const [what, pattern, shown] of [
    ['questions', /fields\.length > (\d+)/, /Questions in a form\s*(\d+)/],
    ['options', /list\.length > (\d+)/, /in one question\s*(\d+)/],
    ['discounts', /discounts\.length > (\d+)/, /Discounts\s*(\d+)/],
  ]) assert.equal(shown.exec(text)[1], pattern.exec(src)[1], what);
  assert.match(text, new RegExp(`WhatsApp link\\s*${/MAX_LINK = (\d+)/.exec(read('src/message.js'))[1].replace(/(\d)(\d{3})$/, '$1,$2')} `));
});

test('the example on the config page is valid and priced as the API page says', () => {
  const cfg = JSON.parse(dom('config.html').querySelector('#example + pre').textContent);
  assert.deepEqual(validate(cfg).errors, []);
  assert.equal(price(cfg, { size: 'one' }).total, 85000);
  assert.match(dom('embed.html').querySelector('#price ~ pre').textContent, /85000/);
});

test('the API page names every function, attribute, result field and code', () => {
  const have = codes(dom('embed.html'));
  const index = read('src/index.js');
  const exported = /export \{([^}]+)\}/.exec(index)[1].split(',').map((s) => s.trim()).concat('version');
  const attributes = [...index.matchAll(/getAttribute\('(data-[a-z]+)'\)/g)].map((m) => m[1]);
  const cfg = { tapquote: 1, title: 'T', shop: { name: 'S', whatsapp: '910000000000' }, currency: 'INR', fields: [{ id: 'a', type: 'text', label: 'A' }] };
  const result = Object.keys(price(cfg, {}));
  const widget = read('src/widget.js');
  const form = [...widget.slice(widget.lastIndexOf('return {')).matchAll(/^\s+(\w+)[:,]/gm)].map((m) => m[1]).filter((n) => n !== 'showError');
  const detail = /detail: \{([^}]+)\}/.exec(widget)[1].split(',').map((s) => s.split(':')[0].trim());
  const problemCodes = [...new Set([...read('src/price.js').matchAll(/bad\('(\w+)'/g)].map((m) => m[1]))];
  const kinds = [...new Set([...read('src/price.js').matchAll(/kind: '(\w+)'/g)].map((m) => m[1]))];
  assert.ok(exported.length >= 7 && attributes.length === 3 && result.length >= 10 && form.length >= 4 && detail.length === 4 && problemCodes.length === 11 && kinds.length >= 4);
  const all = [...exported, ...attributes, ...result, ...form, ...detail, ...problemCodes, ...kinds, 'base', 'item', 'tapquote:send', 'onchange', 'language'];
  assert.deepEqual(all.filter((n) => !have.has(n)), [], 'add these to docs/embed.html');
});

test('docs pages load nothing from outside and every local link works', () => {
  assert.deepEqual(pages.sort(), ['config.html', 'embed.html', 'index.html']);
  for (const file of pages) {
    const doc = dom(file);
    for (const e of doc.querySelectorAll('script[src],link[href]:not([rel=canonical]),img[src],iframe[src],source[src]')) {
      const url = e.getAttribute('src') || e.getAttribute('href');
      assert.doesNotMatch(url, /^(https?:)?\/\//, `${file} loads ${url}`);
      assert.ok(existsSync(join('docs', url)), `${file}: ${url} is missing`);
    }
    assert.equal(doc.querySelectorAll('style').length, 0);
    assert.doesNotMatch(read('docs/docs.css'), /@import|url\(/);
    for (const a of doc.querySelectorAll('a[href]')) {
      const href = a.getAttribute('href');
      if (/^https:\/\//.test(href)) { assert.match(href, /^https:\/\/github\.com\/ragnar-lothbrok\/tapquote/, `${file}: ${href}`); continue; }
      const [path, hash] = href.split('#');
      const target = path ? join('docs', path.endsWith('/') ? `${path}index.html` : path) : `docs/${file}`;
      assert.ok(existsSync(target), `${file}: ${href} is missing`);
      if (hash && target.endsWith('.html')) assert.ok(new JSDOM(read(target)).window.document.getElementById(hash), `${file}: ${href} has no such heading`);
    }
    assert.match(doc.querySelector('footer').textContent, new RegExp(`tapquote ${version.replace(/\./g, '\\.')}\\.`));
  }
  assert.ok(read('docs/embed.html').includes(`tapquote@v${version}/dist/`));
});

test('links between the README, the guide and the site work', () => {
  for (const file of ['README.md', 'CONTRIBUTING.md']) {
    for (const m of read(file).matchAll(/\]\((?!https?:|#)([^)#]+)/g)) assert.ok(existsSync(join(dirname(file), m[1])), `${file}: ${m[1]} is missing`);
  }
  assert.match(read('README.md'), /\(CONTRIBUTING\.md\)/);
  assert.match(read('index.html'), /href="docs\/"/);
});

test('the README and the docs give the same steps to run it locally', () => {
  const readme = read('README.md');
  const section = readme.slice(readme.indexOf('## Run it locally'), readme.indexOf('## For developers'));
  assert.ok(readme.indexOf('## Run it locally') > 0 && readme.indexOf('## Run it locally') < readme.indexOf('## The config file'));
  const fromReadme = [...section.matchAll(/```\n([^]*?)```/g)].flatMap((m) => m[1].split('\n')).map((l) => l.trim()).filter(Boolean);
  const doc = dom('index.html');
  const fromDocs = [];
  for (let e = doc.getElementById('local').nextElementSibling; e && e.tagName !== 'H2'; e = e.nextElementSibling) {
    for (const pre of e.matches('pre') ? [e] : e.querySelectorAll('pre')) fromDocs.push(...pre.textContent.split('\n').map((l) => l.trim()).filter(Boolean));
  }
  assert.ok(fromDocs.length >= 7, 'the docs page has the commands');
  assert.deepEqual(fromDocs, fromReadme);
  const scripts = JSON.parse(read('package.json')).scripts;
  for (const c of fromDocs) { const m = /npm run (\w+)/.exec(c); if (m) assert.ok(scripts[m[1]], c); }
  const port = /PORT \|\| (\d+)/.exec(read('scripts/serve.mjs'))[1];
  for (const text of [section, doc.querySelector('main').textContent]) {
    assert.ok(text.includes(`http://127.0.0.1:${port}/`));
    assert.match(text, /Ctrl and C/);
  }
  for (const page of pages) assert.ok(dom(page).querySelector('header a[href$="#local"]'), `${page} links to the steps`);
});

test('the size the docs quote is the size of the built file', async () => {
  const { gzipSync } = await import('node:zlib');
  const out = readFileSync('dist/tapquote.min.js');
  const line = `dist/tapquote.min.js  ${(out.length / 1024).toFixed(1)} KB, ${(gzipSync(out).length / 1024).toFixed(1)} KB gzipped`;
  assert.ok(read('README.md').includes(line), `README should quote: ${line}`);
  assert.ok(dom('index.html').querySelector('main').textContent.includes(line), `docs should quote: ${line}`);
  const round = `${Math.round(out.length / 1024)} KB`;
  for (const file of ['README.md', 'CONTRIBUTING.md', 'docs/index.html', 'docs/embed.html']) assert.ok(read(file).includes(round), `${file} should say ${round}`);
});

test('the README and the docs say how many tests there are', async () => {
  const { readdirSync: list } = await import('node:fs');
  const count = list('test').filter((f) => f.endsWith('.test.js')).reduce((n, f) => n + (read(`test/${f}`).match(/^test\(/gm) || []).length, 0);
  assert.ok(read('README.md').includes(`all ${count} tests`) && read('README.md').includes(`pass ${count}`), `README should say ${count}`);
  assert.ok(dom('index.html').querySelector('main').textContent.includes(`pass ${count}`), `docs should say ${count}`);
});

test('the README records the decisions and the samples use the date rules', () => {
  const readme = read('README.md');
  assert.match(readme, /## Decisions made for the owner to confirm/);
  for (const name of ['minDays', 'maxDays', 'closedDays', 'closedDates', 'image']) assert.ok(readme.includes(`\`${name}\``), name);
  assert.equal(JSON.parse(read('templates/cake.json')).fields.find((f) => f.type === 'date').minDays, 1);
  assert.equal(JSON.parse(read('templates/event.json')).fields.find((f) => f.type === 'date').minDays, 7);
});

// ---- Diagrams, pictures and links ----
const DIAGRAMS = ['architecture', 'customer-flow', 'data-model', 'owner-flow', 'price-order'];
const squash = (text) => text.replace(/\s+/g, '');
const labels = (name) => [...new JSDOM(read(`docs/diagrams/${name}.drawio`), { contentType: 'text/xml' }).window.document.querySelectorAll('mxCell[value]')].map((c) => c.getAttribute('value')).filter(Boolean);

test('every diagram has an editable file and a picture with the same words, and the README shows it', async () => {
  const { readdirSync: list } = await import('node:fs');
  assert.deepEqual(list('docs/diagrams').sort(), DIAGRAMS.flatMap((n) => [`${n}.drawio`, `${n}.svg`]));
  const readme = read('README.md');
  for (const name of DIAGRAMS) {
    const svg = new JSDOM(read(`docs/diagrams/${name}.svg`), { contentType: 'image/svg+xml' }).window.document;
    const words = squash(svg.documentElement.textContent);
    assert.ok(labels(name).length > 5, name);
    for (const l of labels(name)) for (const line of l.split('\n')) assert.ok(words.includes(squash(line)), `${name}.svg is missing "${line}". Export it again.`);
    assert.equal(svg.querySelectorAll('script, foreignObject, image').length, 0, `${name}.svg should be plain shapes and text`);
    assert.ok(readme.includes(`(docs/diagrams/${name}.svg)`), `README should show ${name}`);
  }
});

test('the price example in the diagram is what the engine works out', async () => {
  const { price } = await import('../src/price.js');
  const cfg = {
    tapquote: 1, title: 'T', shop: { name: 'S', whatsapp: '910000000000' }, currency: 'INR', base: { label: 'Start', amount: 200 },
    fields: [
      { id: 'n', type: 'quantity', label: 'Pieces', price: 30 },
      { id: 'speed', type: 'choice', label: 'Speed', options: [{ id: 'express', label: 'Express', price: { multiply: 1.1 } }] },
      { id: 'delivery', type: 'choice', label: 'Delivery', extra: true, options: [{ id: 'yes', label: 'Yes', price: 60 }] },
    ],
    discounts: [{ percent: 5, when: { subtotalAtLeast: 1000 } }], minimumCharge: 1500, estimate: { below: 10, above: 10, roundTo: 50 },
  };
  const r = price(cfg, { n: 60, speed: 'express', delivery: 'yes' });
  let sum = 0;
  const running = r.lines.map((l) => { sum += l.amount; return sum / 100; });
  assert.deepEqual(running, [200, 2000, 2200, 2090, 2150]);
  const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
  const all = labels('price-order');
  for (const n of [2000, 2200, 2090, 2150]) assert.ok(all.includes(rupees(n)), rupees(n));
  assert.ok(all.includes(`${rupees(r.low / 100)} to ${rupees(r.high / 100)}`));
});

test('the data model diagram names every setting the checker accepts', () => {
  const source = read('src/validate.js');
  const words = labels('data-model').join(' ');
  const lists = [/const TOP = \[(.*?)\];/s, /const COMMON = \[(.*?)\];/s, /const FIELD_KEYS = \{(.*?)\};/s].map((re) => re.exec(source)[1]).join();
  for (const [, name] of lists.matchAll(/'(\w+)'/g)) assert.match(words, new RegExp(`\\b${name}\\b`), name);
});

test('the README: every link inside the project goes somewhere', async () => {
  const { existsSync } = await import('node:fs');
  for (const file of ['README.md', 'CONTRIBUTING.md']) {
    const anchors = (f) => [...read(f).matchAll(/^#+ (.+)$/gm)].map(([, h]) => h.toLowerCase().replace(/[^\p{L}\p{N}\- ]/gu, '').replace(/ /g, '-'));
    for (const [, to] of read(file).matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^https?:/.test(to)) continue;
      const [path, hash] = to.split('#');
      assert.ok(!path || existsSync(path), `${file}: ${to}`);
      if (hash) assert.ok(anchors(path || file).includes(hash), `${file}: ${to}`);
    }
  }
});

test('the how-to uses the names that are on the screen', () => {
  const readme = read('README.md');
  const how = readme.slice(readme.indexOf('## How to use it'), readme.indexOf('## Run it locally'));
  const screen = ['site/editor.js', 'editor.html', 'src/lang/en.js'].map(read).join('\n');
  const names = [...how.matchAll(/\*\*([^*]+?)\*\*/g)].map((m) => m[1]).filter((n) => !/\.$/.test(n));
  assert.ok(names.length > 25);
  for (const n of names) assert.ok(screen.toLowerCase().includes(n.toLowerCase()), `"${n}" is not on any screen`);
});
