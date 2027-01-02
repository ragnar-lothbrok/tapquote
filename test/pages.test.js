// What search engines and link previews read, and the light and dark look.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import css from '../src/style.js';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const BASE = 'https://ragnar-lothbrok.github.io/tapquote/';
const PAGES = { 'index.html': '', 'demo.html': 'demo.html', 'editor.html': 'editor.html', 'docs/index.html': 'docs/', 'docs/config.html': 'docs/config.html', 'docs/embed.html': 'docs/embed.html' };
const doc = (file) => new JSDOM(read(file)).window.document;
const meta = (d, name) => d.querySelector(`meta[name="${name}"], meta[property="${name}"]`)?.content;

test('every public page has its own title, description and preview card', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const [file, path] of Object.entries(PAGES)) {
    const d = doc(file);
    const about = meta(d, 'description');
    assert.ok(d.title.length < 60, `${file}: title is ${d.title.length} long`);
    assert.ok(about.length >= 120 && about.length <= 155, `${file}: description is ${about.length} long`);
    titles.add(d.title);
    descriptions.add(about);
    assert.equal(d.documentElement.lang, 'en');
    assert.equal(d.querySelector('link[rel=canonical]').href, BASE + path, file);
    assert.deepEqual(['og:title', 'og:description', 'og:url', 'twitter:title', 'twitter:description'].map((n) => meta(d, n)), [d.title, about, BASE + path, d.title, about], file);
    assert.equal(meta(d, 'twitter:card'), 'summary_large_image');
    for (const n of ['og:image', 'twitter:image']) assert.ok(existsSync(meta(d, n).replace(BASE, '')), file);
    assert.ok(meta(d, 'og:image:alt'));
    assert.equal(d.querySelectorAll('h1').length, 1, file);
    const levels = [...d.querySelectorAll('h1,h2,h3,h4')].map((h) => Number(h.localName[1]));
    levels.forEach((n, i) => assert.ok(!i || n <= levels[i - 1] + 1, `${file}: a heading level is skipped`));
    for (const i of d.querySelectorAll('img')) assert.ok(i.alt, `${file}: ${i.src} needs alt text`);
  }
  assert.equal(titles.size, 6);
  assert.equal(descriptions.size, 6);
});

test('the preview picture is 1200 by 630', () => {
  const png = readFileSync('site/preview.png');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});

test('the sitemap lists exactly the public pages, and the loud example stays out of search', () => {
  assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]), Object.values(PAGES).map((p) => BASE + p));
  assert.ok(read('robots.txt').includes(`Sitemap: ${BASE}sitemap.xml`));
  assert.equal(meta(doc('examples/embed.html'), 'robots'), 'noindex');
});

test('the structured data is one block of plain facts', () => {
  const blocks = doc('index.html').querySelectorAll('script[type="application/ld+json"]');
  assert.equal(blocks.length, 1);
  const data = JSON.parse(blocks[0].textContent);
  assert.equal(data['@type'], 'WebApplication');
  assert.equal(data.url, BASE);
  assert.equal(data.offers.price, '0');
  for (const k of ['aggregateRating', 'review', 'interactionStatistic']) assert.equal(k in data, false);
});

