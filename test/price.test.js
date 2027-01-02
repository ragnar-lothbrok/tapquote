import { test } from 'node:test';
import assert from 'node:assert/strict';
import { config, opt, choice, qty, run, total } from './helpers.js';
import { price } from '../src/price.js';
import { validate } from '../src/validate.js';

const size = (id, more = {}) => ({ id, type: 'size', label: id, ...more });

test('fixed amounts and the base are added', () => {
  const c = config([choice('a', [opt('x', 100), opt('y', 250.5)]), { id: 'm', type: 'multi', label: 'm', options: [opt('p', 10), opt('q', 20), opt('r', 40)] }], { base: { label: 'Base', amount: 500 } });
  assert.equal(total(c, {}), 50000);
  assert.equal(total(c, { a: 'y', m: ['p', 'r'] }), 50000 + 25050 + 5000);
});

test('text with a price is charged only when filled in', () => {
  const c = config([{ id: 't', type: 'text', label: 't', price: 20 }]);
  assert.equal(total(c, { t: '   ' }), 0);
  assert.equal(total(c, { t: 'Hi' }), 2000);
});

test('per unit prices work on the question itself and on another question', () => {
  const c = config([size('area'), choice('paint', [opt('basic', { perUnit: 12.5, of: 'area' })]), qty('doors', { price: 650 })]);
  assert.equal(total(c, { area: '100.5', paint: 'basic', doors: '2' }), 125625 + 130000);
  assert.equal(total(c, { paint: 'basic' }), 0, 'no area means no charge');
});

test('length and width are multiplied', () => {
  const c = config([size('wall', { dimensions: true, price: 10 })]);
  const r = run(c, { wall: { length: '12.5', width: '10' } });
  assert.equal(r.total, 125000);
  assert.equal(run(c, { wall: { length: '12.5', width: '' } }).problems[0].code, 'number');
});

test('whole tiers price every unit at the tier the total falls in', () => {
  const c = config([qty('n', { price: { tiers: [{ upTo: 10, rate: 50 }, { upTo: 50, rate: 45 }, { rate: 40 }] } })]);
  assert.equal(total(c, { n: 10 }), 10 * 5000);
  assert.equal(total(c, { n: 11 }), 11 * 4500);
  assert.equal(total(c, { n: 50 }), 50 * 4500);
  assert.equal(total(c, { n: 51 }), 51 * 4000);
});

test('slab tiers price each part at its own rate', () => {
  const c = config([qty('n', { price: { mode: 'slab', tiers: [{ upTo: 10, rate: 50 }, { upTo: 50, rate: 45 }, { rate: 40 }] } })]);
  assert.equal(total(c, { n: 10 }), 50000);
  assert.equal(total(c, { n: 11 }), 50000 + 4500);
  assert.equal(total(c, { n: 60 }), 50000 + 40 * 4500 + 10 * 4000);
});

test('box items are charged by count, with a minimum and maximum', () => {
  const c = config([{ id: 'b', type: 'box', label: 'b', min: 3, max: 5, required: true, items: [opt('tea', 120, { max: 2 }), opt('nuts', 99.5)] }]);
  const code = (b) => run(c, { b }).problems.map((p) => [p.code, p.n]);
  assert.equal(total(c, { b: { tea: 2, nuts: 1 } }), 24000 + 9950);
  assert.deepEqual(code({}), [['pickMin', 3]]);
  assert.deepEqual(code({ tea: 1, nuts: 1 }), [['pickMin', 3]]);
  assert.deepEqual(code({ tea: 1, nuts: 2 }), []);
  assert.deepEqual(code({ tea: 1, nuts: 4 }), []);
  assert.deepEqual(code({ tea: 1, nuts: 5 }), [['pickMax', 5]]);
  assert.deepEqual(code({ tea: 3, nuts: 1 }), [['max', 2]]);
  assert.deepEqual(code({ nuts: 'x' }), [['whole', undefined]]);
});

test('an optional box may stay empty but not half full', () => {
  const c = config([{ id: 'b', type: 'box', label: 'b', min: 2, items: [opt('tea', 10)] }]);
  assert.equal(run(c, {}).complete, true);
  assert.equal(run(c, { b: { tea: 1 } }).complete, false);
});

