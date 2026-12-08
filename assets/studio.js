// Motion Edition — progressive enhancement, no external runtime.
const b = document.querySelector('#theme');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');
let dark = systemTheme.matches, saved = false;
try { const t = localStorage.getItem('studio-theme'); if (t === 'dark' || t === 'light') { dark = t === 'dark'; saved = true; } } catch {}
function apply() {
  document.body.classList.toggle('dark', dark);
  document.body.classList.toggle('light', !dark);
  if (b) {
    b.textContent = dark ? '\u2600' : '\u263e';
    b.setAttribute('aria-label', dark ? 'Ativar tema claro' : 'Ativar tema escuro');
    b.setAttribute('aria-pressed', String(dark));
  }
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = dark ? '#151515' : '#faf9f7';
}
apply();
b?.addEventListener('click', () => {
  if (!reduced.matches) document.body.classList.add('theme-motion');
  dark = !dark; saved = true; apply();
  try { localStorage.setItem('studio-theme', dark ? 'dark' : 'light'); } catch {}
});
systemTheme.addEventListener('change', e => { if (!saved) { dark = e.matches; apply(); } });
const ease = 'cubic-bezier(.16,1,.3,1)';
const active = new Set();
function reveal(el, delay = 0, distance = 14, duration = 580) {
  if (!el || reduced.matches || !el.animate) return;
  const a = el.animate([{opacity: .55, transform: 'translateY(' + distance + 'px)'}, {opacity: 1, transform: 'none'}], {duration, delay, easing: ease, fill: 'backwards'});
  active.add(a);
  a.onfinish = a.oncancel = () => active.delete(a);
}
const hero = document.querySelector('.hero, .detail-hero');
if (hero) [...hero.children].filter(e => !e.matches('.back')).forEach((el, i) => reveal(el, i * 90, 16, 620));
let observer;
const revealed = new WeakSet();
function observeReveals() {
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  observer?.disconnect();
  observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      observer.unobserve(entry.target);
      revealed.add(entry.target);
      reveal(entry.target, 0, 12, 520);
    }
  }, {threshold: 0.12});
  document.querySelectorAll('.section-head, .project, .feature, footer').forEach(el => { if (!revealed.has(el)) observer.observe(el); });
}
observeReveals();
const resetters = [];
document.querySelectorAll('.visual').forEach(el => {
  let frame = 0, x = 0, y = 0;
  function reset() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; el.style.removeProperty('--motion-x'); el.style.removeProperty('--motion-y');
  }
  resetters.push(reset);
  el.addEventListener('pointermove', e => {
    if (reduced.matches || !fine.matches || e.pointerType !== 'mouse') return;
    const rect = el.getBoundingClientRect();
    x = Math.max(-1, Math.min(1, (e.clientX - rect.left) / rect.width * 2 - 1));
    y = Math.max(-1, Math.min(1, (e.clientY - rect.top) / rect.height * 2 - 1));
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0; el.style.setProperty('--motion-x', String(x)); el.style.setProperty('--motion-y', String(y));
    });
  }, {passive:true});
  el.addEventListener('pointerleave', reset);
  el.addEventListener('pointercancel', reset);
});
reduced.addEventListener('change', e => {
  if (!e.matches) { observeReveals(); return; }
  observer?.disconnect();
  for (const animation of active) animation.cancel();
  resetters.forEach(reset => reset());
  document.body.classList.remove('theme-motion');
});
fine.addEventListener('change', e => { if (!e.matches) resetters.forEach(reset => reset()); });
addEventListener('pagehide', () => resetters.forEach(reset => reset()));

