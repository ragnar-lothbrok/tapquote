import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { validate } from '../src/validate.js';
import { price, defaults } from '../src/price.js';
import en from '../src/lang/en.js';
import hi from '../src/lang/hi.js';
import { config, opt, choice, qty } from './helpers.js';

const errs = (c) => validate(c).errors;
const expect = (c, path, message) => {
  const found = errs(c).find((e) => e.path === path);
  assert.ok(found, `expected an error at ${path}, got ${JSON.stringify(errs(c))}`);
  assert.match(found.message, message);
};
const one = [choice('a', [opt('x', 1)])];

test('every template is valid and can be priced', () => {
  const files = readdirSync('templates').filter((f) => f.endsWith('.json'));
  assert.equal(files.length, 5);
  for (const f of files) {
    const c = JSON.parse(readFileSync(`templates/${f}`, 'utf8'));
    const { errors, warnings } = validate(c);
    assert.deepEqual(errors, [], f);
    assert.deepEqual(warnings.map((w) => w.path), ['shop.whatsapp'], f);
    price(c, defaults(c));
  }
});

test('things that are not a config', () => {
  for (const bad of [null, undefined, 'text', 5, [], true]) assert.match(errs(bad)[0].message, /JSON object/);
  expect({}, 'tapquote', /format version/);
  expect({}, 'fields', /at least one question/);
});

test('spelling mistakes get a suggestion', () => {
  expect(config(one, { discount: [] }), 'discount', /Did you mean "discounts"/);
  expect(config([{ ...one[0], type: 'choise' }]), 'fields[0].type', /Did you mean "choice"/);
  expect(config([choice('a', [{ id: 'x', label: 'x', prise: 5 }])]), 'fields[0].options[0].prise', /Did you mean "price"/);
});

test('amounts', () => {
  expect(config([choice('a', [opt('x', '100')])]), 'fields[0].options[0].price', /without quotes/);
  expect(config([choice('a', [opt('x', -1)])]), 'fields[0].options[0].price', /0 or more/);
  expect(config([choice('a', [opt('x', 1.234)])]), 'fields[0].options[0].price', /2 decimal places/);
  expect(config(one, { currency: 'JPY', minimumCharge: 1.5 }), 'minimumCharge', /0 decimal places/);
  expect(config(one, { currency: 'rupees' }), 'currency', /three letter/);
  expect(config([qty('n', { price: 1e-9 })]), 'fields[0].price', /decimal places/);
});

test('WhatsApp number', () => {
  const shop = (whatsapp) => config(one, { shop: { name: 'S', whatsapp } });
  assert.deepEqual(errs(shop('+91 00000-00000')), []);
  expect(shop('00000'), 'shop.whatsapp', /country code/);
  expect(shop('91000000000x'), 'shop.whatsapp', /country code/);
  expect(shop(undefined), 'shop.whatsapp', /country code/);
  assert.match(validate(shop('9000000000')).warnings[0].message, /91 in front/);
});

test('ids must be simple and different', () => {
  expect(config([one[0], one[0]]), 'fields[1].id', /used twice/);
  expect(config([choice('a', [opt('x'), opt('x')])]), 'fields[0].options[1].id', /used twice/);
  for (const id of ['', '1a', 'a b', '__proto__', '<b>']) expect(config([choice(id, [opt('x')])]), 'fields[0].id', /short id/);
});

test('references must exist and conditions must look backwards', () => {
  expect(config([choice('a', [opt('x', { perUnit: 5, of: 'zzz' })])]), 'fields[0].options[0].price.of', /no question/);
  expect(config([choice('a', [opt('x', { perUnit: 5 })])]), 'fields[0].options[0].price.of', /Say which/);
  expect(config([choice('a', [opt('x', { perUnit: 5, of: 'b' })]), choice('b', [opt('y')])]), 'fields[0].options[0].price.of', /does not give a number/);
  expect(config([choice('a', [opt('x')], { showIf: { field: 'b', is: 'y' } }), choice('b', [opt('y')])]), 'fields[0].showIf.field', /comes later/);
  expect(config([choice('a', [opt('x')], { showIf: { field: 'a', is: 'x' } })]), 'fields[0].showIf.field', /comes later/);
  expect(config([one[0], choice('b', [opt('y')], { showIf: { field: 'a', is: 'q' } })]), 'fields[1].showIf.is', /no option/);
  expect(config([one[0], choice('b', [opt('y')], { showIf: { field: 'a' } })]), 'fields[1].showIf', /what to check/);
  expect(config([one[0], choice('b', [opt('y')], { showIf: { field: 'a', atLeast: 2 } })]), 'fields[1].showIf.atLeast', /needs a question with a number/);
});

