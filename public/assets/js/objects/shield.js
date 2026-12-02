/* Medicare: a glossy shield with a luminous cross, orbited by Part A / B / C / D cards. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { glowTexture, makeMats, cardTexture, additiveSprite, hologramBase, orbitRing } from './util.js';

export const height = 3.8;

export function create() {
  const glowTex = glowTexture();
  const { shell, dark, glow } = makeMats();
  const root = new THREE.Group();
  const inner = new THREE.Group(); root.add(inner);

  const sh = new THREE.Shape();
  sh.moveTo(0, 1.55);
  sh.bezierCurveTo(0.55, 1.33, 1.0, 1.28, 1.35, 1.34);
  sh.lineTo(1.35, 0.3);
  sh.bezierCurveTo(1.35, -0.7, 0.72, -1.3, 0, -1.78);
  sh.bezierCurveTo(-0.72, -1.3, -1.35, -0.7, -1.35, 0.3);
  sh.lineTo(-1.35, 1.34);
  sh.bezierCurveTo(-1.0, 1.28, -0.55, 1.33, 0, 1.55);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.13, bevelSegments: 8, curveSegments: 40 });
  geo.center();
  const body = new THREE.Mesh(geo, shell); inner.add(body);

  const face = new THREE.Mesh(geo, dark); face.scale.set(0.8, 0.8, 0.5); face.position.z = 0.2; inner.add(face);
  const cv = new THREE.Mesh(new RoundedBoxGeometry(0.46, 1.4, 0.22, 4, 0.1), glow); cv.position.set(0, 0.04, 0.5);
  const ch = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.46, 0.22, 4, 0.1), glow); ch.position.copy(cv.position);
  inner.add(cv, ch);
  const halo = additiveSprite(glowTex, 0x4dffc0, 0.85); halo.scale.set(3.3, 3.3, 1); halo.position.set(0, 0.04, 0.55); inner.add(halo);

  const holo = new THREE.Group(); root.add(holo);
  const base = hologramBase(-2.05, glowTex); holo.add(base);
  const orbits = [orbitRing(2.2, 1.1, 0.3, 0.35, glowTex, glow), orbitRing(2.5, 0.9, -0.45, -0.25, glowTex, glow)];
  orbits.forEach((o) => holo.add(o));

  // Parts A / B / C / D
  const parts = ['A', 'B', 'C', 'D'].map((l, i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cardTexture({ title: l, sub: 'PART', titleSize: 130, subSize: 24 }), transparent: true, depthWrite: false }));
    sp.scale.set(0.95, 0.95, 1); root.add(sp); return { sp, i };
  });

  function update(t, dt, s) {
    const damp = (k) => 1 - Math.exp(-dt * k);
    inner.position.y = Math.sin(t * 1.1) * 0.1 + (s.poke >= 0 ? Math.sin(Math.min(s.poke / 1.3, 1) * Math.PI) * 0.3 : 0);
    inner.rotation.y += ((s.side * 0.8 + s.mx * 0.5 + Math.sin(t * 0.45) * 0.22 + s.scroll * Math.PI * 1.2 + s.spin) - inner.rotation.y) * (s.poke >= 0 ? 1 : damp(4));
    inner.rotation.x += ((s.my * 0.22) - inner.rotation.x) * damp(5);
    halo.scale.setScalar(3.1 + Math.sin(t * 2) * 0.18);
    for (const o of orbits) o.rotation.y += dt * o.userData.speed;
    base.userData.ring.scale.setScalar(1 + Math.sin(t * 1.6) * 0.04);
    const spd = s.poke >= 0 ? 1.6 : 0.5;
    for (const { sp, i } of parts) {
      const a = t * spd + i * Math.PI / 2;
      sp.position.set(Math.cos(a) * 2.0, Math.sin(t * 0.7 + i * 1.7) * 0.5 + 0.1, Math.sin(a) * 1.5);
      const depth = (Math.sin(a) + 1) / 2; // 0 back .. 1 front
      sp.scale.setScalar(0.75 + depth * 0.35); sp.material.opacity = 0.55 + depth * 0.45;
    }
  }
  return { root, height, update };
}
