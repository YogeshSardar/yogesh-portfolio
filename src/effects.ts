import { reducedMotion } from './scene/setup';

const GREETINGS = ['Hello', 'नमस्कार', 'नमस्ते', 'Hola', 'Bonjour', 'Ciao', 'こんにちは', 'Hallo'];

/** Greeting loader: cycles hellos, then lifts like a curtain. */
export function runLoader(): Promise<void> {
  const el = document.getElementById('loader')!;
  const p = document.getElementById('greet')!;
  const root = document.documentElement;
  if (reducedMotion) { el.remove(); return Promise.resolve(); }
  root.classList.add('loading');
  return new Promise((done) => {
    let i = 0;
    const next = () => {
      i++;
      if (i < GREETINGS.length) {
        p.textContent = GREETINGS[i];
        setTimeout(next, i === 1 ? 420 : 170);
      } else {
        el.classList.add('done');
        root.classList.remove('loading');
        setTimeout(() => el.remove(), 1000);
        done();
      }
    };
    setTimeout(next, 650);
  });
}

/** Dot cursor that turns into a ring over links and a coral "label" disc over projects. */
export function initCursor() {
  if (!matchMedia('(pointer: fine)').matches) return;
  const cur = document.getElementById('cur')!;
  const ring = cur.querySelector<HTMLElement>('.ring')!;
  const label = document.getElementById('cur-label')!;
  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
  let seen = false;
  ring.style.opacity = '0';
  addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    if (!seen) { seen = true; cx = x; cy = y; ring.style.opacity = '1'; }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { seen = false; ring.style.opacity = '0'; });
  const loop = () => {
    cx += (x - cx) * 0.2; cy += (y - cy) * 0.2;
    ring.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    requestAnimationFrame(loop);
  };
  loop();
  document.addEventListener('pointerover', (e) => {
    const t = e.target as HTMLElement;
    const big = t.closest<HTMLElement>('[data-cursor]');
    if (big) { label.textContent = big.dataset.cursor!; cur.className = 'cur big'; return; }
    cur.className = t.closest('a, button, canvas') ? 'cur hover' : 'cur';
  });
}

