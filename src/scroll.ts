import Lenis from 'lenis';
import { reducedMotion } from './scene/setup';

type Handlers = { onHero: (p: number) => void; onVelocity: (v: number) => void };

/** Smooth scroll with Lenis. Reports hero progress and scroll velocity; returns a scrollTo helper. */
export function initScroll({ onHero, onVelocity }: Handlers) {
  const hero = document.querySelector<HTMLElement>('.hero')!;
  const report = () => onHero(Math.min(1, Math.max(0, scrollY / (hero.offsetHeight || 1))));

  let scrollTo = (id: string) => {
    const el = id === '#top' ? document.body : document.querySelector(id);
    el?.scrollIntoView();
  };

  if (!reducedMotion) {
    const lenis = new Lenis({ duration: 1.2, smoothWheel: true });
    lenis.on('scroll', (l: Lenis) => { report(); onVelocity(l.velocity); });
    const raf = (t: number) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    scrollTo = (id: string) => {
      if (id === 'reset') { lenis.scrollTo(0, { immediate: true, force: true }); return; }
      lenis.scrollTo(id === '#top' ? 0 : id, { offset: -20 });
    };
  } else {
    addEventListener('scroll', report, { passive: true });
  }

  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
    if (a.closest('#menu')) return;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      scrollTo(a.getAttribute('href')!);
    });
  });
  return scrollTo;
}
