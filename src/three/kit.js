// Utilidades compartidas por todos los modelos: texturas procedurales,
// materiales y ayudantes de geometría. Todas las medidas están en metros.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const ease = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
/** Avance 0..1 de t dentro de la ventana [a, b], suavizado. */
export const span = (t, a, b) => ease((t - a) / (b - a));

// Aleatorio con semilla: el modelo se ve igual en cada carga.
export function rng(seed = 7) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Texturas ---------- */

function canvas(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  return c;
}

function texture(c, { srgb = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** "Flor" del galvanizado: celdas de Voronoi en tonos de gris. */
function spangle(lo, hi, seed) {
  return canvas(192, (g, n) => {
    const r = rng(seed);
    const pts = Array.from({ length: 130 }, () => [r() * n, r() * n, lo + r() * (hi - lo)]);
    const img = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let best = 1e9, v = 0;
      for (const [px, py, pv] of pts) {
        let dx = Math.abs(x - px), dy = Math.abs(y - py);
        if (dx > n / 2) dx = n - dx;
        if (dy > n / 2) dy = n - dy;
        const d = dx * dx + dy * dy;
        if (d < best) { best = d; v = pv; }
      }
      const i = (y * n + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
}

/** Tejido raschel de la malla sombra: cadenas verticales y trama en zigzag. */
function meshWeave() {
  return canvas(256, (g, n) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, n, n);
    g.lineCap = 'round';
    const cols = 8, w = n / cols;
    for (let i = 0; i <= cols; i++) {
      g.strokeStyle = '#fff';
      g.lineWidth = 8;
      g.beginPath(); g.moveTo(i * w, -4); g.lineTo(i * w, n + 4); g.stroke();
      g.strokeStyle = '#e8e8e8';
      g.lineWidth = 9;
      for (let y = -w; y < n + w; y += w / 1.6) {
        g.beginPath(); g.moveTo(i * w, y); g.lineTo((i + 1) * w, y + w / 3.2);
        g.lineTo(i * w, y + w / 1.6); g.stroke();
      }
    }
  });
}

/** Trama fina de la lona de PVC (relieve). */
function tarpWeave() {
  return canvas(64, (g, n) => {
    for (let y = 0; y < n; y += 8) for (let x = 0; x < n; x += 8) {
      const over = ((x + y) / 8) % 2 === 0;
      const l = over ? g.createLinearGradient(x, y, x, y + 8) : g.createLinearGradient(x, y, x + 8, y);
      l.addColorStop(0, '#666'); l.addColorStop(0.5, '#fff'); l.addColorStop(1, '#666');
      g.fillStyle = l;
      g.fillRect(x, y, 8, 8);
    }
  });
}

function concrete() {
  return canvas(256, (g, n) => {
    const r = rng(3);
    g.fillStyle = '#d6d7d6'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 5000; i++) {
      const v = 190 + r() * 50 | 0;
      g.fillStyle = `rgba(${v},${v},${v - 3},.5)`;
      g.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 2);
    }
  });
}

let cache;
export function textures() {
  cache ??= {
    steelRough: texture(spangle(118, 150, 11)),
    steelMap: texture(spangle(222, 246, 11), { srgb: true }),
    weave: texture(meshWeave()),
    tarp: texture(tarpWeave()),
    concrete: texture(concrete(), { srgb: true }),
  };
  return cache;
}

/* ---------- Materiales ---------- */

export const mat = {
  /** Acero galvanizado. Las UV de los tubos están en metros. */
  steel: (o = {}) => new THREE.MeshStandardMaterial({
    color: '#c9ced3', metalness: 0.88, roughness: 0.85,
    map: textures().steelMap, roughnessMap: textures().steelRough, envMapIntensity: 1.15, ...o,
  }),
  bolt: () => new THREE.MeshStandardMaterial({ color: '#8d949b', metalness: 0.95, roughness: 0.32 }),
  dark: (o = {}) => new THREE.MeshStandardMaterial({ color: '#23272c', metalness: 0.35, roughness: 0.55, ...o }),
  paint: (color, o = {}) => new THREE.MeshStandardMaterial({ color, metalness: 0.05, roughness: 0.5, ...o }),
  concrete: (o = {}) => new THREE.MeshStandardMaterial({ map: textures().concrete, roughness: 0.95, ...o }),
  rope: () => new THREE.MeshStandardMaterial({ color: '#f4f1e8', roughness: 0.9 }),
  /** Malla sombra translúcida: deja pasar parte de la luz y proyecta sombra tramada. */
  mesh: (color) => {
    const m = new THREE.MeshStandardMaterial({
      color, roughness: 0.85, side: THREE.DoubleSide, transparent: true, depthWrite: false,
      alphaMap: textures().weave, emissive: color, emissiveIntensity: 0.14, envMapIntensity: 0.3,
    });
    return m;
  },
  // Three.js sobrescribe alphaMap al dibujar sombras, así que la trama se recorta en el shader.
  meshDepth: () => {
    const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('void main() {', 'varying vec2 vWeave;\nvoid main() {\n  vWeave = uv;');
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', 'varying vec2 vWeave;\nvoid main() {\n  vec2 cell = fract(vWeave * 1.6);\n  if (cell.x > 0.42 && cell.y > 0.42) discard;');
    };
    return m;
  },
  /** Lona de PVC. */
  tarp: (color, o = {}) => new THREE.MeshPhysicalMaterial({
    color, roughness: 0.48, side: THREE.DoubleSide, bumpMap: textures().tarp, bumpScale: 0.25,
    clearcoat: 0.25, clearcoatRoughness: 0.45, envMapIntensity: 0.8, ...o,
  }),
  /** PVC cristal: flexible, transparente y con reflejo. */
  glass: (o = {}) => new THREE.MeshPhysicalMaterial({
    color: '#dff1f7', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.26, side: THREE.DoubleSide,
    depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 2.2, specularIntensity: 1, ...o,
  }),
};

/* ---------- Geometría ---------- */

/** Acumula piezas del mismo material y las funde en una sola malla. */
export class Bag {
  constructor() { this.list = []; }
  add(geo, pos, rot, scale) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(
      pos ?? V(0, 0, 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot ?? [0, 0, 0]))),
      scale ?? V(1, 1, 1),
    ));
    this.list.push(g);
    return this;
  }
  box(w, h, d, x, y, z, rot) { return this.add(new THREE.BoxGeometry(w, h, d), V(x, y, z), rot); }
  cyl(r, h, x, y, z, rot, seg = 20, r2 = r) { return this.add(new THREE.CylinderGeometry(r2, r, h, seg), V(x, y, z), rot); }
  /** Tubo recto entre dos puntos. */
  rod(a, b, r, seg = 12) {
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r, r, len, seg);
    scaleUV(g, r * 30, len * 5);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    g.applyQuaternion(q);
    return this.add(g, a.clone().lerp(b, 0.5));
  }
  mesh(material, { cast = true, receive = true } = {}) {
    const m = new THREE.Mesh(mergeGeometries(this.list), material);
    m.castShadow = cast; m.receiveShadow = receive;
    this.list = [];
    return m;
  }
}

