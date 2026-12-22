// Modelos usados solo para generar las imágenes del catálogo (npm run renders).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { V, Bag, Patch, mat, lines, rng } from '../src/three/kit.js';
import { createCurtain } from '../src/three/curtain.js';

const RX = [Math.PI / 2, 0, 0], RZ = [0, 0, Math.PI / 2];

export function chair(color = '#23272c') {
  const g = new THREE.Group(), b = new Bag();
  for (const x of [-1, 1]) {
    b.rod(V(x * 0.2, 0, 0.2), V(x * 0.19, 0.45, 0.17), 0.012, 8);
    b.rod(V(x * 0.2, 0, -0.22), V(x * 0.19, 0.45, -0.17), 0.012, 8);
    b.rod(V(x * 0.19, 0.45, -0.17), V(x * 0.18, 0.88, -0.24), 0.012, 8);
  }
  g.add(b.mesh(mat.dark()));
  b.add(new RoundedBoxGeometry(0.42, 0.035, 0.42, 3, 0.015), V(0, 0.46, 0));
  b.add(new RoundedBoxGeometry(0.4, 0.26, 0.025, 3, 0.012), V(0, 0.76, -0.22), [-0.16, 0, 0]);
  g.add(b.mesh(mat.paint(color)));
  return g;
}

export function table({ cloth = '#ffffff', r = 0.75, chairs = 6, chairColor = '#ffffff' } = {}) {
  const g = new THREE.Group();
  const folds = new Patch(lines(0, 1, 120), lines(0, 1, 10), (u, v, t) => {
    const a = u * Math.PI * 2, rr = r + 0.02 + v * 0.07 + v * 0.045 * Math.sin(a * 16);
    t.set(Math.cos(a) * rr, 0.75 - v * 0.68, Math.sin(a) * rr);
  }, mat.paint(cloth, { side: THREE.DoubleSide, roughness: 0.9 }));
  const b = new Bag();
  b.cyl(r + 0.022, 0.012, 0, 0.75, 0, null, 60);
  g.add(folds, b.mesh(mat.paint(cloth, { roughness: 0.9 })));
  for (let i = 0; i < chairs; i++) {
    const a = (i / chairs) * Math.PI * 2 + 0.3, c = chair(chairColor);
    c.position.set(Math.cos(a) * (r + 0.36), 0, Math.sin(a) * (r + 0.36));
    c.rotation.y = -a - Math.PI / 2;
    g.add(c);
  }
  return g;
}

