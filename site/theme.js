// Light or dark. Follows the device until the visitor presses the switch.
// The choice is kept in this browser only, and only when it differs from the device.
(() => {
  const KEY = 'tapquote-scheme';
  const root = document.documentElement;
  const device = window.matchMedia('(prefers-color-scheme: dark)');
  const system = () => (device.matches ? 'dark' : 'light');
  const now = () => root.dataset.scheme || system();
  try { const saved = localStorage.getItem(KEY); if (saved === 'light' || saved === 'dark') root.dataset.scheme = saved; } catch { /* storage is blocked: follow the device */ }
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.querySelector('.switch');
    const name = () => { b.textContent = now() === 'dark' ? 'Light' : 'Dark'; b.setAttribute('aria-label', `Switch to ${b.textContent.toLowerCase()} colours`); };
    b.addEventListener('click', () => {
      const next = now() === 'dark' ? 'light' : 'dark';
      if (next === system()) delete root.dataset.scheme; else root.dataset.scheme = next;
      try { if (next === system()) localStorage.removeItem(KEY); else localStorage.setItem(KEY, next); } catch { /* it still works until the page is closed */ }
      name();
    });
    device.addEventListener('change', name);
    name();
    b.hidden = false;
  });
})();
