import * as THREE from 'three';
import { createStage, reducedMotion, isMobile } from './setup';

const CODE = [
  ['const', ' portfolio ', '=', ' await ', 'build', '({'],
  ['  name', ': ', "'Yogesh Sardar'", ','],
  ['  role', ': ', "'Full Stack Developer'", ','],
  ['  stack', ': [', "'React'", ', ', "'Next.js'", ', ', "'AEM'", '],'],
  ['});'],
  [''],
  ['export async function', ' ', 'shipFast', '() {'],
  ['  const', ' vitals ', '=', ' await ', 'measure', '();'],
  ['  if', ' (vitals.lcp ', '>', ' 2.5', ') ', 'optimize', '();'],
  ['  return', ' ', "'25% faster'", ';'],
  ['}'],
  [''],
  ['// Gold Loan journey', ''],
  ['journey', '.', 'on', '(', "'apply'", ', ', 'convert', ');'],
  ['// +60% applications'],
  [''],
  ['automate', '(', "'fd-rates'", ', { from: ', "'6h'", ', to: ', "'5m'", ' });'],
];
const KEYWORDS = new Set(['const', ' await ', 'export async function', '  const', '  if', '  return', 'if']);

function colorFor(tok: string) {
  if (tok.startsWith('//')) return '#6e675c';
  if (tok.startsWith("'") || tok.startsWith(" '")) return '#9cc3a4';
  if (KEYWORDS.has(tok)) return '#e8653a';
  if (/^[a-zA-Z]+$/.test(tok.trim()) && tok.trim().length > 2) return '#f3c9a8';
  return '#eee9df';
}

/** Draws scrolling code lines onto a canvas used as the laptop screen. */
function makeScreen() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 640;
  const ctx = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  let typed = 0;
  const lineH = 34;
  const draw = () => {
    ctx.fillStyle = '#141311';
    ctx.fillRect(0, 0, c.width, c.height);
    // title bar
    ctx.fillStyle = '#1f1d1a';
    ctx.fillRect(0, 0, c.width, 44);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(28 + i * 26, 22, 8, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#9f988b';
    ctx.font = '500 20px ui-monospace, Menlo, monospace';
    ctx.fillText('portfolio.ts', 120, 29);

    ctx.font = '500 24px ui-monospace, Menlo, monospace';
    let budget = typed;
    const total = CODE.length;
    const start = Math.max(0, Math.floor(typed / 30) - 14) % total;
    for (let row = 0; row < 17; row++) {
      const line = CODE[(start + row) % total];
      const y = 84 + row * lineH;
      ctx.fillStyle = '#4a463f';
      ctx.fillText(String(row + 1).padStart(2, ' '), 20, y);
      let x = 72;
      for (const tok of line) {
        let t = tok;
        if (budget <= 0) break;
        if (t.length > budget) t = t.slice(0, budget);
        budget -= t.length;
        ctx.fillStyle = colorFor(tok);
        ctx.fillText(t, x, y);
        x += ctx.measureText(t).width;
      }
      if (budget <= 0) {
        ctx.fillStyle = '#e8653a';
        if (Math.floor(performance.now() / 500) % 2) ctx.fillRect(x + 2, y - 22, 12, 28);
        break;
      }
    }
    tex.needsUpdate = true;
  };

  const full = CODE.reduce((n, l) => n + l.join('').length, 0);
  let last = 0;
  const tick = (t: number) => {
    if (t - last < 45) return;
    last = t;
    typed = typed >= full + 60 ? 40 : typed + 2;
    draw();
  };
  typed = reducedMotion ? full : 160;
  draw();
  return { tex, tick };
}

