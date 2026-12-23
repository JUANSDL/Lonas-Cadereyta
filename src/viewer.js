// Visor interactivo: escenario, controles de cámara y línea de tiempo de armado.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { V, setupRenderer, setupLights, mat, scaleUV } from './three/kit.js';
import { createShade } from './three/shade.js';

/** Etapas y pasos. "from" es el momento (0..1) en que empieza cada paso dentro de su etapa. */
const STAGES = [
  {
    name: 'Estructura metálica rolada', seconds: 11,
    steps: [
      [0, 'Rolamos el tubo hasta formar el arco'],
      [0.27, 'Fijamos dados y placas de anclaje'],
      [0.42, 'Levantamos los postes'],
      [0.6, 'Montamos las armaduras curvas, con ganchos y tornillos ya soldados'],
      [0.82, 'Unimos todo con largueros'],
    ],
  },
  {
    name: 'Malla sombra y tensado', seconds: 10,
    steps: [
      [0, 'Desenrollamos la malla por encima de los arcos'],
      [0.42, 'Colocamos la bastilla sobre los tornillos soldados, uno cada 50 cm'],
      [0.61, 'Enganchamos el cable de acero inoxidable en las cuatro esquinas'],
      [0.81, 'Tensamos hasta quitar las arrugas'],
    ],
  },
  {
    name: 'Cortina exterior con ventana', seconds: 7,
    steps: [
      [0, 'Colocamos el tubo superior'],
      [0.18, 'Bajamos las cortinas con ventana de PVC cristal'],
      [0.86, 'Fijamos las correas de abajo'],
    ],
  },
];

