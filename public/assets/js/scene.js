/* CallNexAI — 3D scene engine.
   Each page picks its hero object with <body data-scene="bot|shield|heart|tiers|house|growth">.
   The object glides to whichever [data-stage] element is most centred while you scroll. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { glowTexture } from './objects/util.js';

const root = document.documentElement;
const canvas = document.getElementById('bg3d');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(window.innerWidth, window.innerHeight) < 600;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  root.classList.add('no-webgl');
  window.dispatchEvent(new Event('scene:fail'));
  throw e;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const FOV = 38, CAM_Z = 11;
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 120);
camera.position.set(0, 0, CAM_Z);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.85;

scene.add(new THREE.AmbientLight(0x9fffd8, 0.35));
const key = new THREE.DirectionalLight(0xe9fff6, 2.2); key.position.set(4, 6, 8); scene.add(key);
const rim = new THREE.PointLight(0x2fe3a5, 90, 40, 1.6); rim.position.set(-6, 3, -4); scene.add(rim);
const rim2 = new THREE.PointLight(0x13bd86, 60, 40, 1.6); rim2.position.set(7, -3, 3); scene.add(rim2);

const dotTex = glowTexture('rgba(220,255,240,1)', 'rgba(113,232,189,.5)');

/* ---------- hero object ---------- */
const stageGroup = new THREE.Group(); scene.add(stageGroup);
const wanted = document.body.dataset.scene || 'bot';
let obj;
try {
  obj = (await import(`./objects/${wanted}.js`)).create();
} catch (e) {
  console.warn('Scene object failed, using fallback bot', e);
  obj = (await import('./objects/bot.js')).create();
}
stageGroup.add(obj.root);
const OBJ_H = obj.height || 3.7;

/* ---------- ambience ---------- */
const field = new THREE.Group(); scene.add(field);
const PN = small ? 380 : 900;
const pPos = new Float32Array(PN * 3);
for (let i = 0; i < PN; i++) {
  pPos[i * 3] = (Math.random() - 0.5) * 36; pPos[i * 3 + 1] = (Math.random() - 0.5) * 60; pPos[i * 3 + 2] = -16 + Math.random() * 24;
}
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.16, map: dotTex, color: 0x71e8bd, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
field.add(particles);

const net = new THREE.Group(); scene.add(net);
const NN = small ? 40 : 80, nodes = [];
for (let i = 0; i < NN; i++) nodes.push(new THREE.Vector3((Math.random() - .5) * 26, (Math.random() - .5) * 18, -4 - Math.random() * 7));
const segs = [];
for (let i = 0; i < NN; i++) for (let j = i + 1; j < NN; j++) if (nodes[i].distanceTo(nodes[j]) < 4.6) segs.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z);
const lGeo = new THREE.BufferGeometry(); lGeo.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
net.add(new THREE.LineSegments(lGeo, new THREE.LineBasicMaterial({ color: 0x2fe3a5, transparent: true, opacity: 0.16, depthWrite: false })));
net.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(nodes), new THREE.PointsMaterial({ size: 0.34, map: dotTex, color: 0xb8ffe4, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })));

const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0fa877, metalness: 0.2, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.5, envMapIntensity: 1.6 });
const wireMat = new THREE.MeshBasicMaterial({ color: 0x71e8bd, wireframe: true, transparent: true, opacity: 0.28 });
const shapes = [];
function shape(geo, mat, x, y, z, s) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.setScalar(s);
  m.userData = { rx: (Math.random() - .5) * 0.5, ry: (Math.random() - .5) * 0.5, y0: y, ph: Math.random() * 6.28 };
  field.add(m); shapes.push(m);
}
shape(new THREE.IcosahedronGeometry(1, 0), glassMat, -9.5, 4, -3, 1.1);
shape(new THREE.OctahedronGeometry(1, 0), wireMat, 9.5, 2.5, -4, 1.5);
shape(new THREE.TorusGeometry(1, 0.28, 16, 48), glassMat, 10.5, -5, -2, 0.9);
shape(new THREE.IcosahedronGeometry(1, 1), wireMat, -10.5, -6, -5, 1.6);
shape(new THREE.TorusKnotGeometry(0.7, 0.2, 90, 12), glassMat, -8.5, -14, -3, 1.0);
shape(new THREE.OctahedronGeometry(1, 0), glassMat, 9, -16, -2, 1.0);
shape(new THREE.IcosahedronGeometry(1, 0), wireMat, 8, 9, -6, 1.3);
shape(new THREE.TorusGeometry(1, 0.06, 8, 48), wireMat, -9, 12, -4, 1.6);