/** Big name shown once; letters rise in after the loader, then it drifts slightly with scroll. */
export function initMarquee(name: string) {
  const track = document.getElementById('marq')!;
  track.innerHTML = [...name].map((c, i) => `<span style="--d:${i * 35}ms">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  return () => {};
}

/** Scroll-linked: the name slides up behind a clean mask, letter by letter, and returns on scroll up. */
let letters: HTMLElement[] = [];
let heroText: HTMLElement | null = null;
export function setHeroHandoff(p: number) {
  if (reducedMotion || !matchMedia('(max-width: 900px)').matches) return;
  heroText ??= document.querySelector<HTMLElement>('.hero-right');
  if (!heroText) return;
  const k = Math.min(1, p / 0.35);
  heroText.style.transform = k ? `translate3d(0, ${-k * 60}px, 0)` : '';
  heroText.style.opacity = String(1 - k);
}

export function setNameDrift(p: number) {
  if (reducedMotion || !document.documentElement.classList.contains('settled')) return;
  if (!letters.length) letters = [...document.querySelectorAll<HTMLElement>('#marq span')];
  const k = Math.min(1, p / 0.45);
  const n = letters.length;
  letters.forEach((el, i) => {
    const e = Math.max(0, Math.min(1, (k - (i / n) * 0.35) / 0.65));
    const ease = e * e * (3 - 2 * e);
    el.style.transform = ease ? `translate3d(0, ${-ease * 105}%, 0)` : '';
  });
}

/** Elements with data-magnetic drift toward the pointer. */
export function initMagnetic() {
  if (reducedMotion || !matchMedia('(pointer: fine)').matches) return;
  document.querySelectorAll<HTMLElement>('[data-magnetic], .pill, .menuBtn').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${dx * 0.3}px, ${dy * 0.3}px)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transition = 'transform .6s cubic-bezier(.2,.75,.2,1)';
      el.style.transform = '';
      setTimeout(() => (el.style.transition = ''), 600);
    });
  });
}

/** Fade-and-rise reveals plus count-up numbers when they enter the screen. */
export function initReveals() {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target as HTMLElement;
      el.classList.add('in');
      if (el.dataset.count) countUp(el);
      io.unobserve(el);
    }
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  const els = [...document.querySelectorAll<HTMLElement>('[data-reveal], [data-count]')];
  els.forEach((el) => io.observe(el));
  // Fast scrolls and menu jumps can skip past an element between frames: reveal anything above the fold.
  let queued = false;
  const sweep = () => {
    queued = false;
    const limit = innerHeight * 0.95;
    for (const el of els) {
      if (el.classList.contains('in') || el.getBoundingClientRect().top > limit) continue;
      el.classList.add('in');
      if (el.dataset.count) countUp(el);
      io.unobserve(el);
    }
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(sweep); } }, { passive: true });
  sweep();
}

function countUp(el: HTMLElement) {
  const m = el.dataset.count!.match(/^(\d+)(.*)$/);
  if (!m || reducedMotion) return;
  const end = +m[1], rest = m[2], dur = 1400, t0 = performance.now();
  const tick = (t: number) => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - (1 - k) ** 3;
    el.textContent = Math.round(end * e) + rest;
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** Round menu button that appears once the top nav scrolls away. */
export function initMenu(scrollTo: (target: string) => void) {
  const btn = document.getElementById('menuBtn') as HTMLButtonElement;
  const menu = document.getElementById('menu')!;
  const hero = document.querySelector<HTMLElement>('.hero')!;
  let lastY = scrollY;
  const check = () => {
    const y = scrollY, dy = y - lastY;
    if (y <= 160) btn.classList.remove('show');
    else if (dy > 6) btn.classList.remove('show');      // reading down: get out of the way
    else if (dy < -6) btn.classList.add('show');        // scrolling up: come back
    if (Math.abs(dy) > 6 || y <= 160) lastY = y;
  };
  addEventListener('scroll', check, { passive: true });
  check();
  const set = (open: boolean) => {
    if (menu.hidden === !open) return;
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) menu.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
    else if (menu.contains(document.activeElement)) btn.focus({ preventScroll: true });
  };
  document.addEventListener('pointerdown', (e) => {
    const t = e.target as Node;
    if (!menu.hidden && !menu.contains(t) && !btn.contains(t)) set(false);
  });
  btn.addEventListener("click", () => set(menu.hidden === true));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    set(false);
    scrollTo(a.getAttribute('href')!);
  }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  void hero;
}

/** Decode effect: characters cycle through code glyphs, then settle left to right. */
const decoded = new WeakSet<HTMLElement>();
const allowRepeat = new WeakSet<HTMLElement>();
const GLYPHS = '01<>/{}[]=+*#$%&_;:ABCDEF';
export function scramble(el: HTMLElement, dur = 900) {
  if (reducedMotion || el.dataset.scrambling) return;
  if (!allowRepeat.has(el) && decoded.has(el)) return;
  decoded.add(el);
  el.dataset.scrambling = '1';
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: { n: Text; t: string }[] = [];
  while (walker.nextNode()) { const n = walker.currentNode as Text; if (n.data.trim()) nodes.push({ n, t: n.data }); }
  const total = nodes.reduce((a, x) => a + x.t.length, 0);
  const t0 = performance.now();
  const tick = (now: number) => {
    const k = Math.min(1, (now - t0) / dur);
    let seen = 0;
    for (const { n, t } of nodes) {
      let out = '';
      for (let i = 0; i < t.length; i++) {
        const pos = (seen + i) / total;
        out += t[i] === ' ' || pos < k ? t[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      n.data = out;
      seen += t.length;
    }
    if (k < 1) requestAnimationFrame(tick);
    else { nodes.forEach(({ n, t }) => (n.data = t)); delete el.dataset.scrambling; }
  };
  requestAnimationFrame(tick);
}

/** Scramble headings as they come into view; impact lines re-decode on hover. */
export function initScramble() {
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { scramble(e.target as HTMLElement); io.unobserve(e.target); }
  }, { threshold: 0.4 });
  document.querySelectorAll<HTMLElement>('[data-scramble]').forEach((el) => io.observe(el));
  document.querySelectorAll<HTMLElement>('.plist li').forEach((li) => {
    const imp = li.querySelector<HTMLElement>('.impact');
    if (imp) allowRepeat.add(imp);
    // Re-decode on hover only for a real mouse. On phones, a finger touching a row while
    // scrolling fires pointerenter too, which made the text re-animate on every scroll.
    if (imp) li.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' && matchMedia('(hover: hover)').matches) scramble(imp, 500);
    });
  });
}

/** Thin coral bar showing how far down the page you are. */
export function initProgress() {
  const bar = document.getElementById('progress')!;
  const set = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', set, { passive: true });
  set();
}

/** Dot grid that lights up around the cursor. */
export function initGrid() {
  if (!matchMedia('(pointer: fine)').matches) return;
  const root = document.documentElement;
  addEventListener('pointermove', (e) => {
    root.style.setProperty('--mx', e.clientX + 'px');
    root.style.setProperty('--my', e.clientY + 'px');
  }, { passive: true });
}
