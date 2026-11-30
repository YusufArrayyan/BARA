import { api, skeleton, icon, esc } from './ui.js';
import * as pub from './views-public.js';
import * as app from './views-apps.js';

const cache = {};
const ctx = {
  concessions: async () => (cache.c ||= (await api('/api/concessions')).hasil),
  hotspots: async () => (cache.h ||= (await api('/api/hotspots')).hasil),
};

const routes = [
  [/^\/?$/, pub.home, '/'],
  [/^\/peta$/, pub.peta, '/peta'],
  [/^\/rapor\/([\w-]+)$/, pub.rapor, '/peta', ['id']],
  [/^\/sensor$/, pub.sensor, '/sensor'],
  [/^\/metodologi$/, pub.metodologi, '/metodologi'],
  [/^\/data$/, pub.data, '/data'],
  [/^\/relawan$/, app.relawan, '/area'],
  [/^\/koordinator$/, app.koordinator, '/area'],
  [/^\/izin$/, app.izin, '/area'],
];

const main = document.getElementById('main');
let abort = new AbortController();
let token = 0;

async function render() {
  const path = location.hash.replace(/^#/, '') || '/';
  abort.abort(); abort = new AbortController();
  const my = ++token;
  let hit = null;
  for (const [re, fn, nav, names] of routes) {
    const m = path.match(re);
    if (m) { hit = { fn, nav, params: Object.fromEntries((names || []).map((n, i) => [n, m[i + 1]])) }; break; }
  }
  main.innerHTML = skeleton();
  document.body.classList.toggle('is-full', false);
  let view;
  try { view = hit ? await hit.fn(ctx, hit.params) : pub.notfound(); }
  catch (e) {
    view = { title: 'Gagal memuat', html: `<div class="wrap notfound">${icon('alert', 's24')}<h1>Data belum bisa dimuat</h1><p class="muted">${esc(e.message)}</p><button class="btn primary" onclick="location.reload()">Coba lagi</button></div>` };
  }
  if (my !== token) return;
  main.innerHTML = view.html;
  document.title = `${view.title} · BARA`;
  document.querySelectorAll('.nav a, .menu > summary').forEach((a) => a.removeAttribute('aria-current'));
  const navKey = hit?.nav;
  document.querySelectorAll('.nav a').forEach((a) => { if (a.dataset.nav === navKey) a.setAttribute('aria-current', 'page'); });
  document.querySelector('.foot')?.toggleAttribute('hidden', !!view.full);
  document.querySelector('.menu')?.removeAttribute('open');
  view.mount?.(main, abort.signal);
  window.scrollTo(0, 0);
  if (!view.full) main.focus({ preventScroll: true });
}

window.addEventListener('hashchange', render);
render();

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !/[?&]nosw/.test(location.search)) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
document.addEventListener('click', (e) => {
  const m = document.querySelector('.menu[open]');
  if (m && !m.contains(e.target)) m.removeAttribute('open');
});