/* ---------- sizing / stages ---------- */
let W = 1, H = 1, visH = 1, unitsPerPx = 1;
function resize() {
  W = window.innerWidth; H = window.innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  visH = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z;
  unitsPerPx = visH / H;
}
resize();
window.addEventListener('resize', resize);

const stageEls = Array.from(document.querySelectorAll('[data-stage]'));
function pickStage() {
  let best = null, bestD = Infinity;
  for (const el of stageEls) {
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) continue;
    if (r.bottom < 0 || r.top > H) continue;
    const d = Math.abs((r.top + r.height / 2) - H * 0.5);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}

/* ---------- interaction ---------- */
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  mouse.tx = (e.clientX / W) * 2 - 1; mouse.ty = (e.clientY / H) * 2 - 1;
}, { passive: true });

let poke = -1;
window.addEventListener('bot:poke', () => { poke = 0; });

let scrollY = window.scrollY, scrollMax = 1;
function readScroll() { scrollY = window.scrollY; scrollMax = Math.max(1, document.documentElement.scrollHeight - H); }
window.addEventListener('scroll', readScroll, { passive: true });
window.addEventListener('resize', readScroll);
readScroll();

/* ---------- loop ---------- */
const clock = new THREE.Clock();
const speed = reduce ? 0.2 : 1;
let ready = false;
const ease = (k) => 1 - Math.pow(1 - k, 3);
const target = { x: 0, y: 0, s: 0.001 };
const state = { mx: 0, my: 0, side: 0, spin: 0, poke: -1, scroll: 0 };

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05) * speed;
  const t = clock.elapsedTime * speed;
  const damp = (k) => 1 - Math.exp(-dt * k);

  mouse.x += (mouse.tx - mouse.x) * damp(3);
  mouse.y += (mouse.ty - mouse.y) * damp(3);

  const r = pickStage();
  if (r) {
    target.x = ((r.left + r.width / 2) - W / 2) * unitsPerPx;
    target.y = -((r.top + r.height / 2) - H / 2) * unitsPerPx;
    target.s = THREE.MathUtils.clamp((Math.min(r.height, r.width * 1.05) * unitsPerPx) / OBJ_H, 0.25, 2.2);
  } else target.s = 0.001;
  stageGroup.position.x += (target.x - stageGroup.position.x) * damp(4.5);
  stageGroup.position.y += (target.y - stageGroup.position.y) * damp(4.5);
  const ns = stageGroup.scale.x + (target.s - stageGroup.scale.x) * damp(4.5);
  stageGroup.scale.setScalar(Math.max(ns, 0.001));
  stageGroup.visible = ns > 0.01;

  let spin = 0;
  if (poke >= 0) {
    poke += dt;
    const k = Math.min(poke / 1.3, 1);
    spin = ease(k) * Math.PI * 2;
    if (k >= 1) poke = -1;
  }
  state.mx = mouse.x; state.my = mouse.y; state.spin = spin; state.poke = poke;
  state.side = -THREE.MathUtils.clamp(stageGroup.position.x / (visH * (W / H) / 2), -1, 1) * 0.45;
  state.scroll = scrollY / scrollMax;
  if (stageGroup.visible) obj.update(t, dt, state);

  const sp = scrollY * unitsPerPx;
  particles.position.y = sp * 0.35; particles.rotation.y = t * 0.012;
  net.position.y = sp * 0.55;
  net.rotation.y = Math.sin(t * 0.08) * 0.2 + (scrollY / scrollMax) * 0.9;
  net.rotation.x = Math.sin(t * 0.06) * 0.06;
  field.position.y = sp * 0.75;
  for (const m of shapes) {
    m.rotation.x += dt * m.userData.rx; m.rotation.y += dt * m.userData.ry;
    m.position.y = m.userData.y0 + Math.sin(t * 0.5 + m.userData.ph) * 0.35;
  }
  rim.position.x = -6 + Math.sin(t * 0.35) * 3; rim2.position.y = -3 + Math.cos(t * 0.3) * 2;

  renderer.render(scene, camera);
  if (!ready) { ready = true; root.classList.add('webgl'); window.dispatchEvent(new Event('scene:ready')); }
}
renderer.setAnimationLoop(frame);
window.addEventListener('pagehide', () => renderer.setAnimationLoop(null));
