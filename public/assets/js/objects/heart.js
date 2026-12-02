/* Final Expense: a glowing heart with rising lights, a symbol of care and legacy. */
import * as THREE from 'three';
import { glowTexture, makeMats, additiveSprite, hologramBase, orbitRing } from './util.js';

export const height = 3.8;

export function create() {
  const glowTex = glowTexture();
  const dotTex = glowTexture('rgba(255,250,225,1)', 'rgba(113,232,189,.5)');
  const { glow } = makeMats();
  const root = new THREE.Group();
  const inner = new THREE.Group(); root.add(inner);

  const pts = [];
  for (let i = 0; i <= 120; i++) {
    const t = (i / 120) * Math.PI * 2;
    pts.push(new THREE.Vector2(16 * Math.pow(Math.sin(t), 3), 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)));
  }
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 6, bevelEnabled: true, bevelThickness: 2.4, bevelSize: 2.2, bevelSegments: 10, curveSegments: 6 });
  geo.scale(0.108, 0.108, 0.108); geo.center();
  const heartMat = new THREE.MeshPhysicalMaterial({ color: 0x057a55, metalness: 0.45, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.7, emissive: 0x022e20, emissiveIntensity: 0.6 });
  const heart = new THREE.Mesh(geo, heartMat); inner.add(heart);

  const aura = additiveSprite(glowTex, 0x4dffc0, 0.75); aura.scale.set(4.2, 4.2, 1); aura.position.z = -0.3; inner.add(aura);

  const holo = new THREE.Group(); root.add(holo);
  const base = hologramBase(-2.0, glowTex); holo.add(base);
  const orbits = [orbitRing(2.5, 1.35, 0.2, 0.4, glowTex, glow), orbitRing(3.05, 1.1, -0.6, -0.28, glowTex, glow)];
  orbits.forEach((o) => holo.add(o));

  // lanterns: slowly rising lights
  const N = 46;
  const pos = new Float32Array(N * 3), seed = [];
  for (let i = 0; i < N; i++) seed.push({ a: Math.random() * 6.28, r: 1.7 + Math.random() * 1.7, y: Math.random() * 5 - 2.3, v: 0.18 + Math.random() * 0.3, w: 0.15 + Math.random() * 0.3 });
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const lights = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.26, map: dotTex, color: 0xfff2c8, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
  root.add(lights);

  function update(t, dt, s) {
    const damp = (k) => 1 - Math.exp(-dt * k);
    const beat = 1 + 0.055 * Math.pow(Math.max(0, Math.sin(t * 3.1)), 10) + 0.025 * Math.sin(t * 1.2);
    const pk = s.poke >= 0 ? 1 + Math.sin(Math.min(s.poke / 1.3, 1) * Math.PI) * 0.18 : 1;
    inner.scale.setScalar(beat * pk);
    inner.position.y = Math.sin(t * 1.1) * 0.12;
    inner.rotation.y += ((s.side * 0.7 + s.mx * 0.55 + Math.sin(t * 0.5) * 0.25 + s.scroll * Math.PI * 1.4 + s.spin) - inner.rotation.y) * (s.poke >= 0 ? 1 : damp(4));
    inner.rotation.x += ((s.my * 0.2) - inner.rotation.x) * damp(5);
    aura.scale.setScalar(4.0 + Math.sin(t * 3.1) * 0.25); aura.material.opacity = 0.4 + Math.sin(t * 3.1) * 0.12;
    for (const o of orbits) o.rotation.y += dt * o.userData.speed;
    base.userData.ring.scale.setScalar(1 + Math.sin(t * 1.6) * 0.04);
    for (let i = 0; i < N; i++) {
      const p = seed[i]; p.y += dt * p.v * (s.poke >= 0 ? 3 : 1); p.a += dt * p.w;
      if (p.y > 2.7) { p.y = -2.4; p.a = Math.random() * 6.28; }
      pos[i * 3] = Math.cos(p.a) * p.r; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = Math.sin(p.a) * p.r * 0.7;
    }
    pg.attributes.position.needsUpdate = true;
  }
  return { root, height, update };
}
