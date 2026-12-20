import * as THREE from 'three';
import { createStage, reducedMotion, isMobile } from './setup';
import { LAND } from '../data/land';

const PUNE = { lat: 18.52, lon: 73.86 };
const CITIES: [number, number][] = [
  [12.97, 77.59], [19.07, 72.88], [28.61, 77.21], [1.35, 103.82],
  [25.2, 55.27], [51.5, -0.12], [40.71, -74.0], [37.77, -122.42], [-33.87, 151.21],
];

function latLonToVec(lat: number, lon: number, r: number) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

export function initGlobe(canvas: HTMLCanvasElement) {
  const { renderer, scene, camera, isVisible } = createStage(canvas, 30);
  camera.position.set(0, 0, 8.2);

  const R = 1.5;
  const pivot = new THREE.Group(); // tilt + entrance scale
  const globe = new THREE.Group(); // spins
  pivot.add(globe);
  scene.add(pivot);
  pivot.rotation.z = 0.18;

  // Dark core hides the far side
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.985, 64, 64), new THREE.MeshBasicMaterial({ color: 0x141311 })));

  // Continents as dots. Each dot knows its distance from Pune so ripples can travel outward.
  const pune = latLonToVec(PUNE.lat, PUNE.lon, R);
  const n = LAND.length / 2;
  const pos = new Float32Array(n * 3), dist = new Float32Array(n), rnd = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = latLonToVec(LAND[i * 2], LAND[i * 2 + 1], R);
    pos.set([v.x, v.y, v.z], i * 3);
    dist[i] = v.angleTo(pune);
    rnd[i] = Math.random();
  }
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dotGeo.setAttribute('aDist', new THREE.BufferAttribute(dist, 1));
  dotGeo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));
  const dotMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uPx: { value: Math.min(devicePixelRatio, 2) }, uMotion: { value: reducedMotion ? 0 : 1 } },
    vertexShader: `
      attribute float aDist; attribute float aRnd;
      uniform float uTime; uniform float uPx; uniform float uMotion;
      varying float vWave; varying float vTw;
      void main() {
        float front = mod(uTime * 0.9, 4.2);
        vWave = uMotion * exp(-pow((aDist - front) * 6.0, 2.0));
        vTw = 0.65 + 0.35 * sin(uTime * (1.5 + aRnd * 2.0) + aRnd * 40.0) * uMotion;
        vec4 mv = modelViewMatrix * vec4(position * (1.0 + vWave * 0.02), 1.0);
        gl_PointSize = (2.2 + vWave * 3.5) * uPx * (7.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vWave; varying float vTw;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        if (dot(c, c) > 0.25) discard;
        vec3 cream = vec3(0.86, 0.82, 0.76);
        vec3 ember = vec3(0.91, 0.40, 0.23);
        gl_FragColor = vec4(mix(cream * vTw, ember, clamp(vWave, 0.0, 1.0)), 0.95);
      }`,
  });
  globe.add(new THREE.Points(dotGeo, dotMat));

  // Faint grid lines
  const gridMat = new THREE.LineBasicMaterial({ color: 0x3d3a35, transparent: true, opacity: 0.45 });
  for (let lat = -60; lat <= 60; lat += 30) {
    const r = R * Math.cos((lat * Math.PI) / 180);
    const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(new THREE.EllipseCurve(0, 0, r, r).getPoints(96)), gridMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = R * Math.sin((lat * Math.PI) / 180);
    globe.add(ring);
  }

  // Atmosphere glow
  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.18, 48, 48),
    new THREE.ShaderMaterial({
      transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vN; void main(){ float i = pow(0.62 - dot(vN, vec3(0,0,1.0)), 3.0); gl_FragColor = vec4(0.91,0.4,0.23,1.0)*i; }',
    }),
  ));

  // Pune marker, beam and pulse
  const ember = new THREE.MeshBasicMaterial({ color: 0xe8653a });
  const marker = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), ember);
  marker.position.copy(pune);
  globe.add(marker);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 8), new THREE.MeshBasicMaterial({ color: 0xe8653a, transparent: true, opacity: 0.8 }));
  beam.position.copy(pune.clone().multiplyScalar(1 + 0.25 / R));
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pune.clone().normalize());
  globe.add(beam);
  const pulses = [0, 0.5].map((offset) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.075, 48), new THREE.MeshBasicMaterial({ color: 0xe8653a, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    m.position.copy(pune.clone().multiplyScalar(1.003));
    m.lookAt(pune.clone().multiplyScalar(2));
    globe.add(m);
    return { m, offset };
  });

  // Arcs from Pune that draw themselves, with a spark riding the tip
  const SEG = 64;
  const arcs = CITIES.map(([la, lo], k) => {
    const q = latLonToVec(la, lo, R);
    const mid = pune.clone().add(q).multiplyScalar(0.5);
    mid.setLength(R + pune.distanceTo(q) * 0.28);
    const curve = new THREE.QuadraticBezierCurve3(pune, mid, q);
    const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(SEG));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xe8653a, transparent: true, opacity: 0.7 }));
    globe.add(line);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd2b8 }));
    globe.add(spark);
    const city = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0x9cc3a4 }));
    city.position.copy(q);
    globe.add(city);
    return { curve, geo, line, spark, city, delay: k * 0.45 };
  });

  // Orbit ring with a small satellite
  const orbit = new THREE.Group();
  orbit.rotation.set(1.15, 0, 0.35);
  scene.add(orbit);
  orbit.add(new THREE.Mesh(new THREE.TorusGeometry(R * 1.24, 0.004, 8, 160), new THREE.MeshBasicMaterial({ color: 0x5a554d, transparent: true, opacity: 0.7 })));
  const sat = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), new THREE.MeshBasicMaterial({ color: 0xeee9df }));
  orbit.add(sat);

  // Start with India facing the camera
  globe.rotation.y = Math.atan2(-pune.x, pune.z);
  pivot.rotation.x = 0.28;

  // Drag to spin (with inertia); auto-rotates otherwise
  let vel = 0, dragging = false, lastX = 0;
  canvas.style.cursor = 'grab';
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX; lastX = e.clientX;
    vel = dx * 0.006;
    globe.rotation.y += vel;
  });
  const end = () => { dragging = false; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  let shown = 0;
  const motion = reducedMotion ? 0 : 1;
  const t0 = performance.now();
  let last = t0;
  const frame = () => {
    const now = performance.now();
    const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (isVisible()) {
      // entrance: grow in the first time it appears
      shown = Math.min(1, shown + dt * 1.2);
      const e = 1 - (1 - shown) ** 3;
      pivot.scale.setScalar(reducedMotion ? 1 : 0.7 + 0.3 * e);

      if (!dragging) {
        vel *= 0.95;
        globe.rotation.y += (0.12 * dt + vel) * motion;
      }
      dotMat.uniforms.uTime.value = t;

      for (const p of pulses) {
        const s = (t * 0.6 + p.offset) % 1;
        p.m.scale.setScalar(1 + s * 2.4 * motion);
        (p.m.material as THREE.MeshBasicMaterial).opacity = 1 - s;
      }
      // arc cycle: draw (1.2s) → hold (1.6s) → fade (0.6s) → rest
      for (const a of arcs) {
        const cyc = 4.2;
        const k = reducedMotion ? 1.5 : ((t + a.delay) % cyc);
        const grow = Math.min(1, k / 1.2);
        const fade = k < 2.8 ? 1 : Math.max(0, 1 - (k - 2.8) / 0.6);
        a.geo.setDrawRange(0, Math.max(2, Math.floor(grow * SEG) + 1));
        (a.line.material as THREE.LineBasicMaterial).opacity = 0.75 * fade;
        a.spark.visible = grow < 1 && fade > 0;
        a.spark.position.copy(a.curve.getPoint(grow));
        a.city.scale.setScalar(grow >= 1 ? 1 + 0.6 * fade * Math.max(0, 1 - (k - 1.2) * 2) + 0.4 : 1);
      }
      const sa = t * 0.5 * (motion || 0);
      sat.position.set(Math.cos(sa) * R * 1.24, Math.sin(sa) * R * 1.24, 0);

      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
  };
  frame();
  void isMobile;
}