const $ = (s) => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function start() {
  const box = $('#viewer');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  setupRenderer(renderer);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const phone = matchMedia('(max-width: 640px)').matches;

  const scene = new THREE.Scene();
  setupLights(scene, renderer, { size: 8.5, shadowMap: phone ? 1024 : 2048, sun: V(7, 12, 6) });

  // Piso de concreto que se desvanece hacia el fondo de la sección
  const floor = new THREE.Mesh(scaleUV(new THREE.CircleGeometry(9.5, 72), 9, 9), mat.concrete({ transparent: true, color: '#dfe5ee' }));
  {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 50, 128, 128, 126);
    r.addColorStop(0, '#fff'); r.addColorStop(1, '#000');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.repeat.set(1 / 9, 1 / 9);
    floor.material.alphaMap = t;
  }
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.renderOrder = -1;
  scene.add(floor);

  const shade = createShade();
  scene.add(shade.root);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, {
    enableDamping: true, dampingFactor: 0.08, enablePan: false, maxPolarAngle: 1.52, minPolarAngle: 0.25,
    autoRotateSpeed: 1.3, rotateSpeed: 0.7,
    // La rueda desplaza la página; solo acerca el modelo después de hacer clic en él.
    enableZoom: matchMedia('(pointer: coarse)').matches,
  });
  const el = renderer.domElement;
  el.setAttribute('aria-label', 'Modelo 3D. Arrastra para girarlo.');
  el.setAttribute('role', 'img');
  el.addEventListener('pointerdown', () => { controls.enableZoom = true; });
  el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') controls.enableZoom = false; });
  el.style.touchAction = 'pan-y';

  /* --- Estado --- */
  const s = { stage: 0, t: 0, playing: !reduced, e: 0, eTarget: 0, dirty: true, visible: true };
  let base = 20; // distancia de cámara que encuadra el modelo

  const frame = (e) => ({ y: 1.55 + e * 1.4, d: base * (1 + e * 0.4) });
  function placeCamera() {
    const { y, d } = frame(s.e);
    controls.target.set(0, y, 0);
    camera.position.copy(controls.target).add(V(0.72, 0.34, 0.82).normalize().multiplyScalar(d));
    controls.update();
  }
  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const next = Math.max(17.5, 24.5 / camera.aspect);
    const k = next / base;
    base = next;
    controls.minDistance = 5; controls.maxDistance = base * 1.8;
    camera.position.sub(controls.target).multiplyScalar(k).add(controls.target);
    s.dirty = true;
  }

  /* --- Etiquetas del despiece --- */
  const tags = shade.labels.map((l) => {
    const n = document.createElement('div');
    n.className = 'tag';
    n.innerHTML = `<span>${l.text}</span>`;
    n.style.opacity = 0;
    $('#tags').append(n);
    return { ...l, n };
  });
  function drawTags() {
    const w = box.clientWidth, h = box.clientHeight, show = s.e > 0.75, used = [], narrow = w < 640;
    for (const l of tags) {
      // En pantallas angostas solo se rotulan las piezas de la etapa elegida
      const on = show && (narrow ? l.stage === s.stage + 1 : l.stage <= s.stage + 1);
      l.n.style.opacity = on ? 1 : 0;
      if (!on) continue;
      const p = l.at(s.e).project(camera);
      const half = (l.w ??= l.n.firstChild.offsetWidth) / 2;
      const x = (p.x * 0.5 + 0.5) * w, y = (-p.y * 0.5 + 0.5) * h;
      const shift = Math.max(half + 4 - x, 0) + Math.min(w - half - 4 - x, 0);
      // Sin encimar: si choca con otra etiqueta, sube
      let lift = 0;
      const hit = () => used.some((u) => Math.abs(u.x - x - shift) < u.half + half + 4 && Math.abs(u.y - (y - lift)) < 28);
      while (hit() && lift < 120) lift += 6;
      used.push({ x: x + shift, y: y - lift, half });
      l.n.style.transform = `translate(${x}px, ${y}px)`;
      l.n.style.setProperty('--lift', `${lift}px`);
      l.n.firstChild.style.marginLeft = `${shift}px`;
    }
  }

  /* --- Lista de etapas --- */
  const list = $('#stages');
  list.innerHTML = STAGES.map((st, i) => `
    <li class="rounded-lg border-2 border-humo bg-white data-on:border-lona" data-stage="${i}">
      <button class="flex w-full items-center gap-3.5 p-3.5 text-left" aria-expanded="false">
        <span class="grid size-10 shrink-0 place-items-center rounded-full bg-lona font-display text-2xl font-extrabold leading-none">${i + 1}</span>
        <span class="text-lg font-bold leading-tight">${st.name}</span>
      </button>
      <div hidden class="px-3.5 pb-4">
        <ul>${st.steps.map(([, t], k) => `<li><button data-step="${k}" class="flex min-h-11 w-full items-center gap-3 border-l-4 border-humo py-1.5 pl-6 pr-2 text-left leading-snug text-gris hover:text-carbon aria-[current]:border-rojo aria-[current]:font-bold aria-[current]:text-carbon">${t}</button></li>`).join('')}</ul>
        <button data-replay class="mt-3 min-h-11 font-bold underline decoration-lona decoration-[3px] underline-offset-4">Repetir animación</button>
      </div>
    </li>`).join('');
  const items = [...list.children];
  let shownStep = '';
  function drawSteps() {
    let k = 0;
    STAGES[s.stage].steps.forEach(([from], i) => { if (s.t >= from) k = i; });
    const key = `${s.stage}/${k}`;
    if (key === shownStep) return;
    shownStep = key;
    items.forEach((li, i) => {
      const on = i === s.stage;
      li.toggleAttribute('data-on', on);
      li.firstElementChild.setAttribute('aria-expanded', on);
      li.lastElementChild.hidden = !on;
      li.querySelectorAll('[data-step]').forEach((b, j) => (on && j === k ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    });
  }
  function go(stage, t = 0) {
    explode(false);
    s.stage = stage;
    s.t = reduced ? (STAGES[stage].steps.find(([f]) => f > t)?.[0] ?? 1) : t;
    s.playing = !reduced;
    s.dirty = true;
    shade.setStage(stage + 1, s.t);
    drawSteps();
  }
  list.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const i = Number(b.closest('[data-stage]').dataset.stage);
    go(i, b.dataset.step ? STAGES[i].steps[b.dataset.step][0] : 0);
  });

  /* --- Botones --- */
  const bA = $('#v-assembled'), bE = $('#v-explode'), bR = $('#v-rotate');
  function explode(on) {
    s.eTarget = on ? 1 : 0;
    if (on && s.t < 1) { s.t = 1; s.playing = false; shade.setStage(s.stage + 1, 1); drawSteps(); }
    bA.setAttribute('aria-pressed', !on);
    bE.setAttribute('aria-pressed', on);
    s.dirty = true;
  }
  bA.addEventListener('click', () => {
    explode(false);
    if (s.t < 1) { s.t = 1; s.playing = false; shade.setStage(s.stage + 1, 1); drawSteps(); }
  });
  bE.addEventListener('click', () => explode(true));
  bR.addEventListener('click', () => {
    controls.autoRotate = !controls.autoRotate;
    bR.setAttribute('aria-pressed', controls.autoRotate);
    s.dirty = true;
  });
  $('#zoom').addEventListener('click', (e) => {
    const z = e.target.closest('[data-zoom]')?.dataset.zoom;
    if (!z) return;
    const d = camera.position.clone().sub(controls.target);
    d.setLength(THREE.MathUtils.clamp(d.length() * (z === 'in' ? 0.82 : 1.22), controls.minDistance, controls.maxDistance));
    camera.position.copy(controls.target).add(d);
    s.dirty = true;
  });

  /* --- Ciclo: dibuja solo cuando algo cambia y el visor está a la vista --- */
  controls.addEventListener('change', () => { s.dirty = true; });
  const clock = { last: 0 };
  function tick(now) {
    if (!s.visible || document.hidden) { running = false; return; }
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - clock.last) / 1000 || 0.016);
    clock.last = now;
    if (s.playing) {
      s.t = Math.min(1, s.t + dt / STAGES[s.stage].seconds);
      shade.setStage(s.stage + 1, s.t);
      drawSteps();
      if (s.t >= 1) s.playing = false;
      s.dirty = true;
    }
    if (Math.abs(s.eTarget - s.e) > 0.0005) {
      const before = frame(s.e);
      s.e = reduced ? s.eTarget : s.e + (s.eTarget - s.e) * (1 - Math.exp(-dt * 5));
      if (Math.abs(s.eTarget - s.e) < 0.002) s.e = s.eTarget;
      const after = frame(s.e), off = camera.position.clone().sub(controls.target).multiplyScalar(after.d / before.d);
      controls.target.y += after.y - before.y;
      camera.position.copy(controls.target).add(off);
      shade.setExplode(s.e);
      s.dirty = true;
    }
    controls.update(dt);
    if (s.dirty) {
      s.dirty = false;
      renderer.render(scene, camera);
      drawTags();
    }
  }
  let running = false;
  const run = () => { if (!running && s.visible && !document.hidden) { running = true; clock.last = performance.now(); requestAnimationFrame(tick); } };
  new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; run(); }).observe(box);
  document.addEventListener('visibilitychange', run);

  box.prepend(el);
  resize();
  placeCamera();
  new ResizeObserver(resize).observe(box);
  shade.setStage(1, 1);
  renderer.render(scene, camera); // compila materiales antes de mostrar
  shade.setStage(1, reduced ? 1 : 0);
  if (reduced) s.t = 1;
  drawSteps();

  $('#viewer-poster').remove();
  $('#viewer-status').remove();
  $('#zoom').hidden = false;
  [bA, bE, bR].forEach((b) => (b.disabled = false));
  run();
}