test('a multiplier without "on" covers the whole running subtotal', () => {
  const c = config([choice('a', [opt('x', 100)]), choice('rush', [opt('yes', { multiply: 1.25 })])], { base: { label: 'Base', amount: 100 } });
  assert.equal(total(c, { a: 'x', rush: 'yes' }), 25000);
});

test('a multiplier with "on" covers only those questions', () => {
  const c = config([choice('a', [opt('x', 100)]), choice('b', [opt('y', 100)]), choice('k', [opt('half', { multiply: 0.5, on: ['a'] })])]);
  assert.equal(total(c, { a: 'x', b: 'y', k: 'half' }), 15000);
});

test('multipliers apply in file order, and "on" uses the amounts before any multiplier', () => {
  const fields = [choice('a', [opt('x', 100)]), choice('b', [opt('y', 100)]),
    choice('m1', [opt('on', { multiply: 2 })]), choice('m2', [opt('on', { multiply: 1.5, on: ['a'] })])];
  const all = { a: 'x', b: 'y', m1: 'on', m2: 'on' };
  // 200 x 2 = 400, then half of a's own 100
  assert.equal(total(config(fields), all), 45000);
  // The other way round: 200 + 50 = 250, then x 2
  assert.equal(total(config([fields[0], fields[1], fields[3], fields[2]]), all), 50000);
});

test('a quantity can multiply the whole price', () => {
  const c = config([choice('a', [opt('x', 99.99)]), qty('n', { price: { multiply: 'answer' } })]);
  assert.equal(total(c, { a: 'x', n: 7 }), 69993);
  assert.equal(total(c, { a: 'x' }), 9999, 'unanswered counts as one');
});

test('percentage and fixed discounts, with caps', () => {
  const f = [choice('a', [opt('x', 1000), opt('y', 50)])];
  assert.equal(total(config(f, { discounts: [{ percent: 12.5 }] }), { a: 'x' }), 87500);
  assert.equal(total(config(f, { discounts: [{ percent: 10, maxAmount: 60 }] }), { a: 'x' }), 94000);
  assert.equal(total(config(f, { discounts: [{ amount: 200 }] }), { a: 'x' }), 80000);
  assert.equal(total(config(f, { discounts: [{ amount: 200 }] }), { a: 'y' }), 0, 'never below zero');
});

test('subtotal discount starts exactly at the threshold', () => {
  const c = config([qty('n', { price: 0.01, max: 1000000 })], { discounts: [{ percent: 10, when: { subtotalAtLeast: 500 } }] });
  const below = run(c, { n: 49999 });
  assert.equal(below.total, 49999);
  assert.equal(below.next.amount, 1);
  const at = run(c, { n: 50000 });
  assert.equal(at.total, 45000);
  assert.equal(at.next, null);
  assert.equal(total(c, { n: 50001 }), 45001, '4500.1 paise off rounds to 4500');
});

test('quantity discount starts exactly at the threshold', () => {
  const c = config([qty('n', { price: 10 })], { discounts: [{ percent: 10, when: { field: 'n', atLeast: 25 } }] });
  const below = run(c, { n: 24 });
  assert.equal(below.total, 24000);
  assert.equal(below.next.units, '1');
  assert.equal(total(c, { n: 25 }), 22500);
});

test('best mode uses the most valuable discount, all mode adds them up without compounding', () => {
  const f = [choice('a', [opt('x', 1000)])];
  const discounts = [{ percent: 10 }, { amount: 150 }, { percent: 5 }];
  assert.equal(total(config(f, { discounts }), { a: 'x' }), 85000);
  assert.equal(total(config(f, { discounts, discountMode: 'all' }), { a: 'x' }), 100000 - 10000 - 15000 - 5000);
  assert.equal(total(config(f, { discounts: [{ percent: 80 }, { percent: 80 }], discountMode: 'all' }), { a: 'x' }), 0);
});