/* ---------- Toldo de renta ---------- */
export function tent(W, L) {
  const g = new THREE.Group(), b = new Bag();
  const eave = 2.3, rise = W * 0.3;
  const skin = mat.tarp('#ffffff');
  // Techo de cuatro aguas: punta de pirámide en los cuadrados, cumbrera con dos puntas en los largos
  const ridge = (L - W) / 2, x = W / 2, z = L / 2;
  const face = (a, b, c, d) => g.add(new Patch(lines(0, 1, 40), lines(0, 1, 14), (u, v, t) => {
    const px = a[0] + (b[0] - a[0]) * u, pz = a[1] + (b[1] - a[1]) * u, qx = c[0] + (d[0] - c[0]) * u, qz = c[1] + (d[1] - c[1]) * u;
    const sag = c[1] === d[1] ? 0 : 0.16 * Math.sin(u * Math.PI) * v;
    t.set(px + (qx - px) * v, eave + rise * v ** 1.1 - sag, pz + (qz - pz) * v);
  }, skin, { uv: (u, v) => [u * L * 25, v * W * 12] }));
  const r0 = [0, -ridge], r1 = [0, ridge];
  face([x, z], [x, -z], r1, r0); face([-x, -z], [-x, z], r0, r1);
  face([-x, z], [x, z], r1, r1); face([x, -z], [-x, -z], r0, r0);
  // Faldón recto con costura
  const wall = (w, h, y, m) => new Patch(lines(-w / 2, w / 2, 30), lines(0, 1, 2), (u, v, t) => t.set(u, y - v * h, 0.006 * Math.sin(u * 9)), m);
  for (const s of [-1, 1]) {
    for (const [w, h, y, m, o] of [[W, 0.27, eave + 0.01, skin, 0.012], [W, 0.02, eave - 0.025, mat.tarp('#d9dcdf'), 0.022]]) { const p = wall(w, h, y, m); p.position.z = s * (z + o); g.add(p); }
    for (const [w, h, y, m, o] of [[L, 0.27, eave + 0.01, skin, 0.012], [L, 0.02, eave - 0.025, mat.tarp('#d9dcdf'), 0.022]]) { const p = wall(w, h, y, m); p.rotation.y = Math.PI / 2; p.position.x = s * (x + o); g.add(p); }
  }
  // Estructura
  const bays = Math.max(1, Math.round(L / W));
  const pz = lines(-L / 2 + 0.06, L / 2 - 0.06, bays);
  for (const z of pz) for (const s of [-1, 1]) {
    const x = s * (W / 2 - 0.06);
    b.rod(V(x, 0.02, z), V(x, eave - 0.02, z), 0.032, 16).box(0.24, 0.014, 0.24, x, 0.007, z);
    b.rod(V(x, eave - 0.55, z), V(x - s * 0.5, eave - 0.04, z), 0.016, 8);
  }
  for (const s of [-1, 1]) {
    b.rod(V(s * (W / 2 - 0.06), eave - 0.03, -L / 2), V(s * (W / 2 - 0.06), eave - 0.03, L / 2), 0.026, 12);
    b.rod(V(-W / 2, eave - 0.03, s * (L / 2 - 0.06)), V(W / 2, eave - 0.03, s * (L / 2 - 0.06)), 0.026, 12);
  }
  g.add(b.mesh(mat.steel()));
  // Piso en cuadros de 1 m: hace comparable el tamaño entre toldos
  const tiles = [new Bag(), new Bag()];
  for (let i = 0; i < W; i++) for (let j = 0; j < L; j++) tiles[(i + j) % 2].box(1, 0.02, 1, i - W / 2 + 0.5, -0.011, j - L / 2 + 0.5);
  g.add(tiles[0].mesh(mat.paint('#eceef0', { roughness: 0.9 }), { cast: false }), tiles[1].mesh(mat.paint('#d5d9dd', { roughness: 0.9 }), { cast: false }));
  const cols = 2, rows = Math.max(1, Math.round(L / 3));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const t = table({ r: 0.55, chairs: 5, cloth: (i + j) % 2 ? '#F5B800' : '#ffffff' });
    t.position.set((i - (cols - 1) / 2) * (W / 2.15), 0, (j - (rows - 1) / 2) * (L / rows) * 0.92);
    g.add(t);
  }
  return g;
}

