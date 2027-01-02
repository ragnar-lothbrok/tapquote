// The samples pages and the local server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { connect } from 'node:net';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const wait = () => new Promise((r) => { setTimeout(r, 10); });
const NAMES = ['cake', 'hamper', 'painting', 'event', 'website'];

async function page(file, script, { search = '', offline = false } = {}) {
  const w = new JSDOM(read(file).replace(/<script src=.*<\/script>/g, ''), { url: `http://localhost/${file}${search}`, runScripts: 'outside-only' }).window;
  w.fetch = async (path) => { if (offline) throw new Error('offline'); return { json: async () => JSON.parse(read(path)) }; };
  w.eval(read('dist/tapquote.min.js'));
  w.eval(read(script));
  await wait();
  return w.document;
}
const heading = (d, spot) => d.querySelector(`${spot} > div`).shadowRoot.querySelector('h2').textContent;
const title = (name) => JSON.parse(read(`templates/${name}.json`)).title.en;

test('samples page: each button shows its own sample and links to it', async () => {
  const d = await page('index.html', 'site/home.js');
  assert.equal(heading(d, '#demo'), title('cake'));
  for (const name of NAMES) {
    d.querySelector(`#pick button[data-t=${name}]`).click();
    await wait();
    assert.equal(heading(d, '#demo'), title(name));
    assert.equal(d.querySelector('#pick [aria-pressed=true]').dataset.t, name);
    assert.ok(d.getElementById('edit').href.endsWith(`editor.html?t=${name}`));
  }
});

test('single sample page: opens the sample in the link, and only a known one', async () => {
  for (const name of NAMES) assert.equal(heading(await page('demo.html', 'site/demo.js', { search: `?t=${name}` }), '#shop'), title(name));
  assert.equal(heading(await page('demo.html', 'site/demo.js', { search: '?t=https://other.example/x' }), '#shop'), title('cake'));
});

test('sample pages say so when the sample cannot be loaded', async () => {
  for (const [file, script, spot] of [['index.html', 'site/home.js', '#demo'], ['demo.html', 'site/demo.js', '#shop']]) {
    assert.match((await page(file, script, { offline: true })).querySelector(spot).textContent, /could not be loaded/, file);
  }
});

async function serve(port = '0') {
  const child = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, PORT: port }, stdio: ['ignore', 'pipe', 'pipe'] });
  return { child, line: async (stream = child.stdout) => String((await once(stream, 'data'))[0]).trim() };
}

test('local server: serves the pages, survives bad addresses and stays inside the folder', async (t) => {
  const { child, line } = await serve();
  t.after(() => child.kill());
  const base = await line();
  const port = new URL(base).port;
  for (const [path, type] of [['', 'text/html; charset=utf-8'], ['docs/', 'text/html; charset=utf-8'], ['dist/tapquote.min.js', 'text/javascript; charset=utf-8'], ['templates/cake.json', 'application/json; charset=utf-8']]) {
    const r = await fetch(base + path);
    assert.deepEqual([r.status, r.headers.get('content-type')], [200, type], path);
  }
  const moved = await fetch(`${base}docs`);
  assert.equal(moved.url, `${base}docs/`);
  // Sent by hand, because fetch tidies addresses before sending them.
  const raw = (path) => new Promise((done, fail) => {
    const s = connect(port, '127.0.0.1', () => s.write(`GET ${path} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`));
    let out = '';
    s.on('data', (b) => { out += b; }).on('end', () => done(out.split('\r\n')[0])).on('error', fail);
  });
  for (const path of ['/%', '/%E0%A4%A', '/nothing-here', '/../../../../etc/hosts', '/%2e%2e/%2e%2e/%2e%2e/%2e%2e/etc/hosts', '/..%2f..%2f..%2f..%2f..%2fetc/hosts']) assert.match(await raw(path), / 404 /, path);
  assert.equal((await fetch(base)).status, 200, 'still running');
  const second = await serve(port);
  assert.match(await second.line(second.child.stderr), /already in use/);
});