test('the next discount is only offered if it beats the current one and can be reached', () => {
  const f = [qty('n', { price: 100, max: 50 })];
  const worse = config(f, { discounts: [{ percent: 20 }, { percent: 10, when: { subtotalAtLeast: 5000 } }] });
  assert.equal(run(worse, { n: 5 }).next, null);
  const two = config(f, { discounts: [{ percent: 5, when: { field: 'n', atLeast: 10 } }, { percent: 9, when: { field: 'n', atLeast: 40 } }] });
  assert.equal(run(two, { n: 5 }).next.units, '5');
  assert.equal(run(two, { n: 10 }).next.units, '30');
  assert.equal(run(two, { n: 40 }).next, null);
  assert.equal(run(two, {}).next, null, 'nothing chosen yet');
});

test('a discount on a hidden question is neither given nor offered', () => {
  const c = config([choice('a', [opt('x', 100), opt('y', 100)]), qty('n', { default: 5, showIf: { field: 'a', is: 'y' } })],
    { discounts: [{ percent: 50, when: { field: 'n', atLeast: 5 } }, { percent: 60, when: { field: 'n', atLeast: 6 } }] });
  const hidden = run(c, { a: 'x', n: 5 });
  assert.equal(hidden.total, 10000);
  assert.equal(hidden.next, null);
  assert.equal(total(c, { a: 'y', n: 5 }), 5000);
});

test('minimum charge comes after discounts, and an empty form stays at zero', () => {
  const c = config([choice('a', [opt('x', 100), opt('y', 1000)])], { minimumCharge: 95, discounts: [{ percent: 10 }] });
  assert.equal(total(c, {}), 0);
  assert.equal(total(c, { a: 'x' }), 9500);
  assert.equal(total(c, { a: 'y' }), 90000);
});

test('extras are added last: not multiplied, discounted or counted towards anything', () => {
  const c = config([choice('ship', [opt('home', 80)], { extra: true }), choice('a', [opt('x', 100)]), choice('rush', [opt('yes', { multiply: 2 })])],
    { minimumCharge: 190, discounts: [{ percent: 10, when: { subtotalAtLeast: 200 } }, { percent: 50, when: { subtotalAtLeast: 201 } }] });
  // 100 x 2 = 200, less 10% = 180, raised to 190, plus 80
  const r = run(c, { ship: 'home', a: 'x', rush: 'yes' });
  assert.equal(r.total, 27000);
  assert.deepEqual(r.lines.map((l) => l.kind), ['item', 'multiplier', 'discount', 'minimum', 'extra']);
});

test('the full order of application', () => {
  const c = config([
    choice('a', [opt('x', 200)]), qty('n', { price: { tiers: [{ upTo: 5, rate: 10 }, { rate: 8 }] } }),
    choice('k', [opt('big', { multiply: 1.5, on: ['a'] })]), choice('rush', [opt('yes', { multiply: 1.1 })]),
    choice('ship', [opt('home', 40)], { extra: true }),
  ], { base: { label: 'Base', amount: 50 }, discounts: [{ percent: 10, when: { subtotalAtLeast: 400 } }], minimumCharge: 100, estimate: { below: 10, above: 20, roundTo: 10 } });
  const r = run(c, { a: 'x', n: 10, k: 'big', rush: 'yes', ship: 'home' });
  // 50 + 200 + 80 = 330; +100 = 430; x1.1 = 473; -47.30 = 425.70; +40 = 465.70
  assert.equal(r.subtotal, 47300);
  assert.equal(r.total, 46570);
  assert.equal(r.low, 41000);  // 419.13 rounded down to a ten
  assert.equal(r.high, 56000); // 558.84 rounded up to a ten
  assert.equal(r.estimate, true);
});

test('the low end of an estimate stays at or above the minimum charge plus extras', () => {
  const c = config([choice('a', [opt('x', 100)]), choice('ship', [opt('home', 50)], { extra: true })], { minimumCharge: 100, estimate: { below: 30, above: 0 } });
  const r = run(c, { a: 'x', ship: 'home' });
  assert.equal(r.low, 15000);
  assert.equal(r.high, 15000);
});

