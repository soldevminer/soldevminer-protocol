const still = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => still.matches;

// Damped harmonic oscillator x'' = -k(x-1) - c x', integrated into keyframes.
export function spring(k = 170, c = 18) {
  const out = [], dt = 1 / 240;
  let x = 0, v = 0, i = 0;
  while (i < 960) {
    v += (-k * (x - 1) - c * v) * dt;
    x += v * dt;
    if (i % 4 === 0) out.push(x);
    i++;
    if (i > 60 && Math.abs(1 - x) < 0.002 && Math.abs(v) < 0.02) break;
  }
  out.push(1);
  return { values: out, duration: Math.round((i * dt) * 1000) };
}

export function reveal() {
  if (reduced() || !('IntersectionObserver' in window)) return;
  const { values, duration } = spring();
  const frames = values.map((p) => ({ opacity: Math.min(1, Math.max(0, p)), transform: `translateY(${((1 - p) * 34).toFixed(2)}px)` }));
  document.documentElement.classList.add('anim');
  const seen = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, n) => {
      seen.unobserve(e.target);
      const run = e.target.animate(frames, { duration, delay: n * 80, fill: 'backwards', easing: 'linear' });
      e.target.classList.add('in-view');
      run.onfinish = () => run.cancel();
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('[data-reveal]').forEach((el) => seen.observe(el));
}

export function scrollAndParallax() {
  const bar = document.getElementById('progress');
  const hero = document.querySelector('.hero');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    if (!reduced()) hero.style.setProperty('--sy', String(Math.min(scrollY, 1200)));
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  addEventListener('hashchange', () => requestAnimationFrame(onScroll));
  onScroll();
  hero.addEventListener('pointermove', (e) => {
    if (reduced()) return;
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    hero.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  });
  // Spotlight: delegated so rows added later get it too.
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest?.('.spot, .board li');
    if (!el) return;
    el.classList.add('spot');
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });
  document.addEventListener('pointerout', (e) => {
    const el = e.target.closest?.('.spot');
    if (el && !el.contains(e.relatedTarget)) { el.style.removeProperty('--mx'); el.style.removeProperty('--my'); }
  });
}

/** Counts a number up to its new value (700ms, cubic ease-out) and flashes on change. */
export function roll(el, to, show) {
  const from = el._to;
  el._to = to;
  if (from === to) { el.textContent = show(to); return; }
  if (reduced() || from === undefined && !el.dataset.count) { el.textContent = show(to); el.dataset.count = '1'; return; }
  el.classList.remove('flash');
  void el.offsetWidth;
  el.classList.add('flash');
  const began = performance.now();
  const start = from ?? 0;
  const go = (now) => {
    if (el._to !== to) return;
    const t = Math.min(1, (now - began) / 700);
    el.textContent = show(start + (to - start) * (1 - (1 - t) ** 3));
    if (t < 1) requestAnimationFrame(go);
  };
  requestAnimationFrame(go);
}

/** Eight-frame fan: speeds up from 200ms to 42ms a frame while on, then slows to a stop. Still under reduced motion. */
const FRAMES = 8, FAST = 42, SLOW = 200;
let gap = SLOW, frame = 0, turning = 0, powered = false;
export function fan(rig, on) {
  powered = on;
  rig.classList.toggle('on', on);
  if (reduced() || turning || !on) return;
  rig.classList.add('spin');
  const rotor = rig.querySelector('#rotor');
  const tick = () => {
    frame = (frame + 1) % FRAMES;
    // Seven blades: eight frames cover one blade pitch.
    rotor.style.transform = `rotate(${(frame * 360) / 7 / FRAMES}deg)`;
    gap = powered ? Math.max(FAST, gap * 0.9) : gap * 1.12;
    if (!powered && gap > SLOW) { turning = 0; gap = SLOW; rig.classList.remove('spin'); return; }
    turning = setTimeout(tick, gap);
  };
  turning = setTimeout(tick, gap);
}
