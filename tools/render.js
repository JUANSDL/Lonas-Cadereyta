// Página de apoyo: dibuja cada toma con fondo transparente y la devuelve como WebP.
import * as THREE from 'three';
import { V, setupRenderer, setupLights } from '../src/three/kit.js';
import { createShade } from '../src/three/shade.js';
import { tent, trailer, terrace } from './models.js';

const shade = (stage, e = 0, opts = {}) => () => {
  const s = createShade(opts);
  s.setStage(stage, 1); s.setExplode(e);
  return s.root;
};
const hero = { meshColor: '#D32F2F', curtains: false };
const tentShot = (w, l) => ({ size: [1000, 760], ortho: 14.6, at: [0, 1.35, 0], from: [13, 6.6, 18], sun: [11, 12, 0.5], make: () => tent(w, l) });

export const shots = {
  hero: { size: [1900, 1250], fov: 24, at: [0.6, 1.62, 0], from: [10.5, 3.0, 17.5], make: shade(2, 0, hero) },
  'malla-1': { size: [1500, 1000], fov: 25, at: [0, 1.7, 0], from: [-11, 5.2, 14.5], make: shade(2) },
  'malla-2': { size: [1500, 1000], fov: 25, at: [2.35, 2.95, 4.2], from: [4.9, 3.9, 7.4], make: shade(2) },
  'malla-3': { size: [1500, 1000], fov: 27, at: [0, 3.0, 0], from: [-13.5, 7, 16.5], make: shade(2, 1) },
  'trailer-1': { size: [1500, 1000], fov: 23, at: [0.2, 1.95, 0.4], from: [14.5, 4.2, 15], sun: [8, 12, 7], make: trailer },
  'trailer-2': { size: [1500, 1000], fov: 28, at: [1.25, 1.35, -1.4], from: [4.4, 1.9, 1.2], sun: [8, 12, 7], make: trailer },
  'trailer-3': { size: [1500, 1000], fov: 30, at: [1.25, 3.35, 0.7], from: [4.8, 4.0, 3.9], sun: [8, 12, 7], make: trailer },
  'cortina-1': { size: [1500, 1000], fov: 24, at: [0, 1.4, -0.8], from: [5.2, 2.9, 12.6], sun: [2, 9, 6], make: terrace },
  'cortina-2': { size: [1500, 1000], fov: 30, at: [1.55, 1.5, 0], from: [-0.3, 2.35, 5.0], sun: [-5, 9, 9], make: terrace },
  'cortina-3': { size: [1500, 1000], fov: 30, at: [-1.0, 1.45, 0], from: [1.3, 1.7, 3.9], sun: [-5, 9, 9], make: terrace },
  'toldo-5x5': tentShot(5, 5),
  'toldo-5x10': tentShot(5, 10),
  'toldo-6x6': tentShot(6, 6),
  'toldo-6x12': tentShot(6, 12),
};

window.shotNames = Object.keys(shots);
window.takeShot = async (name) => {
  const s = shots[name], [w, h] = s.size;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(w * 1.6, h * 1.6);
  setupRenderer(renderer);
  const scene = new THREE.Scene();
  setupLights(scene, renderer, { size: s.area ?? 10, shadowMap: 4096, sun: V(...(s.sun ?? [-6, 11, 7])) });
  const made = s.make();
  scene.add(made.root ?? made);
  made.pose?.();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.24 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.045; ground.receiveShadow = true;
  scene.add(ground);
  let cam;
  if (s.ortho) { const a = w / h; cam = new THREE.OrthographicCamera(-s.ortho / 2, s.ortho / 2, s.ortho / 2 / a, -s.ortho / 2 / a, 0.1, 100); }
  else cam = new THREE.PerspectiveCamera(s.fov, w / h, 0.1, 100);
  cam.position.set(...s.from);
  cam.lookAt(...s.at);
  scene.updateMatrixWorld(true);
  renderer.render(scene, cam); renderer.render(scene, cam);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(renderer.domElement, 0, 0, w, h);
  renderer.dispose(); renderer.forceContextLoss();
  return c.toDataURL('image/webp', 0.86);
};
