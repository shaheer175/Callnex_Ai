/* ACA: four floating metal-tier plates (Bronze, Silver, Gold, Platinum). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { glowTexture, makeMats, textTexture, hologramBase, orbitRing } from './util.js';

export const height = 3.9;

export function create() {
  const glowTex = glowTexture();
  const { glow } = makeMats();
  const root = new THREE.Group();
  const inner = new THREE.Group(); root.add(inner);

  const tiers = [
    { name: 'BRONZE', av: '60%', color: 0xb0703a, ink: '#2a1608' },
    { name: 'SILVER', av: '70%', color: 0xc9d0d8, ink: '#1c232b' },
    { name: 'GOLD', av: '80%', color: 0xe3b83f, ink: '#3a2a04' },
    { name: 'PLATINUM', av: '90%', color: 0xe9eef2, ink: '#10242c' },
  ];
  const plates = tiers.map((tr, i) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({ color: tr.color, metalness: 1, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.15, envMapIntensity: 1.7 });
    g.add(new THREE.Mesh(new RoundedBoxGeometry(2.7, 1.5, 0.17, 5, 0.22), mat));
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.55), new THREE.MeshBasicMaterial({ map: textTexture(`${tr.name}  ${tr.av}`, { w: 768, h: 192, size: 78, color: tr.ink }), transparent: true, toneMapped: false }));
    lab.position.set(0, 0, 0.1); g.add(lab);
    g.userData = { i, y0: 1.5 - i * 1.0, ph: i * 1.3 };
    inner.add(g); return g;
  });

  const holo = new THREE.Group(); root.add(holo);
  const base = hologramBase(-2.1, glowTex); holo.add(base);
  const orbits = [orbitRing(2.9, 1.3, 0.25, 0.3, glowTex, glow), orbitRing(3.3, 1.0, -0.5, -0.22, glowTex, glow)];
  orbits.forEach((o) => holo.add(o));

  function update(t, dt, s) {
    const damp = (k) => 1 - Math.exp(-dt * k);
    const hop = s.poke >= 0 ? Math.sin(Math.min(s.poke / 1.3, 1) * Math.PI) : 0;
    plates.forEach((g, i) => {
      const u = g.userData;
      g.position.y = u.y0 + Math.sin(t * 0.9 + u.ph) * 0.1 + hop * (i - 1.5) * 0.35;
      g.position.x = Math.sin(t * 0.5 + u.ph) * 0.16 + (i % 2 ? 0.22 : -0.22);
      g.position.z = i * 0.12 - 0.2;
      g.rotation.x = -0.28 + Math.sin(t * 0.7 + u.ph) * 0.03;
      g.rotation.z = (i % 2 ? 1 : -1) * 0.035;
    });
    inner.position.y = -0.1;
    inner.rotation.y += ((s.side * 0.7 + s.mx * 0.5 + Math.sin(t * 0.4) * 0.2 + Math.sin(s.scroll * Math.PI * 2) * 0.5 + s.spin) - inner.rotation.y) * (s.poke >= 0 ? 1 : damp(4));
    inner.rotation.x += ((s.my * 0.15) - inner.rotation.x) * damp(5);
    for (const o of orbits) o.rotation.y += dt * o.userData.speed;
    base.userData.ring.scale.setScalar(1 + Math.sin(t * 1.6) * 0.04);
  }
  return { root, height, update };
}
