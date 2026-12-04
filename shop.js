/* ===== SHIDETSU – produkty, koszyk, film ===== */
const INFO = ['100% bawełna', 'Gramatura 240 g/m²', 'Krój oversize', 'Nadruk DTG', 'Pranie w 30°C na lewej stronie'];
const PRODUCTS = {
  rick:   { name: 'SHIDETSU RICK OWENS T-SHIRT', price: 149, img: 'koszulka-1.png', color: 'Czarny', info: INFO },
  kawaii: { name: 'SHIDETSU T-SHIRT',            price: 149, img: 'koszulka-2.png', color: 'Czarny', info: INFO }
};
const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const SOLD_OUT = [];
const SIZE_CHART = [
  ['S', 56, 70, 22], ['M', 58, 72, 23], ['L', 61, 74, 24], ['XL', 64, 76, 25], ['XXL', 67, 78, 26]
];
const FREE_SHIP = 299, SHIP = 14.99;
const KEY = 'shidetsu_cart_v1';

const zl = n => n.toFixed(2).replace('.', ',') + ' zł';

/* ---------- koszyk ---------- */
let memCart = [];
function getCart() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return memCart; }
}
function saveCart(c) {
  memCart = c;
  try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
  updateBadge();
}
function addToCart(id, size, qty) {
  const c = getCart();
  const ex = c.find(l => l.id === id && l.size === size);
  if (ex) ex.qty = Math.min(10, ex.qty + qty); else c.push({ id, size, qty });
  saveCart(c);
}
function cartCount() { return getCart().reduce((s, l) => s + l.qty, 0); }
function updateBadge() {
  const n = cartCount();
  document.querySelectorAll('.badge').forEach(b => { b.textContent = n; b.classList.toggle('on', n > 0); });
}

/* ---------- wspólne kawałki ---------- */
const CART_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>';
function topbar() {
  return `<header class="head">
    <a class="brand" href="index.html"><img src="logo-hq.png" alt="Shidetsu"></a>
    <a href="koszyk.html" class="cart-fab" aria-label="Koszyk"><span class="cart-ico">${CART_SVG}<span class="badge"></span></span></a>
  </header>`;
}
function footer() {
  const L = ['WYSYŁKA', 'ZWROTY', 'ODSTĄP OD ZAMÓWIENIA', 'POLITYKA PRYWATNOŚCI', 'NOTA PRAWNA', 'WARUNKI ŚWIADCZENIA USŁUG'];
  return `<footer class="legal">${L.map(t => `<a href="#" onclick="return false">${t}</a>`).join('')}</footer>`;
}
function addFooter() {
  if (document.querySelector('footer.legal')) return;
  document.body.insertAdjacentHTML('beforeend', footer());
}
document.addEventListener('DOMContentLoaded', addFooter);

/* ---------- film na pełny ekran ---------- */
function setupVideo() {
  if (document.getElementById('vfx')) return;
  const d = document.createElement('div');
  d.id = 'vfx';
  d.innerHTML = '<video src="video.mp4" preload="auto" playsinline webkit-playsinline></video><button class="vx" aria-label="Zamknij">✕</button>';
  document.body.appendChild(d);
  const v = d.querySelector('video');
  v.load();
  v.addEventListener('ended', () => d.classList.add('ended'));
  d.querySelector('.vx').onclick = closeVideo;
  addEventListener('keydown', e => { if (e.key === 'Escape') closeVideo(); });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && d.classList.contains('on')) closeVideo(); });
}
function playVideo() {
  setupVideo();
  const d = document.getElementById('vfx'), v = d.querySelector('video');
  d.classList.remove('ended');
  d.classList.add('on');
  try { v.currentTime = 0; } catch (e) {}
  v.muted = false;
  const p = v.play();
  if (p && p.catch) p.catch(() => { v.muted = true; v.play(); });
  const fs = d.requestFullscreen || d.webkitRequestFullscreen;
  if (fs) { try { const r = fs.call(d); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
  else if (v.webkitEnterFullscreen) { try { v.webkitEnterFullscreen(); } catch (e) {} }
}
function closeVideo() {
  const d = document.getElementById('vfx'); if (!d || !d.classList.contains('on')) return;
  d.classList.remove('on');
  d.querySelector('video').pause();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}

/* wczesne pobranie filmu, żeby ładował się błyskawicznie */
function prefetchVideo() {
  const l = document.createElement('link');
  l.rel = 'prefetch'; l.href = 'video.mp4'; l.as = 'video';
  document.head.appendChild(l);
}

document.addEventListener('DOMContentLoaded', () => {
  updateBadge();
  if ('requestIdleCallback' in window) requestIdleCallback(prefetchVideo); else setTimeout(prefetchVideo, 800);
});
addEventListener('storage', updateBadge);