test('hidden questions and options are not charged, even if they were answered before', () => {
  const c = config([
    choice('kind', [opt('plain'), opt('fancy')]),
    choice('trim', [opt('gold', 500)], { showIf: { field: 'kind', is: 'fancy' }, required: true }),
    { id: 'more', type: 'multi', label: 'more', options: [opt('bow', 10), opt('crown', 90, { showIf: { field: 'kind', is: 'fancy' } })] },
    choice('finish', [opt('matte', { multiply: 3 })], { showIf: { field: 'trim', is: 'gold' } }),
  ]);
  const answers = { trim: 'gold', more: ['bow', 'crown'], finish: 'matte' };
  assert.equal(total(c, { kind: 'fancy', ...answers }), (500 + 100) * 3 * 100);
  const plain = run(c, { kind: 'plain', ...answers });
  assert.equal(plain.total, 1000);
  assert.equal(plain.complete, true, 'a hidden required question does not block');
  assert.deepEqual(plain.fields.map((x) => x.field.id), ['kind', 'more']);
});

test('a rate on a hidden size is not charged', () => {
  const c = config([choice('kind', [opt('a'), opt('b')]), size('area', { showIf: { field: 'kind', is: 'b' } }), choice('paint', [opt('p', { perUnit: 10, of: 'area' })])]);
  assert.equal(total(c, { kind: 'a', area: 5, paint: 'p' }), 0);
  assert.equal(total(c, { kind: 'b', area: 5, paint: 'p' }), 5000);
});

test('every kind of condition', () => {
  const when = (showIf) => config([choice('c', [opt('x'), opt('y'), opt('z')]), qty('n', { min: 0 }), { id: 't', type: 'text', label: 't' }, choice('last', [opt('on', 1)], { showIf })]);
  const shown = (showIf, answers) => total(when(showIf), { ...answers, last: 'on' }) === 100;
  assert.ok(shown({ field: 'c', is: ['x', 'y'] }, { c: 'y' }));
  assert.ok(!shown({ field: 'c', is: ['x', 'y'] }, { c: 'z' }));
  assert.ok(shown({ field: 'c', not: 'x' }, {}));
  assert.ok(!shown({ field: 'c', not: 'x' }, { c: 'x' }));
  assert.ok(shown({ field: 'n', atLeast: 5 }, { n: 5 }));
  assert.ok(!shown({ field: 'n', atLeast: 5 }, { n: 4 }));
  assert.ok(shown({ field: 'n', atMost: 5 }, { n: 5 }));
  assert.ok(!shown({ field: 'n', atMost: 5 }, {}), 'unanswered is not "at most"');
  assert.ok(shown({ field: 't', answered: true }, { t: 'hi' }));
  assert.ok(shown({ field: 't', answered: false }, {}));
  assert.ok(shown({ all: [{ field: 'c', is: 'x' }, { any: [{ field: 'n', atLeast: 9 }, { field: 't', answered: true }] }] }, { c: 'x', t: 'a' }));
  assert.ok(!shown({ all: [{ field: 'c', is: 'x' }, { field: 'n', atLeast: 9 }] }, { c: 'x' }));
});

test('rounding: each line once, a half goes up, no floating point drift', () => {
  const rate = (r) => config([qty('n', { price: r })]);
  assert.equal(total(rate(0.005), { n: 1 }), 1);
  assert.equal(total(rate(0.004), { n: 1 }), 0);
  assert.equal(total(rate(1.005), { n: 1 }), 101, 'floating point would give 100');
  assert.equal(total(rate(0.1), { n: 3 }), 30);
  const c = config([choice('a', [opt('x', 0.05)])], { discounts: [{ percent: 50 }] });
  assert.equal(total(c, { a: 'x' }), 2, 'the discount of 2.5 paise rounds to 3');
});

test('currencies with no decimals and with three', () => {
  assert.equal(total(config([qty('n', { price: 0.5 })], { currency: 'JPY' }), { n: 3 }), 2);
  assert.equal(total(config([choice('a', [opt('x', 1.255)])], { currency: 'KWD' }), { a: 'x' }), 1255);
});

test('typed numbers: limits, steps, commas and Hindi digits', () => {
  const c = config([qty('n', { min: 10, max: 2000, step: 5, price: 1 })]);
  const code = (n) => run(c, { n }).problems.map((p) => p.code)[0];
  assert.equal(total(c, { n: '1,500' }), 150000);
  assert.equal(total(c, { n: '१५' }), 1500);
  assert.equal(code('9'), 'min');
  assert.equal(code('2005'), 'max');
  assert.equal(code('12'), 'step');
  for (const bad of ['abc', '-5', '1e3', 'Infinity', '10;alert(1)', '0x10']) assert.equal(code(bad), 'number', bad);
  assert.equal(total(c, { n: '2005' }), 0, 'an invalid number is not priced');
});

