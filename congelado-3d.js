// Portada 3D de la línea de cereza congelada (12 estaciones, de la Tina 1 al envasado).
// En vivo: cada tina toma el color de su última medición (verde aprobado, rojo rechazada, gris sin medir)
// y la cereza corre por la línea. Medidas aproximadas, según el dibujo de la línea.
import * as THREE from './assets/vendor/three/three.module.min.js';
import {OrbitControls} from './assets/vendor/three/OrbitControls.js';

const C = {steel: 0xc9ced4, steelDark: 0x8d949c, belt: 0x2b2f35, water: 0x4fa3d9, ok: 0x1b9e4b, bad: 0xd23a3a, idle: 0x9aa0a6, orange: 0xf26a21, floor: 0xeceae4, black: 0x1b1d21};
// [n°, nombre, x, z, tipo, tina]
export const STATIONS = [
  [1, 'Tina 1', -15, 4, 'tina', 1], [2, 'Cinta ancha de alimentación', -11.5, 4, 'cinta'], [3, 'Despalilladora', -8, 4, 'despa'],
  [4, 'Tina 2', -5.2, 4, 'tina', 2], [5, 'Cinta elevadora', -2.4, 4, 'elev'], [6, 'Sortex', 0.8, 4, 'sortex'],
  [7, 'Cinta al calibrador', 4, 4, 'cinta'], [8, 'Calibrador Kerian', 7.5, 2.2, 'kerian'], [9, 'Descarozadoras', 7.5, -1.6, 'descoz'],
  [10, 'Tinas 3 y 4', 2.5, -4, 'tinas2', [3, 4]], [11, 'Tina 6 y Tina 5', -4, -4, 'tinas2', [6, 5]], [12, 'Envasado en cajas', -11, -4, 'envasado']
];
export const STATION_INFO = {
  1: 'Se vacía la cereza y se lava en agua con peracético antes de subir por la cinta ancha.',
  2: 'Lleva la cereza desde la Tina 1 a la despalilladora.',
  3: 'Separa el pedicelo de la fruta.',
  4: 'Tina con ácido ascórbico después del despalillado.',
  5: 'Sube la cereza hacia el Sortex.',
  6: 'Selección óptica: separa fruta fuera de color o con defectos.',
  7: 'Lleva la fruta seleccionada al calibrador.',
  8: 'Separa la cereza por calibre.',
  9: 'Retiran el carozo.',
  10: 'Tinas con ácido ascórbico.',
  11: 'Tina 6 con ascórbico y Tina 5 con peracético antes del envasado.',
  12: 'Se envasa en cajas de 13,6 kg y se pesa.'
};

