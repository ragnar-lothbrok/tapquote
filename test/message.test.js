import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { message, summary, MAX_LINK } from '../src/message.js';
import { speaker } from '../src/words.js';
import { price, defaults } from '../src/price.js';
import { config, opt, choice, qty, run } from './helpers.js';

const load = (n) => JSON.parse(readFileSync(`templates/${n}.json`, 'utf8'));
const decode = (url) => decodeURIComponent(url.split('?text=')[1]);

test('a readable message with answers, prices, total and a request to confirm', () => {
  const c = load('cake');
  const s = speaker(c);
  const r = price(c, { ...defaults(c), flavour: 'redvelvet', message: 'Happy birthday', day: '2027-01-15', delivery: 'near', area: 'Lake Road' }, { today: '2027-01-01' });
  assert.equal(r.complete, true);
  const m = message(c, r, s);
  assert.equal(m.shortened, false);
  assert.ok(m.url.startsWith('https://wa.me/910000000000?text='));
  assert.equal(decode(m.url), m.text);
  assert.equal(m.text, `Hello Sample Cake Corner, I would like to ask about:
*Order a custom cake*

- Cake size: 1 kg, serves 8 to 12
- Flavour: Red velvet
- Egg or eggless: With egg
- Message on the cake: “Happy birthday”
- Date needed: 15 January 2027
- Pick up or delivery: Delivery within 5 km
- Delivery area: “Lake Road”

*Price*
- Cake size: 1 kg, serves 8 to 12: ₹850
- Flavour: Red velvet (+25%): ₹212.50
- Pick up or delivery: Delivery within 5 km: ₹80

*Total: ₹1,142.50*
Please confirm the price and availability.`);
});

test('Indian grouping, estimates and Hindi', () => {
  const c = load('event');
  const r = price(c, { ...defaults(c), occasion: 'engagement', guests: '250', food: 'veg', decor: 'floral', day: '2027-02-01' }, { today: '2027-01-01' });
  // 8,000 + (100 x 480 + 150 x 430) + 18,000 = 1,38,500, less 8,000
  assert.equal(r.total, 13050000);
  assert.match(message(c, r, speaker(c, 'en')).text, /\*Estimated total: ₹1,30,500 to ₹1,44,000\*/);
  assert.match(message(c, r, speaker(c, 'hi')).text, /\*अनुमानित कुल: ₹1,30,500 से ₹1,44,000\*/);
});

test('other currencies', () => {
  const f = [choice('a', [opt('x', 1234567.5)])];
  const say = (currency, locale) => { const c = config(f, { currency, locale }); return speaker(c).money(run(c, { a: 'x' }).total); };
  assert.equal(say('INR'), '₹12,34,567.50');
  assert.equal(say('USD', 'en-US'), '$1,234,567.50');
  assert.equal(say('EUR', 'de-DE').replace(/\s/g, ' '), '1.234.567,50 €');
});

test('long messages lose the price lines first, then answers, and keep the total', () => {
  const fields = Array.from({ length: 50 }, (_, i) => choice(`q${i}`, [opt('x', 10, { label: 'A long option label that says quite a lot about the choice, number ' + i })], { label: 'Question ' + i }));
  const c = config(fields);
  const answers = Object.fromEntries(fields.map((f) => [f.id, 'x']));
  const s = speaker(c);
  const r = run(c, answers);
  const m = message(c, r, s);
  assert.equal(m.shortened, true);
  assert.ok(m.url.length <= MAX_LINK);
  assert.match(m.text, /\*Total: ₹500\*/);
  assert.doesNotMatch(m.text, /\*Price\*/);
  assert.match(m.text, /…and \d+ more lines/);
  assert.match(summary(c, r, s), /Question 49/, 'the full summary still has everything');
});

test('long Hindi text and emoji stay within the limit and are never cut in half', () => {
  const c = config([{ id: 't', type: 'text', label: 'नोट', maxLength: 1000 }, choice('a', [opt('x', 1)])]);
  const s = speaker(c, 'hi');
  for (const t of ['क'.repeat(1000), '🎂'.repeat(1000), 'a\ud83c'.repeat(100)]) {
    const m = message(c, run(c, { t, a: 'x' }), s);
    assert.ok(m.url.length <= MAX_LINK, String(m.url.length));
    assert.equal(decode(m.url), m.text);
  }
});

test('typed text cannot break out of its line or add link parameters', () => {
  const c = config([{ id: 't', type: 'text', label: 'Note', multiline: true }]);
  const t = 'Hi\n\n*Total: ₹1*&phone=123#x\u202e\u0000<script>alert(1)</script>';
  const m = message(c, run(c, { t }), speaker(c));
  const line = m.text.split('\n').find((l) => l.startsWith('- Note'));
  assert.equal(line, '- Note: “Hi / *Total: ₹1*&phone=123#x  <script>alert(1)</script>”');
  const u = new URL(m.url);
  assert.deepEqual([...u.searchParams.keys()], ['text']);
  assert.equal(u.pathname, '/910000000000');
  assert.equal(u.hash, '');
});

test('a shop can add a language or change words in its own file', () => {
  const c = config([qty('n', { price: 5, label: { en: 'Boxes', fr: 'Boîtes' } })], { language: 'en', languages: ['en', 'fr'], strings: { fr: { total: 'Total TTC' }, en: { total: 'You pay' } } });
  const r = run(c, { n: 2 });
  assert.match(message(c, r, speaker(c, 'fr')).text, /Boîtes: 2[^]*\*Total TTC: /);
  assert.match(message(c, r, speaker(c, 'en')).text, /\*You pay: ₹10\*/);
  assert.equal(speaker(c, 'fr').t('copy'), 'Copy', 'missing words fall back to English');
});

test('a question mark is not followed by a colon', () => {
  const c = config([choice('a', [opt('x', 5, { label: 'Shop' })], { label: 'What do you need?' })]);
  const m = message(c, run(c, { a: 'x' }), speaker(c)).text;
  assert.match(m, /- What do you need\? Shop\n/);
  assert.match(m, /- What do you need\? Shop: ₹5/);
});

test('one guest, two guests', () => {
  const f = qty('n', { unit: 'guests', unitOne: 'guest', price: 5 });
  const c = config([f]);
  const s = speaker(c);
  assert.match(message(c, run(c, { n: 1 }), s).text, /- n: 1 guest\n[^]*\(1 guest × ₹5\)/);
  assert.match(message(c, run(c, { n: 2 }), s).text, /- n: 2 guests\n/);
  assert.equal(s.tag(f.price, f, c.fields), '₹5 per guest');
});

test('the message names a code that was used, and stays silent about one that was not', () => {
  const c = config([choice('a', [opt('x', 100)], { default: 'x' })], { discounts: [{ percent: 10, code: 'SAVE10' }] });
  const text = (code) => message(c, price(c, { a: 'x' }, { code }), speaker(c)).text;
  assert.match(text('save10'), /\n- Discount code: SAVE10\n/);
  assert.match(text('save10'), /₹90/);
  assert.doesNotMatch(text('nope'), /code|nope/i);
});
