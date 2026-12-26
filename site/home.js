const names = ['cake', 'hamper', 'painting', 'event', 'website'];
const box = document.getElementById('demo');
const buttons = [...document.querySelectorAll('#pick button')];
let form;
async function show(name) {
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.t === name));
  document.getElementById('alone').href = `demo.html?t=${name}`;
  document.getElementById('edit').href = `editor.html?t=${name}`;
  const cfg = await (await fetch(`templates/${name}.json`)).json();
  if (form) form.update(cfg, { reset: true });
  else form = TapQuote.mount(box, cfg);
}
for (const b of buttons) b.addEventListener('click', () => show(b.dataset.t));
show(names[0]);