export function initLaptop(canvas: HTMLCanvasElement) {
  const { renderer, scene, camera, isVisible } = createStage(canvas, 32);
  // Fit the laptop to the screen width so it never gets cut off on narrow phones.
  const fit = () => {
    const halfTan = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    const z = Math.max(10.5, 3.2 / halfTan);
    const narrow = camera.aspect < 0.8;
    camera.position.set(0, 1.8, z);
    camera.lookAt(0, narrow ? -z * 0.05 : -0.35, 0);
  };
  fit();
  new ResizeObserver(fit).observe(canvas);

  // Lights
  scene.add(new THREE.AmbientLight(0xffe2cc, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 5, 4);
  scene.add(key);
  const rim = new THREE.PointLight(0xe8653a, 36, 12);
  rim.position.set(-3, 1.5, -2);
  scene.add(rim);
  const fill = new THREE.PointLight(0xffc9a0, 10, 10);
  fill.position.set(2.5, -1, 2);
  scene.add(fill);

  const laptop = new THREE.Group();
  scene.add(laptop);

  const shell = new THREE.MeshStandardMaterial({ color: 0x3b3732, metalness: 0.85, roughness: 0.32 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x111419, metalness: 0.4, roughness: 0.7 });

  // Base
  const W = 3.2, D = 2.2;
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), shell);
  laptop.add(base);
  // Keyboard well + keys (instanced)
  const well = new THREE.Mesh(new THREE.BoxGeometry(W - 0.4, 0.01, 1.05), dark);
  well.position.set(0, 0.061, -0.28);
  laptop.add(well);
  const cols = 14, rows = 5;
  const keyGeo = new THREE.BoxGeometry(0.16, 0.025, 0.16);
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x1a1e26, roughness: 0.6, emissive: 0x3a160a, emissiveIntensity: 0.6 });
  const keys = new THREE.InstancedMesh(keyGeo, keyMat, cols * rows);
  const m = new THREE.Matrix4();
  let i = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    m.makeTranslation(-1.3 + c * 0.2, 0.075, -0.7 + r * 0.2);
    keys.setMatrixAt(i++, m);
  }
  laptop.add(keys);
  // Trackpad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.005, 0.6), new THREE.MeshStandardMaterial({ color: 0x353b48, metalness: 0.6, roughness: 0.4 }));
  pad.position.set(0, 0.062, 0.62);
  laptop.add(pad);

  // Lid, hinged at the back edge
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.06, -D / 2);
  laptop.add(hinge);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(W, D, 0.08), shell);
  lid.position.set(0, D / 2, -0.04);
  hinge.add(lid);
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.08, D - 0.08), new THREE.MeshBasicMaterial({ color: 0x05070a }));
  bezel.position.set(0, D / 2, 0.002);
  hinge.add(bezel);
  const screen = makeScreen();
  const display = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.24, D - 0.3), new THREE.MeshBasicMaterial({ map: screen.tex, toneMapped: false }));
  display.position.set(0, D / 2 + 0.03, 0.004);
  hinge.add(display);
  hinge.rotation.x = -0.32; // opened ~108°

  // Screen glow onto the keyboard
  const glow = new THREE.PointLight(0xe8653a, 6, 3);
  glow.position.set(0, 0.8, -0.2);
  laptop.add(glow);

  // Soft shadow under the laptop
  const sh = document.createElement('canvas');
  sh.width = sh.height = 128;
  const g = sh.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.75)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.9;
  scene.add(shadow);

  // Floating dust particles
  const N = isMobile ? 120 : 260;
  const pos = new Float32Array(N * 3);
  for (let k = 0; k < N; k++) {
    pos[k * 3] = (Math.random() - 0.5) * 10;
    pos[k * 3 + 1] = (Math.random() - 0.3) * 6;
    pos[k * 3 + 2] = (Math.random() - 0.5) * 6;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xeee9df, size: 0.022, transparent: true, opacity: 0.6, depthWrite: false }));
  scene.add(dust);

  // Glossy spheres floating around the laptop (cream + ember)
  const ballGeo = new THREE.SphereGeometry(1, 32, 32);
  const cream = new THREE.MeshPhysicalMaterial({ color: 0xf4efe6, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
  const ember = new THREE.MeshPhysicalMaterial({ color: 0xe8653a, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.2 });
  const balls = Array.from({ length: isMobile ? 9 : 16 }, (_, k) => {
    const mesh = new THREE.Mesh(ballGeo, k % 3 === 0 ? ember : cream);
    const a = (k / (isMobile ? 9 : 16)) * Math.PI * 2;
    const r = 2.4 + (k % 4) * 0.4;
    const home = new THREE.Vector3(Math.cos(a) * r, -0.6 + ((k * 37) % 10) / 10 * 2.6, Math.sin(a) * r * 0.55 - 0.6);
    const s = 0.09 + ((k * 13) % 7) / 7 * 0.12;
    mesh.scale.setScalar(s);
    mesh.position.copy(home);
    scene.add(mesh);
    return { mesh, home, phase: k * 1.7, s };
  });

  laptop.position.y = -0.3;
  laptop.rotation.set(0.18, -0.45, 0);

  // Mouse follow
  const target = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    target.x = (e.clientX / innerWidth) * 2 - 1;
    target.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  let scrollT = 0;
  const setScroll = (p: number) => { scrollT = p; };

  const t0 = performance.now();
  const frame = () => {
    const t = (performance.now() - t0) / 1000;
    if (isVisible()) {
      screen.tick(performance.now());
      const motion = reducedMotion ? 0 : 1;
      const ry = -0.45 + target.x * 0.45 + scrollT * 0.8;
      const rx = 0.18 + target.y * 0.2;
      laptop.rotation.y += (ry - laptop.rotation.y) * 0.06;
      laptop.rotation.x += (rx - laptop.rotation.x) * 0.06;
      laptop.position.y = -0.3 + Math.sin(t * 1.2) * 0.08 * motion;
      shadow.scale.setScalar(1 - Math.sin(t * 1.2) * 0.04 * motion);
      dust.rotation.y = t * 0.03 * motion;
      hinge.rotation.x += ((-0.32 + scrollT * 1.5) - hinge.rotation.x) * 0.08;
      for (const b of balls) {
        const ox = target.x * 0.5 * (b.home.z + 2), oy = -target.y * 0.3;
        b.mesh.position.x += (b.home.x + ox - b.mesh.position.x) * 0.05;
        b.mesh.position.y = b.home.y + oy + Math.sin(t * 0.9 + b.phase) * 0.18 * motion - scrollT * 2;
      }
      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
  };
  frame();
  return { setScroll };
}
