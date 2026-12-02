/* Home: Nexa, the floating AI assistant bot. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { glowTexture, makeMats, additiveSprite, hologramBase, orbitRing } from './util.js';

export const height = 3.7;

export function create() {
  const glowTex = glowTexture();
  const { shell, dark, plate: plateMat, glow, mint } = makeMats();
  const root = new THREE.Group();
  const inner = new THREE.Group(); root.add(inner);

  inner.add(new THREE.Mesh(new RoundedBoxGeometry(2.3, 1.9, 1.7, 8, 0.62), shell));
  const plate = new THREE.Mesh(new RoundedBoxGeometry(1.84, 1.26, 0.3, 6, 0.4), plateMat); plate.position.set(0, 0.02, 0.78); inner.add(plate);

  const eyes = new THREE.Group(); eyes.position.set(0, 0.14, 0.96); inner.add(eyes);
  const eyeL = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.2, 6, 14), glow); eyeL.position.x = -0.42;
  const eyeR = eyeL.clone(); eyeR.position.x = 0.42; eyes.add(eyeL, eyeR);
  for (const x of [-0.42, 0.42]) { const s = additiveSprite(glowTex, 0x4dffc0, 0.9); s.scale.set(0.85, 0.85, 1); s.position.set(x, 0, 0.06); eyes.add(s); }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.032, 10, 32, Math.PI), mint); smile.rotation.z = Math.PI; smile.position.set(0, -0.14, 0.945); inner.add(smile);

  const band = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.07, 14, 80, Math.PI), dark); band.scale.set(1, 0.8, 1); band.position.y = 0.02; inner.add(band);
  for (const sx of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.34, 40), dark); cup.rotation.z = Math.PI / 2; cup.position.set(sx * 1.36, 0, 0); inner.add(cup);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.1, 40), shell); pad.rotation.z = Math.PI / 2; pad.position.set(sx * 1.55, 0, 0); inner.add(pad);
    const led = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 40), mint); led.rotation.y = Math.PI / 2; led.position.set(sx * 1.61, 0, 0); inner.add(led);
  }
  const boom = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.55, -0.28, 0.05), new THREE.Vector3(1.48, -0.85, 0.5), new THREE.Vector3(0.85, -1.12, 1.0), new THREE.Vector3(0.38, -1.06, 1.08)
  ]), 28, 0.035, 8), dark); inner.add(boom);
  const mic = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 20), mint); mic.position.set(0.34, -1.05, 1.08); inner.add(mic);

  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 12), dark); ant.position.set(0, 1.2, -0.45); ant.rotation.x = -0.22; inner.add(ant);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 24), glow); antTip.position.set(0, 1.5, -0.52); inner.add(antTip);
  const antGlow = additiveSprite(glowTex); antGlow.position.copy(antTip.position); inner.add(antGlow);

  const holo = new THREE.Group(); root.add(holo);
  const base = hologramBase(-1.75, glowTex); holo.add(base);
  const orbits = [orbitRing(2.55, 1.25, 0.35, 0.5, glowTex, glow), orbitRing(3.0, 1.0, -0.5, -0.32, glowTex, glow), orbitRing(2.15, 1.45, 0.9, 0.75, glowTex, glow)];
  orbits.forEach((o) => holo.add(o));

  let nextBlink = 2.5, blink = -1;
  function update(t, dt, s) {
    const damp = (k) => 1 - Math.exp(-dt * k);
    inner.position.y = Math.sin(t * 1.25) * 0.12 + (s.poke >= 0 ? Math.sin(Math.min(s.poke / 1.3, 1) * Math.PI) * 0.35 : 0);
    inner.rotation.y += ((s.side + s.mx * 0.55 + s.spin) - inner.rotation.y) * (s.poke >= 0 ? 1 : damp(5));
    inner.rotation.x += ((s.my * 0.28 + Math.sin(t * 0.9) * 0.03) - inner.rotation.x) * damp(5);
    inner.rotation.z = Math.sin(t * 0.7) * 0.025;

    eyes.position.x += (s.mx * 0.09 - eyes.position.x) * damp(6);
    eyes.position.y += ((0.14 - s.my * 0.05) - eyes.position.y) * damp(6);
    if (blink < 0 && t > nextBlink) { blink = 0; nextBlink = t + 2.6 + Math.random() * 3; }
    let sy = 1;
    if (blink >= 0) { blink += dt; const b = blink / 0.18; sy = b < 0.5 ? 1 - b * 2 * 0.9 : 0.1 + (b - 0.5) * 2 * 0.9; if (b >= 1) { blink = -1; sy = 1; } }
    eyes.scale.y = Math.max(sy, 0.08);
    const pulse = 0.85 + Math.sin(t * 3) * 0.15 + (s.poke >= 0 ? 0.6 : 0);
    antGlow.scale.setScalar(pulse * 1.1); antTip.scale.setScalar(0.9 + Math.sin(t * 3) * 0.12);
    for (const o of orbits) o.rotation.y += dt * o.userData.speed;
    base.userData.ring.scale.setScalar(1 + Math.sin(t * 1.6) * 0.04);
    base.userData.disc.material.opacity = 0.55 + Math.sin(t * 1.6) * 0.1;
  }
  return { root, height, update };
}
