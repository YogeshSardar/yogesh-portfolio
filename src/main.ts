import './styles.css';
import { profile, highlights, stack, work, personal, type Project } from './data/content';
import { initLaptop } from './scene/laptop';
import { initGlobe } from './scene/globe';
import { initScroll } from './scroll';
import { initScramble, initProgress, initGrid, scramble, setHeroHandoff } from './effects';
import { runLoader, initCursor, initMarquee, setNameDrift, initMagnetic, initReveals, initMenu } from './effects';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

// Text content
$('name').textContent = profile.name;
$('role').textContent = profile.title;
$('role-sub').textContent = `Software Developer at ${work.company}`;
$('bio').textContent = profile.bio;
$('stack').innerHTML = stack.map((s) => `<li>${esc(s)}</li>`).join('');
$('highlights').innerHTML = highlights
  .map((h) => `<li data-reveal><b data-count="${esc(h.value)}">${esc(h.value)}</b><span>${esc(h.label)}</span></li>`)
  .join('');
$('company').textContent = work.company;
$('work-meta').textContent = `${work.role} · ${work.period}`;

const item = (p: Project, i: number) => `
  <li data-reveal style="--i:${i % 4}">
    <span class="num">${String(i + 1).padStart(2, '0')}</span>
    <div>
      <h3>${p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.name)}</a>` : esc(p.name)}</h3>
      <p>${esc(p.what)}</p>
      ${p.tech.length ? `<div class="tags">${p.tech.map((t) => `<span${t === p.highlight ? ' class="hl"' : ''}>${esc(t)}</span>`).join('')}</div>` : ''}
    </div>
    ${p.impact ? `<div class="impact">${esc(p.impact)}</div>` : '<div></div>'}
  </li>`;
$('work-list').innerHTML = work.projects.map(item).join('');
$('personal-list').innerHTML = personal.map(item).join('');

$('links').innerHTML = [
  [profile.email, `mailto:${profile.email}`],
  ['LinkedIn', profile.linkedin],
  ['GitHub', profile.github],
  ['Download resume', profile.resume],
]
  .filter(([, url]) => url && url !== 'mailto:')
  .map(([label, url]) => {
    const isResume = url === profile.resume;
    const extra = url.startsWith('mailto') ? '' : isResume ? ' download="Yogesh_Sardar_Resume.pdf" data-resume' : ' target="_blank" rel="noopener"';
    return `<a class="pill" href="${esc(url)}"${extra}>${esc(label)}</a>`;
  })
  .join('');

// Resume download. On a normal host the link's download attribute does it.
// Inside the claude.ai preview, downloads go through the viewer's save prompt instead.
type Downloads = { save: (r: { filename: string; data: Blob }) => Promise<unknown> };
let downloads: Downloads | null = null;
let resumeBlob: Blob | null = null;
const claudeRt = (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
claudeRt?.use?.('downloads').then(async (d) => {
  downloads = d as Downloads | null;
  if (downloads) resumeBlob = await fetch(profile.resume).then((r) => r.blob()).catch(() => null);
});
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest('a[data-resume]');
  if (!a || !downloads || !resumeBlob) return;
  e.preventDefault();
  downloads.save({ filename: 'Yogesh_Sardar_Resume.pdf', data: resumeBlob }).catch(() => {});
});
$('year').textContent = String(new Date().getFullYear());

// Always start at the top on load/refresh (browsers otherwise restore the old scroll spot).
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
scrollTo(0, 0);

// Motion
const pushVelocity = initMarquee(profile.name);
initCursor();
initProgress();
initGrid();
initMagnetic();

let laptop: { setScroll: (p: number) => void } = { setScroll: () => {} };
try {
  laptop = initLaptop($<HTMLCanvasElement>('laptop'));
  initGlobe($<HTMLCanvasElement>('globe'));
} catch (err) {
  console.warn('3D disabled:', err);
}
const goTo = initScroll({ onHero: (p) => { laptop.setScroll(p); setNameDrift(p); setHeroHandoff(p); }, onVelocity: pushVelocity });
initMenu(goTo);
const toTop = () => { scrollTo(0, 0); goTo('reset'); };
toTop();
addEventListener('load', toTop);
addEventListener('pageshow', toTop);
runLoader().then(() => {
  toTop();
  document.documentElement.classList.add('ready');
  initReveals();
  scramble(document.getElementById('role')!, 1100);
  initScramble();
  setTimeout(() => document.documentElement.classList.add('settled'), 1600);
});