/* ---------- Tráiler encortinado ---------- */
export function trailer() {
  const g = new THREE.Group(), b = new Bag();
  const L = 11, W = 2.5, deck = 1.25, H = 2.7, top = deck + H;
  const white = mat.paint('#f4f5f6', { roughness: 0.35, metalness: 0.1 });
  const alu = mat.steel({ color: '#dfe3e6' }), dark = mat.dark(), bolt = mat.bolt();
  // Chasis
  for (const s of [-1, 1]) {
    b.box(0.14, 0.02, L - 0.5, s * 0.48, deck - 0.14, 0).box(0.14, 0.02, L - 0.5, s * 0.48, deck - 0.48, 0).box(0.014, 0.34, L - 0.5, s * 0.48, deck - 0.31, 0);
  }
  for (let z = -L / 2 + 0.4; z < L / 2; z += 0.6) b.box(W - 0.1, 0.09, 0.05, 0, deck - 0.09, z);
  g.add(b.mesh(dark));
  b.box(W - 0.06, 0.05, L, 0, deck - 0.025, 0);
  g.add(b.mesh(mat.paint('#9a7b55', { roughness: 0.85 })));
  for (const s of [-1, 1]) b.box(0.05, 0.16, L, s * (W / 2 - 0.02), deck - 0.06, 0);
  // Riel superior, postes y puertas
  for (const s of [-1, 1]) {
    b.box(0.09, 0.17, L, s * (W / 2 - 0.05), top - 0.085, 0).box(0.03, 0.03, L, s * (W / 2 + 0.005), top - 0.17, 0);
    for (const z of [-L / 2 + 0.06, L / 2 - 0.06]) b.box(0.11, H, 0.12, s * (W / 2 - 0.055), deck + H / 2, z);
    for (const z of [-L / 6, L / 6]) b.box(0.05, H, 0.1, s * (W / 2 - 0.1), deck + H / 2, z);
  }
  for (let z = -L / 2 + 0.5; z < L / 2; z += 0.9) b.box(W - 0.2, 0.04, 0.04, 0, top - 0.05, z);
  g.add(b.mesh(alu));
  b.box(W - 0.1, H - 0.05, 0.05, 0, deck + H / 2, -L / 2 + 0.03);
  for (const s of [-1, 1]) b.box(W / 2 - 0.09, H - 0.14, 0.05, s * (W / 4 - 0.02), deck + H / 2, L / 2 - 0.03);
  g.add(b.mesh(white));
  for (const s of [-1, 1]) for (const k of [0.3, 0.8]) b.rod(V(s * k, deck + 0.08, L / 2 + 0.03), V(s * k, top - 0.08, L / 2 + 0.03), 0.016, 10);
  g.add(b.mesh(bolt));
  // Techo de lona
  g.add(new Patch(lines(-W / 2, W / 2, 24), lines(-L / 2, L / 2, 90), (x, z, t) => t.set(x, top + 0.012 + 0.03 * Math.cos((x / W) * Math.PI) * (1 + 0.4 * Math.sin(z * 7)), z), mat.tarp('#f7f7f5')));
  // Cortinas: extendida en un tramo y plegada en el otro, como al cargar
  const color = '#F5B800', open = 0.4;
  const y0 = deck - 0.2, y1 = top - 0.16;
  for (const s of [-1, 1]) {
    const zEnd = s > 0 ? L / 2 - 0.16 - (L - 0.3) * open : L / 2 - 0.16, zStart = -L / 2 + 0.16;
    const fold = s > 0 ? 0.85 : 0, flat = zEnd - fold;
    const path = (u) => {
      const z = zStart + u * (zEnd - zStart);
      const k = fold ? Math.max(0, (z - flat) / fold) : 0;
      return [z, k > 0 ? Math.min(1, k * 6) * 0.13 * Math.sin(k * Math.PI * 2 * 6.5) : 0.008 * Math.sin(z * 5)];
    };
    g.add(new Patch(lines(0, 1, 420), lines(y0, y1, 12), (u, y, t) => {
      const [z, o] = path(u);
      t.set(s * (W / 2 + 0.035 + Math.max(0, o * 0.5 + 0.065 * (Math.abs(o) > 0.01 ? 1 : 0))), y, z + (Math.abs(o) > 0.01 ? 0.02 * Math.cos(z * 60) : 0));
    }, mat.tarp(color), { uv: (u, y) => [u * 200, y * 25] }));
    // Franja soldada, correas y tensores
    const x = s * (W / 2 + 0.052);
    for (let z = zStart + 0.3; z < flat - 0.1; z += 0.62) {
      b.box(0.006, y1 - y0 + 0.02, 0.05, x, (y0 + y1) / 2, z);
      b.box(0.006, 0.3, 0.045, x + s * 0.012, y0 - 0.02, z, [0, 0, s * 0.03]);
    }
    if (fold) for (let i = 0; i < 6; i++) b.box(0.006, 0.34, 0.03, x + s * 0.075, y0 + 0.1, flat + 0.08 + i * 0.135);
    g.add(b.mesh(mat.dark({ roughness: 0.8, metalness: 0 })));
    for (let z = zStart + 0.3; z < flat - 0.1; z += 0.62) {
      b.box(0.03, 0.1, 0.07, x + s * 0.02, y0 + 0.17, z).cyl(0.017, 0.085, x + s * 0.04, y0 + 0.2, z, RX, 14).box(0.014, 0.15, 0.03, x + s * 0.045, y0 + 0.23, z, [0, 0, s * 0.16]);
      b.box(0.02, 0.05, 0.06, x + s * 0.004, y0 - 0.17, z);
    }
    // Carretillas del riel
    for (let z = zStart + 0.2; z < zEnd; z += z > flat ? 0.14 : 0.62) b.cyl(0.03, 0.025, x + s * 0.005, top - 0.13, z, RZ, 18).box(0.012, 0.1, 0.035, x + s * 0.012, top - 0.17, z);
    b.cyl(0.03, y1 - y0 + 0.12, s * (W / 2 + 0.05), (y0 + y1) / 2, zStart, null, 16).cyl(0.03, y1 - y0 + 0.12, s * (W / 2 + 0.05), (y0 + y1) / 2, zEnd, null, 16);
    g.add(b.mesh(bolt));
    // Reflejante rojo y blanco
    const rb = new Bag();
    for (let i = 0, z = -L / 2 + 0.1; z < L / 2 - 0.1; z += 0.3, i++) (i % 2 ? b : rb).box(0.004, 0.055, 0.3, s * (W / 2 + 0.008), deck - 0.06, z + 0.15);
    g.add(b.mesh(white), rb.mesh(mat.paint('#D32F2F')));
  }
  // Carga
  const wood = mat.paint('#c49a62', { roughness: 0.9 }), r = rng(5);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
    const z = L / 2 - 0.95 - i * 1.25, x = s * 0.58, h = 1.15 + r() * 0.75;
    for (const dx of [-0.45, 0, 0.45]) b.box(0.1, 0.1, 1.0, x + dx, deck + 0.05, z);
    b.box(1.05, 0.03, 1.05, x, deck + 0.115, z);
    g.add(b.mesh(wood));
    const box = new Bag(), n = 3;
    for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) for (let k = 0; k < n; k++) box.add(new RoundedBoxGeometry(0.49, h / n - 0.012, 0.49, 2, 0.012), V(x + (a - 0.5) * 0.5, deck + 0.13 + (k + 0.5) * (h / n), z + (c - 0.5) * 0.5));
    g.add(box.mesh(mat.paint(i % 3 === 1 ? '#e9e4da' : '#cba878', { roughness: 0.95 })));
  }
  // Ruedas
  for (const z of [L / 2 - 2.6, L / 2 - 1.35]) {
    b.cyl(0.07, 2.1, 0, 0.52, z, RZ, 16);
    for (const s of [-1, 1]) for (const o of [1.08, 0.77]) {
      const tire = new THREE.LatheGeometry([[0.29, -0.13], [0.44, -0.145], [0.505, -0.12], [0.52, -0.06], [0.52, 0.06], [0.505, 0.12], [0.44, 0.145], [0.29, 0.13]].map((p) => new THREE.Vector2(...p)), 48);
      b.add(tire, V(s * o, 0.52, z), RZ);
    }
    for (const s of [-1, 1]) b.box(0.62, 0.02, 1.15, s * 0.93, 1.08, z);
  }
  for (const s of [-1, 1]) b.box(0.6, 0.6, 0.015, s * 0.93, 0.62, L / 2 - 0.62);
  g.add(b.mesh(mat.dark({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide })));
  for (const z of [L / 2 - 2.6, L / 2 - 1.35]) for (const s of [-1, 1]) {
    b.cyl(0.295, 0.2, s * 1.03, 0.52, z, RZ, 40);
    b.cyl(0.11, 0.12, s * 1.18, 0.52, z, RZ, 24);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; b.cyl(0.018, 0.05, s * 1.145, 0.52 + Math.cos(a) * 0.18, z + Math.sin(a) * 0.18, RZ, 6); }
  }
  // Patines y defensa
  for (const s of [-1, 1]) b.box(0.12, 0.85, 0.12, s * 0.75, 0.7, -L / 2 + 2.1).box(0.09, 0.4, 0.09, s * 0.75, 0.25, -L / 2 + 2.1).box(0.26, 0.03, 0.26, s * 0.75, 0.035, -L / 2 + 2.1);
  b.box(W - 0.2, 0.12, 0.08, 0, 0.55, L / 2 - 0.06).box(W - 0.06, 0.22, 0.05, 0, deck - 0.16, L / 2 - 0.02);
  for (const s of [-1, 1]) b.box(0.08, 0.5, 0.08, s * 0.6, 0.8, L / 2 - 0.08);
  g.add(b.mesh(alu));
  for (const s of [-1, 1]) for (const o of [0, 0.16]) b.cyl(0.06, 0.03, s * (1.05 - o), deck - 0.17, L / 2 + 0.015, RX, 24);
  g.add(b.mesh(mat.paint('#c4151b', { emissive: '#7a0a0e', roughness: 0.2 })));
  return g;
}

