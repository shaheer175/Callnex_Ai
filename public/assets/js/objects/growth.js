/* IUL: index returns (ghost bars) vs credited returns (solid bars), held between a floor and a cap. */
import * as THREE from 'three';
import { glowTexture, makeMats, textTexture, additiveSprite, hologramBase } from './util.js';

export const height = 5.3;

export function create() {
  const glowTex = glowTexture();
  const { glow } = makeMats();
  const root = new THREE.Group();
  const inner = new THREE.Group(); root.add(inner);

  const N = 8, U = 0.075, CAP = 12, FLOOR = 0;
  const unit = new THREE.BoxGeometry(1, 1, 1); unit.translate(0, 0.5, 0);
  const solidMat = new THREE.MeshPhysicalMaterial({ color: 0x08906a, metalness: 0.4, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.7, emissive: 0x033a2a, emissiveIntensity: 0.5 });
  const capMat = new THREE.MeshPhysicalMaterial({ color: 0x7ff3c9, metalness: 0.3, roughness: 0.15, clearcoat: 1, envMapIntensity: 1.2, emissive: 0x2ec58f, emissiveIntensity: 0.9 });
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x71e8bd, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const ghostEdge = new THREE.LineBasicMaterial({ color: 0x9dffd8, transparent: true, opacity: 0.55 });

  const bars = [];
  for (let i = 0; i < N; i++) {
    const x = (i - (N - 1) / 2) * 0.62;
    const ghost = new THREE.Mesh(unit, ghostMat); ghost.position.set(x - 0.15, 0, 0.1); ghost.scale.set(0.2, 0.001, 0.34);
    ghost.add(new THREE.LineSegments(new THREE.EdgesGeometry(unit), ghostEdge));
    const solid = new THREE.Mesh(unit, solidMat); solid.position.set(x + 0.13, 0, 0.1); solid.scale.set(0.24, 0.001, 0.34);
    inner.add(ghost, solid);
    bars.push({ ghost, solid, g: 0, s: 0, tg: 0, ts: 0, capped: false });
  }

  const W = N * 0.62 + 0.4;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.2), new THREE.MeshPhysicalMaterial({ color: 0x0a3a2b, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.2, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
  plane.rotation.x = -Math.PI / 2; plane.position.set(0, -0.005, 0.1); inner.add(plane);

  function line(y, color, dashed) {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-W / 2, y, 0.3), new THREE.Vector3(W / 2, y, 0.3)]);
    const mat = dashed ? new THREE.LineDashedMaterial({ color, dashSize: 0.16, gapSize: 0.1, toneMapped: false }) : new THREE.LineBasicMaterial({ color, toneMapped: false });
    const l = new THREE.Line(geo, mat); if (dashed) l.computeLineDistances(); return l;
  }
  inner.add(line(CAP * U, 0xcffff0, true), line(FLOOR * U, 0x3df0a8, false));
  const tag = (text, y) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshBasicMaterial({ map: textTexture(text, { w: 512, h: 128, size: 56, color: '#cffff0', align: 'left' }), transparent: true, toneMapped: false, depthWrite: false }));
    m.position.set(W / 2 + 0.85, y, 0.3); inner.add(m);
  };
  tag(`CAP ${CAP}%`, CAP * U); tag('FLOOR 0%', FLOOR * U);

  const hb = hologramBase(-0.55, glowTex); hb.scale.set(1.5, 1, 1.1); root.add(hb);
  const aura = additiveSprite(glowTex, 0x2fe3a5, 0.35); aura.scale.set(7, 4, 1); aura.position.set(0, 0.8, -0.8); inner.add(aura);

  function newSeries() {
    let walk = 0;
    bars.forEach((b, i) => {
      const r = -14 + Math.random() * 40 + (i * 0.3);
      walk = r;
      b.tg = Math.max(-20, Math.min(30, walk)) * U;
      const cr = Math.max(FLOOR, Math.min(CAP, walk));
      b.ts = cr * U; b.capped = walk >= CAP;
    });
  }
  newSeries();
  let next = 4.5;
  window.addEventListener('bot:poke', () => { newSeries(); next = performance.now() / 1000 + 4.5; });

  function update(t, dt, s) {
    const damp = (k) => 1 - Math.exp(-dt * k);
    if (t > next) { newSeries(); next = t + 4.5; }
    bars.forEach((b, i) => {
      b.g += (b.tg - b.g) * damp(3 + i * 0.15); b.s += (b.ts - b.s) * damp(3 + i * 0.15);
      b.ghost.scale.y = Math.abs(b.g) < 0.002 ? 0.002 : b.g;
      b.solid.scale.y = Math.max(b.s, 0.004);
      b.solid.material = b.capped && b.s > CAP * U * 0.95 ? capMat : solidMat;
    });
    inner.position.y = -0.55 + Math.sin(t * 1.0) * 0.06;
    inner.rotation.y += ((-0.38 + s.side * 0.5 + s.mx * 0.45 + Math.sin(t * 0.45) * 0.14 + s.scroll * Math.PI * 0.9 + s.spin) - inner.rotation.y) * (s.poke >= 0 ? 1 : damp(4));
    inner.rotation.x += ((0.2 + s.my * 0.18) - inner.rotation.x) * damp(5);
    hb.userData.ring.scale.setScalar(1 + Math.sin(t * 1.6) * 0.04);
  }
  return { root, height, update };
}
