/* Mortgage Protection: a home under a luminous protective dome with scanning pulses. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { glowTexture, makeMats, additiveSprite } from './util.js';

export const height = 4.7;

export function create() {
  const glowTex = glowTexture();
  const { shell, dark, glow, mint } = makeMats();
  const root = new THREE.Group();
  const inner = new THREE.Group(); root.add(inner);
  const R = 2.75;

  const wallMat = new THREE.MeshPhysicalMaterial({ color: 0xe3f6ee, metalness: 0.05, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.9 });
  const house = new THREE.Group(); house.position.y = -1.05; inner.add(house);
  const body = new THREE.Mesh(new RoundedBoxGeometry(2.1, 1.3, 1.6, 4, 0.07), wallMat); body.position.y = 0.65; house.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.0, 4), shell); roof.rotation.y = Math.PI / 4; roof.scale.set(1.0, 1, 0.82); roof.position.y = 1.8; house.add(roof);
  const chim = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.6, 0.28, 3, 0.03), dark); chim.position.set(0.6, 2.05, -0.1); house.add(chim);
  const door = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.78, 0.06, 3, 0.03), dark); door.position.set(0, 0.4, 0.82); house.add(door);
  for (const x of [-0.65, 0.65]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), glow); w.position.set(x, 0.75, 0.81); house.add(w);
    const ws = additiveSprite(glowTex, 0x4dffc0, 0.5); ws.scale.set(0.6, 0.6, 1); ws.position.set(x, 0.75, 0.9); house.add(ws);
  }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 12), mint); knob.position.set(0.12, 0.4, 0.87); house.add(knob);

  const plat = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.7, 0.18, 64), dark); plat.position.y = -1.14; inner.add(plat);
  const platRing = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.03, 8, 120), mint); platRing.rotation.x = Math.PI / 2; platRing.position.y = -1.05; inner.add(platRing);
  const floorGlow = new THREE.Mesh(new THREE.CircleGeometry(2.5, 64), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
  floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.y = -1.04; inner.add(floorGlow);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 56, 36, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x2fe3a5, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.4 }));
  dome.position.y = -1.05; inner.add(dome);
  const wire = new THREE.Mesh(new THREE.SphereGeometry(R * 1.002, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x71e8bd, wireframe: true, transparent: true, opacity: 0.14, depthWrite: false }));
  wire.position.y = -1.05; inner.add(wire);

  // scanning pulses travelling up the dome
  const pulses = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.022, 8, 96), new THREE.MeshBasicMaterial({ color: 0x9dffd8, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.rotation.x = Math.PI / 2; inner.add(m); return { m, p: i / 3 };
  });

  function update(t, dt, s) {
    const damp = (k) => 1 - Math.exp(-dt * k);
    const boost = s.poke >= 0 ? 3.2 : 1;
    inner.position.y = 0.05 + Math.sin(t * 1.0) * 0.07;
    inner.rotation.y += ((s.side * 0.7 + s.mx * 0.55 + Math.sin(t * 0.4) * 0.2 + s.scroll * Math.PI * 1.2 + s.spin) - inner.rotation.y) * (s.poke >= 0 ? 1 : damp(4));
    inner.rotation.x += ((s.my * 0.12) - inner.rotation.x) * damp(5);
    for (const o of pulses) {
      o.p = (o.p + dt * 0.22 * boost) % 1;
      const y = Math.pow(o.p, 0.85) * R * 0.98, r = Math.sqrt(Math.max(0.0001, R * R - y * y));
      o.m.position.y = -1.05 + y; o.m.scale.set(r, r, r); o.m.material.opacity = 0.7 * (1 - o.p);
    }
    dome.material.opacity = 0.1 + Math.sin(t * 1.6) * 0.025 + (s.poke >= 0 ? 0.08 : 0);
    floorGlow.material.opacity = 0.5 + Math.sin(t * 1.6) * 0.1;
  }
  return { root, height, update };
}