test('unknown, inherited and wrongly shaped answers are ignored', () => {
  const c = config([choice('a', [opt('x', 100)]), { id: 'm', type: 'multi', label: 'm', options: [opt('p', 10)] }, { id: 'b', type: 'box', label: 'b', items: [opt('constructor', 5)] }]);
  assert.equal(total(c, { a: 'nope', m: 'p', b: null, other: 1 }), 0);
  assert.equal(total(c, { a: ['x'], m: ['p', 'p'], b: {} }), 1000);
});

test('an absurdly large order is refused, not wrongly priced', () => {
  const c = config([choice('a', [opt('x', 1e9)]), qty('n', { price: { multiply: 'answer' } }), qty('k', { price: { multiply: 'answer' } })]);
  assert.throws(() => run(c, { a: 'x', n: 1000000, k: 1000000 }), /too large/);
});

const day = (more = {}) => config([{ id: 'd', type: 'date', label: 'd', ...more }, choice('a', [opt('x', 100)])]);
const dateCheck = (cfg, d, today = '2027-01-01') => { const r = price(cfg, { d, a: 'x' }, { today }); return r.problems.length ? [r.problems[0].code, r.problems[0].n] : 'ok'; };

test('dates: today is the earliest day unless the shop asks for notice', () => {
  assert.deepEqual(validate(day()).errors, []);
  assert.equal(dateCheck(day(), '2027-01-01'), 'ok');
  assert.deepEqual(dateCheck(day(), '2026-12-31'), ['dateMin', '2027-01-01']);
  assert.deepEqual(dateCheck(day({ minDays: 2 }), '2027-01-02'), ['dateMin', '2027-01-03']);
  assert.equal(dateCheck(day({ minDays: 2 }), '2027-01-03'), 'ok', 'exactly at the limit');
  assert.equal(dateCheck(day({ minDays: 0 }), '2027-01-01'), 'ok');
});

test('dates: the latest day is included', () => {
  const c = day({ minDays: 1, maxDays: 30 });
  assert.equal(dateCheck(c, '2027-01-31'), 'ok');
  assert.deepEqual(dateCheck(c, '2027-02-01'), ['dateMax', '2027-01-31']);
});

test('dates: notice is counted across months, years and leap days', () => {
  assert.deepEqual(dateCheck(day({ minDays: 3 }), '2027-01-01', '2026-12-30'), ['dateMin', '2027-01-02']);
  assert.deepEqual(dateCheck(day({ minDays: 2 }), '2028-02-29', '2028-02-28'), ['dateMin', '2028-03-01']);
  assert.deepEqual(dateCheck(day({ minDays: 2 }), '2027-02-28', '2027-02-27'), ['dateMin', '2027-03-01']);
});

test('dates: closed weekdays and closed dates are refused', () => {
  const c = day({ closedDays: ['sun', 'wed'], closedDates: ['2027-01-26', '2027-03-04'] });
  assert.deepEqual(validate(c).errors, []);
  assert.deepEqual(dateCheck(c, '2027-01-03'), ['dateClosed', undefined], 'a Sunday');
  assert.deepEqual(dateCheck(c, '2027-01-06'), ['dateClosed', undefined], 'a Wednesday');
  assert.equal(dateCheck(c, '2027-01-04'), 'ok', 'a Monday');
  assert.deepEqual(dateCheck(c, '2027-01-26'), ['dateClosed', undefined]);
  assert.equal(dateCheck(c, '2027-01-25'), 'ok');
  assert.deepEqual(dateCheck(c, '2027-01-27'), ['dateClosed', undefined], 'a Wednesday again');
  assert.equal(dateCheck(c, '2027-01-28'), 'ok');
});