test('tiers and multipliers', () => {
  const t = (p) => config([qty('n', { price: p })]);
  expect(t({ tiers: [] }), 'fields[0].price.tiers', /at least one/);
  expect(t({ tiers: [{ upTo: 5, rate: 1 }] }), 'fields[0].price.tiers[0].upTo', /last tier/);
  expect(t({ tiers: [{ rate: 1 }, { rate: 2 }] }), 'fields[0].price.tiers[0].upTo', /except the last/);
  expect(t({ tiers: [{ upTo: 9, rate: 1 }, { upTo: 9, rate: 1 }, { rate: 2 }] }), 'fields[0].price.tiers[1].upTo', /small to large/);
  expect(t({ perUnit: 1, multiply: 2 }), 'fields[0].price', /exactly one/);
  expect(t({ multiply: 0 }), 'fields[0].price.multiply', /more than 0/);
  expect(config([qty('n', { min: 0, price: { multiply: 'answer' } })]), 'fields[0].price.multiply', /1 or more/);
  expect(config([choice('a', [opt('x', { multiply: 2 })], { extra: true })]), 'fields[0].options[0].price', /cannot multiply/);
  expect(config([choice('s', [opt('x', 1)], { extra: true }), choice('a', [opt('x', { multiply: 2, on: ['s'] })])]), 'fields[1].options[0].price.on', /is an extra/);
});

test('limits that could never be met', () => {
  expect(config([{ id: 'b', type: 'box', label: 'b', min: 9, max: 3, items: [opt('x', 1)] }]), 'fields[0].min', /larger than/);
  expect(config([{ id: 'b', type: 'box', label: 'b', min: 9, items: [opt('x', 1, { max: 2 })] }]), 'fields[0].min', /only 2/);
  expect(config([{ id: 'm', type: 'multi', label: 'm', min: 2, options: [opt('x', 1)] }]), 'fields[0].min', /only 1/);
  expect(config([qty('n', { max: 20 })], { discounts: [{ percent: 5, when: { field: 'n', atLeast: 25 } }] }), 'discounts[0].when.atLeast', /nobody could reach/);
  expect(config([qty('n', { max: 20, default: 30 })]), 'fields[0].default', /outside/);
});

test('discounts, estimate, theme and words', () => {
  expect(config(one, { discounts: [{ percent: 5, amount: 5 }] }), 'discounts[0]', /not both/);
  expect(config(one, { discounts: [{ percent: 101 }] }), 'discounts[0].percent', /100 or less/);
  expect(config(one, { discountMode: 'max' }), 'discountMode', /"best" or "all"/);
  expect(config(one, { estimate: 'yes' }), 'estimate', /true, false/);
  expect(config(one, { theme: { color: 'red;}' } }), 'theme.color', /#0b6e4f/);
  expect(config(one, { strings: { en: { send: 5 } } }), 'strings.en.send', /some text/);
  expect(config(one, { title: '' }), 'title', /some text/);
});

test('odd shapes never crash the checker', () => {
  const junk = [null, 5, 'x', [], {}, [null], [[]], { a: null }, true];
  const base = JSON.parse(readFileSync('templates/painting.json', 'utf8'));
  const visit = (o, f) => { for (const k of Object.keys(o)) { f(o, k); if (o[k] && typeof o[k] === 'object') visit(o[k], f); } };
  let tried = 0;
  visit(base, (o, k) => {
    const keep = o[k];
    for (const j of junk) { o[k] = j; assert.doesNotThrow(() => validate(base), `${k} = ${JSON.stringify(j)}`); tried++; }
    o[k] = keep;
  });
  assert.ok(tried > 500);
  assert.deepEqual(errs(base), []);
});

test('Hindi has every phrase, with the same placeholders', () => {
  const holes = (t) => (t.match(/\{\w+\}/g) || []).sort();
  assert.deepEqual(Object.keys(hi).sort(), Object.keys(en).sort());
  for (const k of Object.keys(en)) assert.deepEqual(holes(hi[k]), holes(en[k]), k);
});

test('date settings', () => {
  const d = (more) => config([{ id: 'd', type: 'date', label: 'd', ...more }]);
  assert.deepEqual(errs(d({ minDays: 0, maxDays: 1, closedDays: ['sat', 'sun'], closedDates: ['2028-02-29'] })), []);
  expect(d({ minDays: 1.5 }), 'fields[0].minDays', /whole number/);
  expect(d({ minDays: -1 }), 'fields[0].minDays', /0 or more/);
  expect(d({ minDays: 400 }), 'fields[0].minDays', /365 or less/);
  expect(d({ maxDays: 0 }), 'fields[0].maxDays', /1 or more/);
  expect(d({ minDays: 10, maxDays: 5 }), 'fields[0].minDays', /no date could be picked/);
  expect(d({ closedDays: ['sunday'] }), 'fields[0].closedDays', /sun, mon, tue/);
  expect(d({ closedDays: 'sun' }), 'fields[0].closedDays', /list of days/);
  expect(d({ closedDays: ['sun', 'sun'] }), 'fields[0].closedDays', /each day once/);
  expect(d({ closedDays: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] }), 'fields[0].closedDays', /at least one day open/);
  expect(d({ closedDates: ['26-01-2027'] }), 'fields[0].closedDates[0]', /year-month-day/);
  expect(d({ closedDates: ['2027-02-30'] }), 'fields[0].closedDates[0]', /year-month-day/);
  expect(d({ closedDates: '2027-01-26' }), 'fields[0].closedDates', /list of up to 366/);
  expect(d({ minDay: 2 }), 'fields[0].minDay', /Did you mean "minDays"/);
  expect(config([qty('n', { minDays: 2 })]), 'fields[0].minDays', /not a setting here/);
});

