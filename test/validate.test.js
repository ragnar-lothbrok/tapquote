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
