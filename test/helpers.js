import assert from 'node:assert/strict';
import { validate } from '../src/validate.js';
import { price } from '../src/price.js';

/** A small valid config. Pass fields and any other settings to change. */
export const config = (fields, more = {}) => ({
  tapquote: 1, title: 'Test form', shop: { name: 'Test Shop', whatsapp: '910000000000' }, currency: 'INR', fields, ...more,
});
export const opt = (id, p, more = {}) => ({ id, label: id, ...(p === undefined ? {} : { price: p }), ...more });
export const choice = (id, options, more = {}) => ({ id, type: 'choice', label: id, options, ...more });
export const qty = (id, more = {}) => ({ id, type: 'quantity', label: id, ...more });

/** Prices a config after checking that it is valid. Amounts are in paise. */
export function run(cfg, answers = {}) {
  const { errors } = validate(cfg);
  assert.deepEqual(errors, [], 'the test config should be valid');
  const r = price(cfg, answers);
  const sum = r.lines.reduce((s, l) => s + l.amount, 0);
  assert.equal(sum, r.total, 'the breakdown must add up to the total');
  return r;
}
export const total = (cfg, answers) => run(cfg, answers).total;
