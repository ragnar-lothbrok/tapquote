import { mount } from './widget.js';
import { validate, SAMPLE_NUMBER } from './validate.js';
import { price, defaults } from './price.js';
import { languages } from './words.js';

export { mount, validate, price, defaults, languages, SAMPLE_NUMBER };
export const version = '0.3.0';

// Used as a script tag, the form appears where the tag is. The config comes from:
//   <script src="tapquote.min.js" data-config="my-shop.json"></script>   a file
//   <script src="tapquote.min.js">{ "tapquote": 1, ... }</script>        or the tag itself
// Add data-target="#place" to show the form somewhere else on the page.
function auto(script) {
  if (!script.src) return; // pasted into a page: call TapQuote.mount() yourself
  const url = script.getAttribute('data-config');
  const inline = script.textContent.trim();
  if (!url && !inline) return;
  const spot = document.createElement('div');
  const put = () => {
    const sel = script.getAttribute('data-target');
    const target = sel && document.querySelector(sel);
    if (target) target.append(spot);
    else if (script.parentNode && script.parentNode !== document.head) script.after(spot);
    else document.body.append(spot);
  };
  const start = async () => {
    put();
    const options = { language: script.getAttribute('data-language') || undefined };
    try {
      let text = inline;
      if (url) {
        const r = await fetch(url);
        if (!r.ok) throw new Error(`Could not load ${url} (${r.status}).`);
        text = await r.text();
      }
      let cfg;
      try { cfg = JSON.parse(text); } catch (e) { throw new Error(`The config is not valid JSON. ${e.message}`); }
      mount(spot, cfg, options);
    } catch (e) {
      console.error('tapquote:', e.message);
      mount(spot, null, { quiet: true }).showError(e.message);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}

if (typeof document !== 'undefined' && document.currentScript) auto(document.currentScript);
