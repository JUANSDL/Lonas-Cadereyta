// Cortina exterior enrollable: lona impermeable con ventana de PVC cristal.
import * as THREE from 'three';
import { V, Bag, Patch, mat, lines } from './kit.js';

/** El paño cuelga en el plano XY, centrado en x = 0, con el borde superior en y = height + base. */
export function createCurtain({ width: W = 2.8, height: H = 2.4, color = '#D32F2F', base = 0.05, window: win = {} } = {}) {
  const root = new THREE.Group();
  const topY = H + base;
  const w = { side: 0.28, top: 0.38, bottom: 0.92, ...win };
  const x0 = -W / 2 + w.side, x1 = W / 2 - w.side, y0 = topY - H + w.bottom, y1 = topY - w.top;

  // Plano de corte: lo que ya está enrollado no se dibuja.
  const clip = new THREE.Plane(V(0, 1, 0), 0);
  const o = { clippingPlanes: [clip], clipShadows: true };
  const lona = mat.tarp(color, o);
  const seam = mat.tarp(new THREE.Color(color).multiplyScalar(0.68), o);
  const glass = mat.glass(o);

  const wave = (off) => (x, y, t) => {
    const free = Math.sin(Math.PI * Math.min(1, (topY - y) / H));
    t.set(x, y, off + free * (0.018 * Math.sin(x * 5.2 + 0.6) + 0.008 * Math.sin(y * 7 + x * 2)));
  };
  const uv = (x, y) => [x * 30, y * 30];
  const xs = [...lines(-W / 2, x0, 5), ...lines(x0, x1, 26).slice(1), ...lines(x1, W / 2, 5).slice(1)];
  const ys = [...lines(topY - H, y0, 10), ...lines(y0, y1, 14).slice(1), ...lines(y1, topY, 5).slice(1)];
  const inside = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
  root.add(new Patch(xs, ys, wave(0), lona, { uv, skip: inside }));
  const pane = new Patch(lines(x0, x1, 26), lines(y0, y1, 14), wave(0), glass);
  pane.castShadow = false;
  pane.renderOrder = 3;
  root.add(pane);

  // Refuerzos soldados: marco de la ventana y dobladillos
  const strip = (xa, xb, ya, yb, off = 0.006) => {
    const nx = Math.max(2, Math.round((xb - xa) * 10)), ny = Math.max(2, Math.round((yb - ya) * 8));
    for (const s of [1, -1]) root.add(new Patch(lines(xa, xb, nx), lines(ya, yb, ny), wave(off * s), seam, { uv }));
  };
  const m = 0.045;
  strip(x0 - m, x1 + m, y1 - 0.01, y1 + m);
  strip(x0 - m, x1 + m, y0 - m, y0 + 0.01);
  strip(x0 - m, x0 + 0.01, y0, y1);
  strip(x1 - 0.01, x1 + m, y0, y1);
  strip(-W / 2, -W / 2 + 0.05, topY - H, topY);
  strip(W / 2 - 0.05, W / 2, topY - H, topY);
  strip(-W / 2, W / 2, topY - 0.07, topY);

  // Rollo inferior con su tubo
  const roll = new THREE.Group();
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, W, 32), mat.tarp(color));
  drum.rotation.z = Math.PI / 2;
  drum.castShadow = drum.receiveShadow = true;
  const b = new Bag();
  b.cyl(0.024, W + 0.14, 0, 0, 0, [0, 0, Math.PI / 2], 16);
  const pole = b.mesh(mat.steel());
  roll.add(drum, pole);
  root.add(roll);
  // Espiral en las puntas del rollo
  const spiral = new THREE.Group();
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2 * 4, r = 0.3 + (0.68 * i) / 90;
      pts.push(V(s * (W / 2 + 0.001), Math.cos(a) * r, Math.sin(a) * r));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.4) }));
    spiral.add(line);
  }
  roll.add(spiral);

  // Correas con hebilla
  const straps = new THREE.Group();
  for (const x of [-W / 2 + 0.16, W / 2 - 0.16]) {
    b.box(0.035, 0.34, 0.004, x, topY - H + 0.13, 0.04);
    straps.add(b.mesh(mat.dark({ roughness: 0.85 })));
    b.box(0.055, 0.045, 0.014, x, topY - H + 0.2, 0.045).cyl(0.02, 0.01, x, 0.01, 0.04, null, 16);
    straps.add(b.mesh(mat.bolt()));
  }
  root.add(straps);

  // Tubo superior del paño
  b.cyl(0.02, W, 0, topY - 0.005, 0, [0, 0, Math.PI / 2], 14);
  root.add(b.mesh(mat.steel()));

  const normal = V(0, 1, 0), point = V(0, 0, 0);
  /** down: 0 = enrollada, 1 = extendida. */
  function set({ down = 1, straps: s = 1 } = {}) {
    const y = topY - Math.max(0.12, down * H);
    const hidden = Math.max(0, y - (topY - H));
    const r = Math.sqrt(0.03 ** 2 + hidden * 0.0042);
    roll.position.set(0, y, 0);
    drum.scale.set(r, 1, r);
    spiral.scale.set(1, r, r);
    straps.visible = s > 0.02;
    straps.scale.y = Math.max(0.01, s);
    root.updateWorldMatrix(true, false);
    clip.setFromNormalAndCoplanarPoint(normal, root.localToWorld(point.set(0, y, 0)));
  }
  set();
  return { root, set };
}
