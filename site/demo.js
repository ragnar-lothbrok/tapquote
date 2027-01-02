// Only the names below can be opened, never an address from the link.
const names = ['cake', 'hamper', 'painting', 'event', 'website'];
const asked = new URLSearchParams(location.search).get('t');
const name = names.includes(asked) ? asked : names[0];
document.getElementById('edit').href = `editor.html?t=${name}`;
fetch(`templates/${name}.json`).then((r) => r.json()).then((cfg) => {
  document.title = `${cfg.title.en}, tapquote sample`;
  TapQuote.mount(document.getElementById('shop'), cfg);
}).catch(() => { document.getElementById('shop').textContent = 'The sample could not be loaded. Check your connection and reload the page.'; });
