// Builds the summary and the WhatsApp link.
import { cleanPhone } from './validate.js';
import { cleanText } from './price.js';
import { pair } from './words.js';

// WhatsApp does not publish a length limit for wa.me links. Very long links can fail
// in some browsers and apps, so the link is kept to this many characters once encoded.
// Hindi takes about nine characters per letter once encoded, so it gets there sooner.
export const MAX_LINK = 4000;

const cut = (t, max) => { const a = Array.from(t); return a.length > max ? `${a.slice(0, max - 1).join('')}…` : t; };
// Shop names and labels go inside *bold*, so take out characters that would end it early.
const bold = (t) => `*${t.replace(/[*\n]/g, ' ').trim()}*`;

function build(cfg, result, s, level) {
  const oneLine = (t) => cleanText(t).replace(/\s*\n\s*/g, ' / ');
  const out = [s.t('greeting', { shop: oneLine(s.say(cfg.shop.name)) }), bold(oneLine(s.say(cfg.title))), ''];
  const answers = result.fields.filter((x) => x.value.answered).map((x) => {
    let a = oneLine(s.answer(x));
    // Quotes make it clear which words the customer typed.
    if (x.field.type === 'text') a = `“${level >= 2 ? cut(a, 80) : a}”`;
    return `- ${pair(oneLine(s.say(x.field.label)), a)}`;
  });
  const tail = result.code && result.code.state === 'used' ? [`- ${pair(s.t('code'), result.code.text)}`] : [];
  if (level < 1 && result.lines.length) {
    tail.push('', bold(s.t('messagePrice')));
    for (const l of result.lines) {
      const { label, detail } = s.line(l);
      tail.push(`- ${oneLine(label)}${detail ? ` (${detail})` : ''}: ${s.money(l.amount)}`);
    }
  }
  tail.push('', bold(`${s.totalLabel(result)}: ${s.total(result)}`), s.t('messageConfirm'));
  return { head: out, answers, tail };
}

const join = (p, answers = p.answers) => [...p.head, ...answers, ...p.tail].join('\n');

/** The full summary, for copying and printing. */
export const summary = (cfg, result, s) => join(build(cfg, result, s, 0));

export function whatsappLink(phone, text) {
  return `https://wa.me/${cleanPhone(phone)}?text=${encodeURIComponent(text)}`;
}

/**
 * The WhatsApp link. If the full summary makes it too long, it drops the price
 * lines, then shortens typed text, then drops answers from the end. The total is always kept.
 */
export function message(cfg, result, s, limit = MAX_LINK) {
  const phone = cfg.shop.whatsapp;
  const make = (text, shortened) => ({ text, shortened, url: whatsappLink(phone, text) });
  for (const level of [0, 1, 2]) {
    const m = make(join(build(cfg, result, s, level)), level > 0);
    if (m.url.length <= limit) return m;
  }
  const p = build(cfg, result, s, 2);
  const short = p.answers.map((a) => cut(a, 120));
  for (let keep = short.length; keep >= 0; keep--) {
    const gone = short.length - keep;
    const list = short.slice(0, keep);
    if (gone) list.push(s.t('messageMore', { n: s.num(gone) }));
    const m = make(join(p, list), true);
    if (m.url.length <= limit || keep === 0) return m;
  }
}