test('pages load nothing from other websites', () => {
  for (const file of Object.keys(PAGES)) {
    for (const e of doc(file).querySelectorAll('script[src], img[src], link[rel=stylesheet], link[rel=icon]')) assert.doesNotMatch(e.getAttribute('src') || e.getAttribute('href'), /^(https?:)?\/\//, file);
  }
  for (const file of ['site/theme.css', 'site/site.css', 'site/editor.css', 'docs/docs.css']) assert.doesNotMatch(read(file), /@import|url\(/, file);
});

async function visit(file, { dark = false, saved } = {}) {
  const dom = new JSDOM(read(file).replace(/<script(?![^>]*ld\+json)[^>]*src=[^>]*><\/script>/g, ''), { url: 'http://localhost/', runScripts: 'outside-only' });
  const w = dom.window;
  const device = { matches: dark, listeners: [], addEventListener(_, f) { this.listeners.push(f); } };
  w.matchMedia = () => device;
  if (saved) w.localStorage.setItem('tapquote-scheme', saved);
  w.eval(read('site/theme.js'));
  if (w.document.readyState === 'loading') await new Promise((done) => { w.document.addEventListener('DOMContentLoaded', done); });
  return { w, device, button: w.document.querySelector('.switch'), scheme: () => w.document.documentElement.dataset.scheme, kept: () => w.localStorage.getItem('tapquote-scheme') };
}

test('light and dark: every page follows the device, and the switch changes and keeps the choice', async () => {
  for (const file of Object.keys(PAGES)) {
    const v = await visit(file);
    assert.equal(v.button.hidden, false, file);
    assert.deepEqual([v.scheme(), v.kept(), v.button.getAttribute('aria-label')], [undefined, null, 'Switch to dark colours']);
    v.button.click();
    assert.deepEqual([v.scheme(), v.kept(), v.button.getAttribute('aria-label')], ['dark', 'dark', 'Switch to light colours']);
    v.button.click();
    assert.deepEqual([v.scheme(), v.kept()], [undefined, null], 'back to following the device, with nothing kept');
  }
  const night = await visit('index.html', { dark: true });
  assert.equal(night.button.textContent, 'Light');
  night.button.click();
  assert.equal(night.scheme(), 'light');
  assert.equal((await visit('index.html', { saved: 'dark' })).scheme(), 'dark');
  assert.equal((await visit('index.html', { saved: 'purple' })).scheme(), undefined);
  const later = await visit('index.html');
  later.device.matches = true;
  later.device.listeners.forEach((f) => f());
  assert.equal(later.button.textContent, 'Light', 'the device changed while the page was open');
});

// ---- Contrast ----
const rgb = (hex) => (hex.length === 4 ? [...hex.slice(1)].map((c) => c + c) : hex.slice(1).match(/../g)).map((c) => parseInt(c, 16) / 255);
const light = (hex) => { const [r, g, b] = rgb(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function looks(text) {
  const pairs = Object.fromEntries([...text.matchAll(/(--[\w-]+):light-dark\((#\w+),(#\w+)\)/g)].map((m) => [m[1], [m[2], m[3]]]));
  const fixed = Object.fromEntries([...text.matchAll(/(--[\w-]+):(#\w+)/g)].map((m) => [m[1], m[2]]));
  return [0, 1].map((i) => (name) => (name[0] === '#' ? name : pairs[name]?.[i] || fixed[name]));
}

test('text is easy to read in light and in dark', () => {
  const need = (look, where) => (front, back, least) => assert.ok(contrast(look(front), look(back)) >= least, `${where}: ${front} on ${back} is ${contrast(look(front), look(back)).toFixed(2)}`);
  looks(read('site/theme.css')).forEach((look, i) => {
    const check = need(look, ['site light', 'site dark'][i]);
    for (const back of ['--counter', '--panel', '--key']) { for (const text of ['--ink', '--mute', '--link', '--bad']) check(text, back, 4.5); check('--edge', back, 3); }
    check('--paper-ink', '--paper', 4.5); check('--paper-mute', '--paper', 4.5); check('--tab-ink', '--tab', 4.5); check('#ffffff', '--c', 4.5); check('#3a2c00', '--warn', 4.5);
  });
  looks(css).forEach((look, i) => {
    const check = need(look, ['form light', 'form dark'][i]);
    for (const back of ['--panel', '--key']) { for (const text of ['--ink', '--mute', '--bad']) check(text, back, 4.5); check('--edge', back, 3); }
    for (const text of ['#1b211f', '#4d5550', '#a3211a']) check(text, '--paper', 4.5);
    for (const text of ['#f4f2e8', '#c3cac4', '#ffb9b0']) check(text, '--body', 4.5);
    for (const lamp of ['#ffb938', '#4fdc8c']) check(lamp, '--body', 3);
  });
});

test('the form stays light unless the page asks for dark, and its look does not depend on new browsers', () => {
  assert.match(css, /color-scheme:light;color-scheme:var\(--tapquote-scheme,light\)/);
  const plain = css.slice(0, css.indexOf('@supports'));
  for (const name of ['--panel', '--key', '--ink', '--paper', '--body']) assert.match(plain, new RegExp(`${name}:#`), name);
});