test('pictures: only a file on the same site or a small embedded picture', () => {
  const pic = (image, type = 'choice') => config([type === 'box' ? { id: 'b', type, label: 'b', items: [opt('x', 1, { image })] } : choice('a', [opt('x', 1, { image })])]);
  const png = 'data:image/png;base64,iVBORw0KGgo=';
  for (const ok of ['images/cake.jpg', '/img/cake-1.webp', '../photos/a_b.png', 'cake.jpg?v=2', png, png.replace('png', 'jpeg'), png.replace('png', 'webp')]) {
    assert.deepEqual(errs(pic(ok)), [], ok);
    assert.deepEqual(errs(pic(ok, 'box')), [], ok);
  }
  const path = 'fields[0].options[0].image';
  for (const other of ['https://other.example/a.jpg', 'http://other.example/a.jpg', '//other.example/a.jpg', '\\\\server\\a.jpg', 'javascript:alert(1)', 'JAVASCRIPT:alert(1)', 'blob:x', 'file:///a.jpg', 'ftp://x/a.jpg']) {
    expect(pic(other), path, /other websites are not allowed/);
  }
  for (const odd of ['my cake.jpg', 'a"onerror="x', "a'b.jpg", 'a<b>.jpg', 'a\\b.jpg', 'a\nb.jpg', 'x'.repeat(301)]) expect(pic(odd), path, /simple file address/);
  for (const bad of ['data:image/svg+xml;base64,PHN2Zz4=', 'data:text/html;base64,PGI+', 'data:image/png,abc', 'data:image/png;base64,<script>', 'DATA:image/png;base64,AAAA']) expect(pic(bad), path, /not in a form that can be used/);
  expect(pic(`data:image/jpeg;base64,${'A'.repeat(200000)}`), path, /too large/);
  expect(pic(5), path, /as text/);
  expect(pic(''), path, /as text/);
  expect(pic('https://other.example/a.jpg', 'box'), 'fields[0].items[0].image', /other websites/);
});

test('pictures: a form cannot carry too many', () => {
  const big = `data:image/jpeg;base64,${'A'.repeat(190000)}`;
  const many = (n) => config([choice('a', Array.from({ length: n }, (_, i) => opt(`o${i}`, 1, { image: big })))]);
  assert.deepEqual(errs(many(13)), []);
  expect(many(14), 'fields', /too large together/);
});

test('a question itself cannot have a picture', () => {
  expect(config([choice('a', [opt('x', 1)], { image: 'a.jpg' })]), 'fields[0].image', /not a setting here/);
});

test('sold out, codes, kept answers and the time zone are checked', () => {
  const sold = (more, f = {}) => config([choice('a', [opt('x', 1, { soldOut: true }), opt('y', 2, more)], f)]);
  assert.deepEqual(errs(sold()), []);
  expect(sold({ soldOut: 'yes' }), 'fields[0].options[1].soldOut', /true or false/);
  expect(sold({}, { default: 'x' }), 'fields[0].default', /sold out/);
  expect(sold({ soldOut: true }, { required: true }), 'fields[0].options', /Everything here is sold out/);
  assert.deepEqual(errs(sold({ soldOut: true })), [], 'fine when the question can be skipped');
  expect(config([{ id: 'm', type: 'multi', label: 'm', min: 2, options: [opt('p', 1), opt('q', 1, { soldOut: true })] }]), 'fields[0].min', /only 1/);
  const code = (...codes) => config(one, { discounts: codes.map((c) => ({ percent: 5, code: c })) });
  assert.deepEqual(errs(code('DIWALI10', 'new-year')), []);
  for (const bad of ['', 'ab', 'has/slash', 'x'.repeat(21), 12345, null]) expect(code(bad), 'discounts[0].code', /3 to 20/);
  expect(code('SAVE5', 'save5'), 'discounts[1].code', /used twice/);
  expect(config(one, { remember: 'yes' }), 'remember', /true or false/);
  const zone = (timeZone) => config(one, { shop: { name: 'S', whatsapp: '910000000000', timeZone } });
  assert.deepEqual(errs(zone('Asia/Kolkata')), []);
  for (const bad of ['India', '', 5, null, 'Asia/Nowhere', '+05:30']) expect(zone(bad), 'shop.timeZone', /Asia\/Kolkata/);
});
