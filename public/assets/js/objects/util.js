/* Shared helpers for the 3D hero objects. */
import * as THREE from 'three';

export function glowTexture(inner = 'rgba(160,255,215,1)', mid = 'rgba(40,220,160,.35)') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(.35, mid); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

/** Glass-card label texture (rounded dark-green card, mint border, big title + small sub). */
export function cardTexture({ title = '', sub = '', w = 256, h = 256, titleSize = 120, subSize = 26, accent = '#71e8bd' } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, w, h); grad.addColorStop(0, 'rgba(20,72,54,.96)'); grad.addColorStop(1, 'rgba(6,24,17,.96)');
  rr(g, 6, 6, w - 12, h - 12, 38); g.fillStyle = grad; g.fill();
  g.lineWidth = 4; g.strokeStyle = accent; g.globalAlpha = .75; g.stroke(); g.globalAlpha = 1;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#eafff6'; g.font = `700 ${titleSize}px Sora, Montserrat, Arial, sans-serif`;
  g.fillText(title, w / 2, sub ? h * 0.44 : h / 2 + 4);
  if (sub) { g.fillStyle = accent; g.font = `600 ${subSize}px Montserrat, Arial, sans-serif`; g.fillText(sub, w / 2, h * 0.8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Flat text label (transparent background). */
export function textTexture(text, { w = 512, h = 128, size = 64, color = '#bfffe3', weight = 700, align = 'center' } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color;
  g.font = `${weight} ${size}px Sora, Montserrat, Arial, sans-serif`;
  g.fillText(text, align === 'left' ? 8 : w / 2, h / 2 + 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function makeMats() {
  return {
    shell: new THREE.MeshPhysicalMaterial({ color: 0x0b9b6e, metalness: 0.5, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.9 }),
    dark: new THREE.MeshPhysicalMaterial({ color: 0x04100b, metalness: 0.3, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4 }),
    plate: new THREE.MeshPhysicalMaterial({ color: 0x030d09, metalness: 0.1, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.8 }),
    glow: new THREE.MeshBasicMaterial({ color: 0xd9fff0, toneMapped: false }),
    mint: new THREE.MeshBasicMaterial({ color: 0x3df0a8, toneMapped: false }),
  };
}

export function additiveSprite(map, color = 0x4dffc0, opacity = 1) {
  return new THREE.Sprite(new THREE.SpriteMaterial({ map, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity }));
}

/** Soft hologram disc + ring placed under an object. */
export function hologramBase(y, glowTex) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.9, 64), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = y; g.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.018, 8, 96), new THREE.MeshBasicMaterial({ color: 0x71e8bd, transparent: true, opacity: 0.65 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring);
  g.userData = { disc, ring };
  return g;
}

export function orbitRing(radius, tiltX, tiltZ, speed, glowTex, glowMat) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TorusGeometry(radius, 0.012, 8, 160), new THREE.MeshBasicMaterial({ color: 0x71e8bd, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })));
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), glowMat); s.position.set(radius, 0, 0); g.add(s);
  const sg = additiveSprite(glowTex); sg.scale.set(0.5, 0.5, 1); s.add(sg);
  g.rotation.set(tiltX, 0, tiltZ);
  const pivot = new THREE.Group(); pivot.add(g); pivot.userData = { speed }; return pivot;
}
