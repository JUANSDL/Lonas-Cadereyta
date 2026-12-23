// Malla sombra con estructura rolada + cortina exterior con ventana.
// createShade() devuelve { root, setStage(stage, t), setExplode(e), labels }.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { V, Bag, Patch, mat, span, lines, tube, scaleUV, clamp01 } from './kit.js';
import { createCurtain } from './curtain.js';

export const DIM = { width: 6, length: 9, height: 2.6, rise: 1.3 };

export function createShade({ meshColor = '#F5B800', curtainColor = '#D32F2F', curtains = true } = {}) {
  const { width: W, length: L, height: H, rise } = DIM;
  const root = new THREE.Group();
  const steel = mat.steel(), bolt = mat.bolt();

  /* --- Curva rolada --- */
  const arc = (rs) => {
    const R = (W * W / 4 + rs * rs) / (2 * rs);
    return { R, cy: H + rs - R, half: Math.asin(W / 2 / R) };
  };
  const top = arc(rise), low = arc(rise - 0.42);
  const on = (a, u, off = 0, z = 0) => {
    const th = u * a.half;
    return V(Math.sin(th) * (a.R + off), a.cy + Math.cos(th) * (a.R + off), z);
  };

  const zs = [-L / 2, -L / 6, L / 6, L / 2];
  const T = 0.045;              // radio del tubo principal
  const PUR = 0.028;            // radio de largueros
  const SKIN = T + 0.01;        // la malla apoya directo sobre los arcos

  /* --- Dados de concreto, placas y anclas --- */
  const bases = [], posts = [], trusses = [], purlins = [];
  for (const z of zs) for (const sx of [-1, 1]) {
    const g = new THREE.Group();
    const dado = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.14, 0.46, 3, 0.02), mat.concrete());
    dado.position.y = 0.07; dado.castShadow = dado.receiveShadow = true;
    g.add(dado);
    const b = new Bag();
    b.box(0.28, 0.016, 0.28, 0, 0.148, 0);
    const tri = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.075, 0), new THREE.Vector2(0, 0.13)]);
    const gus = new THREE.ExtrudeGeometry(tri, { depth: 0.01, bevelEnabled: false });
    for (let i = 0; i < 4; i++) {
      const r = (i * Math.PI) / 2;
      b.add(gus, V(Math.cos(r) * 0.055, 0.156, -Math.sin(r) * 0.055), [0, r, 0]);
    }
    g.add(b.mesh(steel));
    for (const bx of [-1, 1]) for (const bz of [-1, 1]) {
      const x = bx * 0.105, zz = bz * 0.105;
      b.cyl(0.009, 0.07, x, 0.185, zz, null, 10);
      b.cyl(0.019, 0.016, x, 0.166, zz, null, 6);
      b.cyl(0.024, 0.004, x, 0.158, zz, null, 16);
    }
    g.add(b.mesh(bolt));
    g.position.set((sx * W) / 2, 0, z);
    root.add(g);
    bases.push(g);

    /* Poste con placa superior atornillada */
    const p = new THREE.Group();
    b.rod(V(0, 0.156, 0), V(0, H - 0.075, 0), 0.055, 24);
    b.cyl(0.11, 0.014, 0, H - 0.075, 0, null, 28);
    p.add(b.mesh(steel));
    for (let i = 0; i < 4; i++) {
      const r = Math.PI / 4 + (i * Math.PI) / 2;
      b.cyl(0.015, 0.05, Math.cos(r) * 0.082, H - 0.066, Math.sin(r) * 0.082, null, 6);
    }
    p.add(b.mesh(bolt));
    p.position.copy(g.position);
    root.add(p);
    posts.push(p);
  }

  /* --- Armaduras roladas: dos cuerdas curvas unidas por celosía --- */
  for (const z of zs) {
    const g = new THREE.Group();
    const b = new Bag();
    const N = 48;
    b.add(tube(lines(-1, 1, N).map((u) => on(top, u)), T, { seg: 72, radial: 16 }));
    b.add(tube(lines(-0.985, 0.985, N).map((u) => on(low, u)), T * 0.8, { seg: 72, radial: 14 }));
    const n = 18, us = lines(-0.9, 0.9, n);
    for (let i = 0; i < n; i++) {
      const a = i % 2 ? on(top, us[i]) : on(low, us[i]);
      const c = i % 2 ? on(low, us[i + 1]) : on(top, us[i + 1]);
      b.rod(a, c, 0.016, 8);
    }
    for (const sx of [-1, 1]) {
      b.cyl(0.11, 0.014, (sx * W) / 2, H - 0.058, 0, null, 28);
      b.cyl(0.05, 0.075, (sx * W) / 2, H - 0.02, 0, null, 20);
    }
    g.add(b.mesh(steel));
    g.position.z = z;
    root.add(g);
    trusses.push(g);
  }

  /* --- Largueros --- */
  const pus = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1];
  for (const u of pus) {
    const g = new THREE.Group(), b = new Bag();
    const p = on(top, u, T - PUR - 0.004);
    b.rod(V(0, 0, -L / 2), V(0, 0, L / 2), PUR, 14);
    g.add(b.mesh(steel));
    g.position.copy(p);
    root.add(g);
    purlins.push(g);
  }

  /* --- Malla: se desenrolla (roll) y se tensa (taut) --- */
  const skin = new THREE.Group();
  root.add(skin);
  const st = { roll: 1, taut: 1, cable: 1, lift: 0 }; // lift: bastilla todavía por encima de los tornillos
  const UM = 0.968, ZM = L / 2 + 0.012;
  // Entre arco y arco la orilla libre se curva hacia adentro por la tensión del cable.
  const waist = (z) => 1 - 0.06 * Math.abs(Math.sin(((z + L / 2) / (L / 3)) * Math.PI)) ** 0.9;
  const edge = (k) => Math.abs(2 * k - 1) ** 14; // 1 en las bastillas de los extremos, 0 en medio
  const surf = (off) => (u, s, t) => {
    const k = Math.min(s, st.roll);
    const z = -ZM + k * 2 * ZM;
    const corner = 1 - Math.abs(u / UM) ** 8 * Math.abs(2 * k - 1) ** 8; // las esquinas no se mueven
    const wrinkle = (1 - st.taut) * corner * (1 - edge(k)) * (0.05 + 0.045 * Math.sin(z * 4.1 + u * 3) + 0.035 * Math.sin(u * 13 - z * 1.7));
    const th = u * top.half * (1 + (waist(z) - 1) * st.taut * Math.abs(u) ** 3);
    const r = top.R + SKIN + off + wrinkle + st.lift * 0.14 * edge(k);
    t.set(Math.sin(th) * r, top.cy + Math.cos(th) * r, z);
  };
  const arcLen = top.half * 2 * top.R;
  const uv = (u, s) => [((u + 1) / 2) * arcLen * 5, s * L * 5];
  const cloth = mat.mesh(meshColor);
  const fabric = new Patch(lines(-UM, UM, 64), lines(0, 1, 90), surf(0), cloth, { uv });
  fabric.customDepthMaterial = mat.meshDepth();
  fabric.renderOrder = 2;
  const hemMat = mat.tarp(new THREE.Color(meshColor).multiplyScalar(0.72));
  const patches = [fabric];
  const e = 0.022;
  for (const s of [-1, 1]) {
    patches.push(new Patch(lines(s * UM, s * (UM - e), 2), lines(0, 1, 90), surf(0.004), hemMat, { uv }));
    const v0 = s < 0 ? 0 : 1 - e * 0.36, v1 = s < 0 ? e * 0.36 : 1;
    patches.push(new Patch(lines(-UM, UM, 64), lines(v0, v1, 2), surf(0.004), hemMat, { uv }));
  }
  for (const v of [1 / 3, 2 / 3]) patches.push(new Patch(lines(-UM, UM, 64), [v - 0.0025, v + 0.0025], surf(0.003), hemMat, { uv }));
  skin.add(...patches);

  // Rollo de malla que avanza sobre los largueros
  const roll = new Patch(lines(-UM, UM, 40), lines(0, 1, 14), (u, s, t) => {
    const r = 0.03 + 0.13 * Math.sqrt(1 - st.roll);
    const a = s * Math.PI * 2, th = u * top.half;
    const rr = top.R + SKIN + r + Math.sin(a) * r + st.lift * 0.14 * edge(st.roll);
    t.set(Math.sin(th) * rr, top.cy + Math.cos(th) * rr, -ZM + st.roll * 2 * ZM + Math.cos(a) * r);
  }, mat.tarp(new THREE.Color(meshColor).multiplyScalar(0.9)));
  skin.add(roll);

  // Cable de acero inoxidable dentro de la bastilla, por las cuatro orillas
  const inox = new THREE.MeshStandardMaterial({ color: '#eef1f3', metalness: 1, roughness: 0.2, envMapIntensity: 1.6 });
  const at = surf(0.006), CR = 0.0085;
  const cables = [];
  for (const s of [-1, 1]) {
    const ring = (put) => (u, v, t) => {
      const a = v * Math.PI * 2;
      put(Math.min(u, st.cable), t);
      const th = Math.atan2(t.x, t.y - top.cy), n = Math.cos(a) * CR, m = Math.sin(a) * CR;
      return [th, n, m];
    };
    const side = ring((k, t) => at(s * UM, k, t)), end = ring((k, t) => at(-UM + k * 2 * UM, s < 0 ? 0 : 1, t));
    cables.push(
      new Patch(lines(0, 1, 120), lines(0, 1, 7), (u, v, t) => { const [th, n, m] = side(u, v, t); t.x += Math.sin(th) * n + Math.cos(th) * m; t.y += Math.cos(th) * n - Math.sin(th) * m; }, inox),
      new Patch(lines(0, 1, 90), lines(0, 1, 7), (u, v, t) => { const [th, n, m] = end(u, v, t); t.x += Math.sin(th) * n; t.y += Math.cos(th) * n; t.z += m; }, inox),
    );
  }
  skin.add(...cables);

  // Ganchos y tornillos van soldados a los arcos de los extremos: son parte de la estructura
  // y se montan con ella. La malla solo se coloca encima, con la bastilla sobre los tornillos.
  const loops = new THREE.Group(); // lazo del cable en cada gancho
  skin.add(loops);
  {
    const eyes = new Bag(), corner = V(0, 0, 0), p = V(0, 0, 0);
    const n = Math.round((UM * arcLen) / 0.5);
    for (const s of [0, 1]) {
      const b = new Bag(), z0 = s ? L / 2 : -L / 2;
      for (const sx of [-1, 1]) {
        at(sx * UM, s, corner);
        const z = corner.z, base = on(top, sx * 1.015, T, z), out = on(top, sx * 1.015, T + 0.1, z).sub(base).normalize();
        const tan = V(sx * out.y, -Math.abs(out.x), 0);
        const q = (o, a, dz = 0) => base.clone().addScaledVector(out, o).addScaledVector(tan, a).add(V(0, 0, dz));
        b.add(tube([q(-0.02, 0, -z0), q(0.05, 0, -z0), q(0.085, 0.012, -z0), q(0.1, 0.042, -z0), q(0.085, 0.072, -z0), q(0.055, 0.08, -z0)], 0.0085, { seg: 40, radial: 10 }));
        b.add(new THREE.CylinderGeometry(0.011, 0.021, 0.016, 16), q(0.004, 0, -z0), [0, 0, -Math.atan2(out.x, out.y)]);
        const eye = q(0.082, 0.035), side = V(0, 0, 0.018);
        eyes.add(tube([corner.clone().add(side), eye.clone().add(side), eye.clone().addScaledVector(tan, 0.02), eye.clone().sub(side), corner.clone().sub(side)], 0.006, { seg: 40, radial: 8 }));
      }
      // Tornillos cada 50 cm, con su cordón de soldadura al pie
      for (let i = 1; i < n; i++) {
        const u = -UM + (2 * UM * i) / n, th = u * top.half, rot = [0, 0, -th];
        at(u, s ? 1 - e * 0.18 : e * 0.18, p);
        const up = (o) => on(top, u, T + o, p.z - z0);
        b.add(new THREE.CylinderGeometry(0.009, 0.009, 0.09, 12), up(0.043), rot);
        b.add(new THREE.CylinderGeometry(0.01, 0.019, 0.012, 16), up(0.003), rot);
      }
      trusses[s ? 3 : 0].add(b.mesh(inox));
    }
    loops.add(eyes.mesh(inox));
  }

  /* --- Cortinas laterales con ventana --- */
  const curtain = new THREE.Group();
  root.add(curtain);
  const panels = [];
  if (curtains) {
    const X = W / 2 + 0.27, b = new Bag();
    b.rod(V(0, H - 0.12, -L / 2 - 0.05), V(0, H - 0.12, L / 2 + 0.05), 0.03, 16);
    for (const z of zs) {
      b.box(0.22, 0.03, 0.05, -0.12, H - 0.12, z);
      b.rod(V(-0.21, H - 0.3, z), V(-0.02, H - 0.14, z), 0.01, 8);
    }
    const rail = b.mesh(steel);
    curtain.add(rail);
    curtain.position.x = X;
    for (let i = 0; i < 3; i++) {
      const c = createCurtain({ width: L / 3 - 0.14, height: H - 0.19, color: curtainColor, base: 0.03 });
      c.root.rotation.y = Math.PI / 2;
      c.root.position.set(0, 0, (zs[i] + zs[i + 1]) / 2);
      curtain.add(c.root);
      panels.push(c);
    }
    curtain.userData.rail = rail;
  }

  /* --- Roladora: el tubo recto pasa entre tres rodillos y sale curvo --- */
  const bender = new THREE.Group();
  root.add(bender);
  const bend = { k: 0 };
  const barLen = 5.6, barY = 1.32;
  {
    const b = new Bag(), rollers = new Bag();
    b.box(1.5, 0.08, 0.6, 0, 0.04, 0);
    for (const s of [-1, 1]) b.box(1.15, 0.78, 0.035, 0, 0.7, s * 0.17).box(0.09, 0.6, 0.3, s * 0.45, 0.35, 0);
    b.box(0.34, 0.62, 0.035, 0, 1.35, 0.17).box(0.34, 0.62, 0.035, 0, 1.35, -0.17);
    b.box(0.3, 0.42, 0.26, 0.62, 0.3, 0.3);
    bender.add(b.mesh(mat.paint('#D32F2F', { metalness: 0.3 })));
    const wheel = (x, y) => {
      rollers.cyl(0.13, 0.05, x, y, 0.05, [Math.PI / 2, 0, 0], 32, 0.09);
      rollers.cyl(0.09, 0.05, x, y, -0.05, [Math.PI / 2, 0, 0], 32, 0.13);
      rollers.cyl(0.03, 0.5, x, y, 0, [Math.PI / 2, 0, 0], 16);
    };
    wheel(-0.38, barY - 0.15); wheel(0.38, barY - 0.15); wheel(0, barY + 0.15);
    bender.add(rollers.mesh(bolt));
  }
  const bar = new Patch(lines(0, 1, 90), lines(0, 1, 16), (u, v, t) => {
    const s = (u - 0.5) * barLen, k = -bend.k / top.R || -1e-5, a = v * Math.PI * 2;
    const r = T + Math.cos(a) * 0;
    const cx = Math.sin(k * s) / k, cy = (1 - Math.cos(k * s)) / k, n = k * s;
    t.set(cx - Math.sin(n) * Math.cos(a) * r, barY + cy + Math.cos(n) * Math.cos(a) * r, Math.sin(a) * r);
  }, steel, { uv: (u, v) => [u * barLen * 2, v * 0.5] });
  bender.add(bar);

  /* --- Estado --- */
  const state = { stage: 3, t: 1, e: 0 };

  function place(obj, x, y, z, visible = true) {
    obj.position.set(x, y, z);
    obj.visible = visible;
  }

  let last = '';
  function apply() {
    const { stage, t, e } = state;
    const f = stage === 1 ? t : 1, m = stage === 1 ? 0 : stage === 2 ? t : 1, c = stage === 3 ? t : 0;

    // Rolado del tubo
    const rolling = stage === 1 && t < 0.27;
    bender.visible = rolling;
    if (rolling) {
      bend.k = span(t, 0.02, 0.21);
      bar.refresh();
      const out = span(t, 0.23, 0.27);
      bender.scale.setScalar(1.35 * (1 - out * 0.999));
    }
    // Montaje
    const drop = (i, n, a, b) => {
      const w = (b - a) / (1 + (n - 1) * 0.45), s = a + i * w * 0.45;
      return span(f, s, s + w);
    };
    bases.forEach((g, i) => {
      const k = drop(i, 8, 0.27, 0.42);
      place(g, g.position.x, (k - 1) * 0.25, g.position.z, k > 0.001);
    });
    posts.forEach((g, i) => {
      const k = drop(i, 8, 0.42, 0.6);
      place(g, g.position.x, (1 - k) * 1.6 + e * 0.55, g.position.z, k > 0.001);
    });
    trusses.forEach((g, i) => {
      const k = drop(i, 4, 0.6, 0.82);
      place(g, 0, (1 - k) * 2.2 + e * 1.25, zs[i], k > 0.001);
    });
    purlins.forEach((g, i) => {
      const k = drop(i, 7, 0.82, 1), p = on(top, pus[i], T - PUR - 0.004);
      place(g, p.x * (1 + e * 0.12), p.y + e * 2.15, (1 - k) * -4, k > 0.001);
    });
    // Malla
    skin.visible = m > 0;
    skin.position.y = e * 3.15;
    const roll2 = span(m, 0, 0.4), seat = span(m, 0.43, 0.58), cable = span(m, 0.62, 0.78), taut = span(m, 0.82, 1);
    const key = `${roll2.toFixed(4)}|${taut.toFixed(4)}|${cable.toFixed(4)}|${seat.toFixed(4)}`;
    if (skin.visible && key !== last) {
      last = key;
      st.roll = roll2; st.taut = taut; st.cable = cable; st.lift = 1 - seat;
      patches.forEach((p) => p.refresh());
      cables.forEach((p) => p.refresh());
      if (roll2 < 1) roll.refresh();
    }
    roll.visible = roll2 < 0.995;
    cables.forEach((p) => { p.visible = cable > 0; });
    loops.visible = cable > 0.98;
    // Cortina
    curtain.visible = c > 0;
    curtain.position.x = W / 2 + 0.27 + e * 1.5;
    if (curtain.userData.rail) {
      const k = span(c, 0, 0.18);
      curtain.userData.rail.position.set(0, (1 - k) * 0.8 + e * 0.35, 0);
      panels.forEach((p, i) => {
        const s = 0.18 + i * 0.12, down = span(c, s, s + 0.45);
        p.root.visible = c > 0.14;
        p.set({ down: down * (i === 0 ? 0.52 : 1), straps: span(c, 0.86, 1) * (i === 0 ? 0 : 1) });
      });
    }
  }

  const setStage = (stage, t) => { state.stage = stage; state.t = t; apply(); };
  const setExplode = (e) => { state.e = e; apply(); };
  apply();

  /* --- Etiquetas del despiece (posición en función de e) --- */
  const labels = [
    { text: 'Dado y placa de anclaje', stage: 1, at: () => V(-W / 2, 0.16, L / 2) },
    { text: 'Poste de acero galvanizado', stage: 1, at: (e) => V(-W / 2, 1.5 + e * 0.55, L / 2) },
    { text: 'Armadura rolada', stage: 1, at: (e) => on(low, -0.35, 0, L / 2).add(V(0, e * 1.25, 0)) },
    { text: 'Largueros', stage: 1, at: (e) => on(top, 0.33, 0, L / 2 + 0.1).add(V(0.1, e * 2.15, 0)) },
    { text: 'Malla sombra', stage: 2, at: (e) => on(top, -0.35, SKIN, 0).add(V(0, e * 3.15, 0)) },
    { text: 'Cable de acero inoxidable', stage: 2, at: (e) => on(top, 1, SKIN, L / 2).add(V(0, e * 3.15, 0)) },
    { text: 'Ganchos y tornillos soldados', stage: 1, at: (e) => on(top, 0.3, T + 0.08, L / 2).add(V(0, e * 1.25, 0)) },
    { text: 'Lona de la cortina', stage: 3, at: (e) => V(W / 2 + 0.27 + e * 1.5, 0.45, L / 2 - 0.9) },
    { text: 'Ventana de PVC cristal', stage: 3, at: (e) => V(W / 2 + 0.27 + e * 1.5, 1.6, 0) },
  ];

  return { root, setStage, setExplode, labels, fabric };
}