export function scaleUV(g, su, sv) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return g;
}

export function tube(points, r, { seg, radial = 12, closed = false, tension } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, closed, tension === undefined ? 'centripetal' : 'catmullrom', tension);
  const g = new THREE.TubeGeometry(curve, seg ?? points.length * 2, r, radial, closed);
  return scaleUV(g, curve.getLength() * 5, r * 30);
}

/**
 * Superficie paramétrica que se puede deformar cada cuadro.
 * fn(u, v, target) escribe la posición; us y vs son las líneas de la retícula.
 */
export class Patch extends THREE.Mesh {
  constructor(us, vs, fn, material, { skip, uv } = {}) {
    const g = new THREE.BufferGeometry();
    const nu = us.length, nv = vs.length;
    const uvs = [], index = [];
    for (const v of vs) for (const u of us) uvs.push(...(uv ? uv(u, v) : [u, v]));
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) {
      if (skip?.((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)) continue;
      const a = j * nu + i, b = a + 1, c = a + nu, d = c + 1;
      index.push(a, c, b, b, c, d);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(nu * nv * 3, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(index);
    super(g, material);
    g.attributes.position.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nu * nv * 3, 3).setUsage(THREE.DynamicDrawUsage));
    this.us = us; this.vs = vs; this.fn = fn;
    this.castShadow = this.receiveShadow = true;
    this.frustumCulled = false;
    this.refresh();
  }
  refresh() {
    const p = this.geometry.attributes.position, t = V(0, 0, 0);
    let k = 0;
    for (const v of this.vs) for (const u of this.us) { this.fn(u, v, t); p.setXYZ(k++, t.x, t.y, t.z); }
    p.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }
}

export const lines = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/* ---------- Escena ---------- */

export function setupRenderer(renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // conserva los colores de marca
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;
}

export function setupLights(scene, renderer, { size = 9, shadowMap = 2048, sun = V(-6, 11, 7) } = {}) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight('#ffffff', '#c4c9cd', 0.4));
  const light = new THREE.DirectionalLight('#fff6e4', 2.5);
  light.position.copy(sun);
  light.castShadow = true;
  light.shadow.mapSize.set(shadowMap, shadowMap);
  light.shadow.radius = 3;
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.025;
  Object.assign(light.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 40 });
  scene.add(light, light.target);
  return light;
}