test('dates: a refused date is not sent, and dates that do not exist count as empty', () => {
  const c = day({ minDays: 5 });
  const r = price(c, { d: '2027-01-02', a: 'x' }, { today: '2027-01-01' });
  assert.equal(r.fields[0].value.answered, false);
  assert.equal(r.total, 10000, 'the rest is still priced');
  for (const bad of ['2027-02-31', '2027-13-01', '27-01-05', '2027-1-5', 'tomorrow', '', null, 20270105, '2027-01-05T10:00']) {
    assert.equal(dateCheck(c, bad), 'ok', String(bad));
    assert.deepEqual(dateCheck(day({ required: true }), bad), ['required', undefined], String(bad));
  }
});

test('dates: a hidden date question is not checked', () => {
  const c = config([choice('a', [opt('x', 1), opt('y', 1)]), { id: 'd', type: 'date', label: 'd', required: true, minDays: 9, showIf: { field: 'a', is: 'y' } }]);
  assert.equal(price(c, { a: 'x', d: '2027-01-01' }, { today: '2027-01-01' }).complete, true);
  assert.equal(price(c, { a: 'y', d: '2027-01-01' }, { today: '2027-01-01' }).complete, false);
});

test('dates: without "today" the date on this device is used, and a bad "today" is ignored', () => {
  const now = new Date();
  const local = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  for (const options of [undefined, {}, { today: 'soon' }, { today: '2027-02-31' }]) {
    assert.equal(price(day(), { d: local(yesterday) }, options).problems[0].code, 'dateMin');
    assert.equal(price(day(), { d: local(tomorrow) }, options).complete, true);
  }
});

test('a sold-out option cannot be chosen, charged or counted', () => {
  const c = config([choice('a', [opt('x', 100), opt('y', 200, { soldOut: true })], { required: true }),
    { id: 'm', type: 'multi', label: 'm', options: [opt('p', 10), opt('q', 20, { soldOut: true })] },
    { id: 'b', type: 'box', label: 'b', items: [opt('r', 5), opt('s', 7, { soldOut: true })] },
    qty('n', { price: 1, showIf: { field: 'a', is: 'y' } })]);
  const r = run(c, { a: 'y', m: ['p', 'q'], b: { r: '2', s: '3' }, n: '9' });
  assert.equal(r.total, 1000 + 1000);
  assert.deepEqual(r.problems, [{ field: 'a', code: 'required', n: undefined }], 'the customer is asked to choose again');
  assert.equal(r.fields.some((x) => x.field.id === 'n'), false, 'a sold-out choice opens no further question');
  assert.equal(r.fields[0].options.length, 2, 'it is still listed, so the form can show it as sold out');
});

test('a discount code counts only once it is typed, and the result says what became of it', () => {
  const c = config([choice('a', [opt('x', 1000), opt('y', 100)], { default: 'x' })], { discounts: [{ percent: 5 }, { percent: 20, code: 'Diwali10', when: { subtotalAtLeast: 500 } }, { percent: 1, code: 'TINY' }] });
  const at = (a, code) => { const r = price(c, { a }, { code }); return [r.total, r.code && r.code.state]; };
  assert.deepEqual(validate(c).errors, []);
  assert.deepEqual(at('x'), [95000, null]);
  assert.deepEqual(at('x', ' diwali 10 '), [80000, 'used'], 'capitals and spaces do not matter');
  assert.deepEqual(at('x', 'TINY'), [95000, 'beaten']);
  assert.deepEqual(at('x', 'WRONG'), [95000, 'unknown']);
  assert.deepEqual(at('y', 'DIWALI10'), [9500, 'waiting']);
  assert.equal(price(c, { a: 'y' }).next, null, 'the form never hints at a code the customer has not typed');
  assert.equal(price(c, { a: 'y' }, { code: 'DIWALI10' }).next.amount, 40000);
  for (const odd of [null, {}, [], 7, '\u0000', 'x'.repeat(1e5)]) assert.equal(price(c, { a: 'x' }, { code: odd }).total, 95000);
});

test('today can be the date in the shop\'s own time zone', async () => {
  const { todayIn } = await import('../src/dates.js');
  const evening = new Date('2027-01-15T20:00:00Z');
  assert.equal(todayIn('Asia/Kolkata', evening), '2027-01-16');
  assert.equal(todayIn('America/New_York', evening), '2027-01-15');
  assert.equal(todayIn(undefined), (await import('../src/dates.js')).localToday());
});