export function mount3d(el, {onPick} = {}) {
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  const labels = document.createElement('div'); labels.className = 'cg3d-labels'; el.appendChild(labels);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  camera.position.set(-3.5, 20, 19);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(-3.5, 0, 0); controls.enableDamping = true; controls.maxPolarAngle = Math.PI / 2.15; controls.minDistance = 8; controls.maxDistance = 48;
  controls.autoRotate = false;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d2c5, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-8, 20, 12); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, {left: -24, right: 24, top: 14, bottom: -14}); scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(46, 24), new THREE.MeshStandardMaterial({color: C.floor, roughness: 0.95}));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const grid = new THREE.GridHelper(46, 23, 0xd8d4ca, 0xe2ded5); grid.position.y = 0.01; scene.add(grid);

  const M = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.45, metalness: 0.35, ...o});
  const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const legs = (x, z, w, d, h) => { for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.12, h, 0.12, M(C.steelDark), x + dx * (w / 2 - 0.1), h / 2, z + dz * (d / 2 - 0.1)); };
  const tinaMeshes = {};
  function tina(n, x, z, w = 3, d = 2) {
    legs(x, z, w, d, 0.5);
    box(w, 0.1, d, M(C.steel), x, 0.55, z);
    for (const [dx, dz, ww, dd] of [[0, -d / 2, w, 0.08], [0, d / 2, w, 0.08], [-w / 2, 0, 0.08, d], [w / 2, 0, 0.08, d]]) box(ww, 0.9, dd, M(C.steel), x + dx, 1.05, z + dz);
    const water = box(w - 0.2, 0.06, d - 0.2, M(C.water, {metalness: 0.1, roughness: 0.15, transparent: true, opacity: 0.85}), x, 1.3, z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.max(w, d) * 0.62, 0.07, 8, 48), new THREE.MeshBasicMaterial({color: C.idle}));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.05, z); scene.add(ring);
    tinaMeshes[n] = {water, ring};
  }
  function conveyor(x1, z1, y1, x2, z2, y2, w = 0.8) {
    const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2), len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(0.5);
    const g = new THREE.Group(); g.position.copy(mid); g.lookAt(b); scene.add(g);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, len), M(C.belt, {metalness: 0.1, roughness: 0.8})); belt.castShadow = true; g.add(belt);
    for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, len), M(C.steel)); rail.position.set(s * (w / 2 + 0.03), 0.06, 0); g.add(rail); }
    const steps = Math.max(2, Math.round(len / 2.2));
    for (let i = 0; i <= steps; i++) { const p = a.clone().lerp(b, i / steps); if (p.y > 0.4) box(0.08, p.y - 0.05, 0.08, M(C.steelDark), p.x, (p.y - 0.05) / 2, p.z); }
  }
  // ── Estaciones ──
  tina(1, -15, 4, 3.2, 2.4);
  conveyor(-13.4, 4, 1.4, -9.2, 4, 1.6, 1.4);
  box(2.2, 1.6, 1.8, M(C.steel), -8, 1.3, 4); legs(-8, 4, 2.2, 1.8, 0.5);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.7, 20), M(C.steelDark)); drum.rotation.x = Math.PI / 2; drum.position.set(-8, 2.25, 4); scene.add(drum);
  conveyor(-6.9, 4, 1.6, -6.2, 4, 1.35, 0.8);
  tina(2, -5.2, 4, 1.8, 1.6);
  conveyor(-4.2, 4, 1.35, -0.4, 4, 2.6, 0.7);
  box(1.8, 2.8, 1.6, M(C.black, {metalness: 0.2}), 0.8, 1.4, 4); box(1.82, 0.18, 1.62, M(C.orange, {metalness: 0.1}), 0.8, 2.3, 4);
  conveyor(1.7, 4, 2.4, 6.2, 3.2, 1.5, 0.7);
  box(2.4, 0.5, 3.4, M(C.steel), 7.5, 1.2, 2.2); legs(7.5, 2.2, 2.4, 3.4, 0.95);
  for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.2, 10), M(0x6b7178)); r.rotation.z = Math.PI / 2; r.position.set(7.5, 1.5, 0.75 + i * 0.36); scene.add(r); }
  for (let i = 0; i < 4; i++) { box(0.7, 1.3, 0.7, M(0xdfe3e7), 6.6 + (i % 2) * 1.8, 0.65, -1.1 - Math.floor(i / 2) * 1.1); box(0.25, 0.3, 0.25, M(C.orange), 6.6 + (i % 2) * 1.8, 1.45, -1.1 - Math.floor(i / 2) * 1.1); }
  conveyor(6.2, -2.4, 1.2, 4, -4, 1.4, 0.7);
  tina(3, 3.4, -4, 1.7, 1.5); tina(4, 1.4, -4, 1.7, 1.5);
  conveyor(0.4, -4, 1.4, -2.2, -4, 1.4, 0.7);
  tina(6, -3.1, -4, 1.7, 1.5); tina(5, -5.1, -4, 1.7, 1.5);
  conveyor(-6.1, -4, 1.4, -9.4, -4, 1.1, 0.8);
  box(3, 0.9, 1.6, M(C.steel), -11, 0.45, -4);
  for (let i = 0; i < 6; i++) box(0.7, 0.35, 0.5, M(0xc8a77a, {metalness: 0, roughness: 0.9}), -12.1 + (i % 3) * 0.75, 1.08 + Math.floor(i / 3) * 0.36, -4.1);
  // Cerezas en movimiento por la línea
  const path = new THREE.CatmullRomCurve3([[-15, 1.45, 4], [-13.4, 1.5, 4], [-9.2, 1.7, 4], [-8, 2.3, 4], [-6.4, 1.45, 4], [-5.2, 1.45, 4], [-4.2, 1.45, 4], [-0.4, 2.7, 4], [0.8, 2.95, 4], [1.7, 2.5, 4], [6.2, 1.6, 3.2], [7.5, 1.65, 2.2], [7.5, 1.6, 0.6], [7.2, 1.4, -1.6], [6.2, 1.3, -2.4], [4, 1.5, -4], [2.4, 1.45, -4], [-4, 1.45, -4], [-9.4, 1.2, -4], [-11, 1.0, -4]].map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'catmullrom', 0.1);
  const N = 90, cherries = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({color: 0x9b1027, roughness: 0.35, metalness: 0.1}), N);
  cherries.castShadow = true; scene.add(cherries);
  const dummy = new THREE.Object3D(), offs = Array.from({length: N}, (_, i) => i / N + Math.random() * 0.004);

  // Etiquetas numeradas
  const anchors = STATIONS.map(([n, name, x, z, tipo]) => {
    const y = {tina: 2.1, tinas2: 2.1, sortex: 3.6, kerian: 2.4, despa: 3.1, descoz: 2.2, envasado: 2.2, elev: 3.2}[tipo] || 2.4;
    const d = document.createElement('button'); d.type = 'button'; d.className = 'cg3d-tag'; d.dataset.n = n;
    d.innerHTML = `<i>${n}</i><span>${name}</span><em></em>`; d.onclick = () => onPick?.(n); labels.appendChild(d);
    return {n, el: d, v: new THREE.Vector3(x, y, z)};
  });

  function resize() { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 600 ? 54 : 40; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(el); resize();
  let visible = true, t0 = performance.now(), raf = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) loop(); }).observe(el);
  const tmp = new THREE.Vector3();
  function loop() {
    raf = 0; if (!visible || document.hidden || !el.isConnected) return;
    const t = (performance.now() - t0) / 1000;
    for (let i = 0; i < N; i++) { const u = (offs[i] + t * 0.018) % 1; path.getPointAt(u, tmp); dummy.position.set(tmp.x + Math.sin(i * 7.1) * 0.25, tmp.y + 0.08, tmp.z + Math.cos(i * 3.3) * 0.25); dummy.updateMatrix(); cherries.setMatrixAt(i, dummy.matrix); }
    cherries.instanceMatrix.needsUpdate = true;
    drum.rotation.y = t * 2;
    for (const k in tinaMeshes) { const r = tinaMeshes[k].ring; r.material.opacity = 1; r.scale.setScalar(1 + 0.04 * Math.sin(t * 3 + Number(k))); }
    controls.update(); renderer.render(scene, camera);
    const w = el.clientWidth, h = el.clientHeight;
    for (const a of anchors) { tmp.copy(a.v).project(camera); const hidden = tmp.z > 1; a.el.style.transform = `translate(-50%,-100%) translate(${(tmp.x * 0.5 + 0.5) * w}px,${(-tmp.y * 0.5 + 0.5) * h}px)`; a.el.style.visibility = hidden ? 'hidden' : 'visible'; }
    raf = requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !raf) loop(); });
  loop();
  return {
    /** estados: { [tina]: {estado:'ok'|'bad'|'idle', texto} } */
    update(estados = {}) {
      for (const [n, m] of Object.entries(tinaMeshes)) { const s = estados[n]?.estado || 'idle'; m.ring.material.color.setHex(s === 'ok' ? C.ok : s === 'bad' ? C.bad : C.idle); m.water.material.color.setHex(s === 'bad' ? 0xe58a8a : C.water); }
      for (const a of anchors) {
        const st = STATIONS.find((s) => s[0] === a.n), ts = [].concat(st[5] || []), es = ts.map((n) => estados[n]).filter(Boolean);
        const bad = es.some((e) => e.estado === 'bad'), ok = es.length && es.every((e) => e.estado === 'ok');
        a.el.classList.toggle('bad', bad); a.el.classList.toggle('ok', !bad && !!ok); a.el.classList.toggle('tina', ts.length > 0);
        a.el.querySelector('em').textContent = ts.length ? ts.map((n) => `T${n} ${estados[n] ? (estados[n].estado === 'ok' ? '✔' : estados[n].estado === 'bad' ? '✘' : '·') + ' ' + (estados[n].texto.split(' · ').pop()) : '—'}`).join('  ') : '';
      }
    },
    focus(n) { const st = STATIONS.find((s) => s[0] === n); if (!st) return; controls.target.set(st[2], 1, st[3]); },
    reset() { controls.target.set(-3.5, 0, 0); camera.position.set(-3.5, 20, 19); }
  };
}