/* ---------- Terraza con cortinas ---------- */
export function terrace() {
  const g = new THREE.Group(), b = new Bag();
  const H = 2.75, bay = 3.1, D = 3.2;
  // Piso de tablones
  const planks = [new Bag(), new Bag(), new Bag()];
  for (let i = 0; i < 26; i++) planks[(i * 7) % 3].box(bay * 2 + 0.5, 0.04, 0.142, 0, -0.02, -D + 0.05 + i * 0.147);
  ['#b98a5a', '#ad7f50', '#c29566'].forEach((c, i) => g.add(planks[i].mesh(mat.paint(c, { roughness: 0.8 }))));
  // Muro
  b.box(bay * 2 + 0.5, H + 0.35, 0.16, 0, (H + 0.35) / 2, -D - 0.02);
  g.add(b.mesh(mat.paint('#e4ddcf', { roughness: 0.95 })));
  b.box(1.0, 2.15, 0.06, -1.6, 1.08, -D + 0.08);
  g.add(b.mesh(mat.dark()));
  // Estructura
  for (const x of [-bay, 0, bay]) {
    b.box(0.11, H, 0.11, x, H / 2, 0).box(0.22, 0.015, 0.22, x, 0.008, 0);
    b.box(0.08, 0.14, D, x, H + 0.05, -D / 2);
  }
  b.box(bay * 2 + 0.11, 0.16, 0.11, 0, H + 0.05, 0);
  for (let z = -D + 0.35; z < -0.1; z += 0.55) b.box(bay * 2 + 0.1, 0.06, 0.05, 0, H + 0.14, z);
  g.add(b.mesh(mat.dark({ roughness: 0.45 })));
  g.add(new Patch(lines(-bay - 0.25, bay + 0.25, 20), lines(-D, 0.35, 12), (x, z, t) => t.set(x, H + 0.2 - (z + D) * 0.03, z), mat.tarp('#ffffff')));
  const c1 = createCurtain({ width: bay - 0.2, height: H - 0.12, color: '#D32F2F', window: { side: 0.3, top: 0.42, bottom: 0.95 } });
  const c2 = createCurtain({ width: bay - 0.2, height: H - 0.12, color: '#D32F2F', window: { side: 0.3, top: 0.42, bottom: 0.95 } });
  c1.root.position.set(bay / 2, 0, 0.1); c2.root.position.set(-bay / 2, 0, 0.1);
  g.add(c1.root, c2.root);
  // Mobiliario
  const t = new THREE.Group();
  b.cyl(0.5, 0.035, 0, 0.74, 0, null, 48);
  t.add(b.mesh(mat.paint('#c29566')));
  b.cyl(0.035, 0.72, 0, 0.37, 0, null, 16).cyl(0.26, 0.02, 0, 0.012, 0, null, 32);
  t.add(b.mesh(mat.dark()));
  for (const a of [0.4, 2.3, 4.2]) { const c = chair('#F5B800'); c.position.set(Math.cos(a) * 0.82, 0, Math.sin(a) * 0.82); c.rotation.y = -a - Math.PI / 2; t.add(c); }
  t.position.set(-1.5, 0, -1.4);
  const t2 = t.clone(); t2.position.set(1.2, 0, -1.25); t2.rotation.y = 1;
  g.add(t, t2);
  return { root: g, pose() { c1.set({ down: 1, straps: 1 }); c2.set({ down: 0.46, straps: 0 }); } };
}

