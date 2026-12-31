// Ferramentas de construção: texturas desenhadas em canvas, materiais, blocos e móveis.
import * as THREE from '../vendor/three.module.min.js';

// aparelho de toque: texturas pela metade, luz e sombra mais simples
export const LEVE = matchMedia('(pointer: coarse)').matches;
// devolve a vez para a página a cada poucos milissegundos, para nada congelar enquanto o prédio é montado
let vez = 0; export const folga = async (forca) => { if (!forca && performance.now() - vez < 10) return; await new Promise(r => setTimeout(r)); vez = performance.now(); };

let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const srgb = (c, aniso = LEVE ? 2 : 8) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
export function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c;
}
// no celular o desenho é o mesmo, em metade do tamanho
const desenho = (w, h, draw) => { const k = LEVE && Math.max(w, h) >= 512 ? 0.5 : 1; return canvas(w * k, h * k, g => { g.scale(k, k); draw(g, w, h); }); };
export const picture = (w, h, draw) => srgb(desenho(w, h, draw));
const tiled = (w, h, mx, my, draw) => { const t = srgb(desenho(w, h, draw)); t.repeat.set(1 / mx, 1 / my); return t; };

const speckle = (g, w, h, n, a, r = 1.5) => {
  if (LEVE) { n = n >> 1; r *= 1.4; }
  g.save(); const base = g.globalAlpha;
  for (let i = 0; i < n; i++) { g.fillStyle = rnd() > 0.5 ? '#fff' : '#000'; g.globalAlpha = base * a * rnd(); g.fillRect(rnd() * w, rnd() * h, r * (0.4 + rnd()), r * (0.4 + rnd())); }
  g.restore();
};
const clouds = (g, w, h, n, a, rmax) => {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = rmax * (0.3 + rnd() * 0.7), c = rnd() > 0.5 ? 255 : 0;
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue;
      const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      q.addColorStop(0, `rgba(${c},${c},${c},${a})`); q.addColorStop(1, `rgba(${c},${c},${c},0)`);
      g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
    }
  }
};
const mineral = (base, a = 0.05) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); clouds(g, w, h, 60, a, w * 0.3); speckle(g, w, h, 2500, 0.06); };
const grain = (base, planks, horizontal) => (g, w, h) => {
  if (horizontal) { g.translate(w, 0); g.rotate(Math.PI / 2); [w, h] = [h, w]; }
  const pw = w / planks;
  for (let p = 0; p < planks; p++) {
    const k = 0.9 + rnd() * 0.18;
    g.fillStyle = `rgb(${base.map(v => Math.round(Math.min(255, v * k))).join()})`; g.fillRect(p * pw, 0, pw + 1, h);
    g.save(); g.beginPath(); g.rect(p * pw, 0, pw, h); g.clip();
    for (let i = 0; i < 46; i++) {
      const x = p * pw + rnd() * pw, amp = 2 + rnd() * 5, f = 1 + Math.floor(rnd() * 2);
      g.strokeStyle = rnd() > 0.35 ? `rgba(92,48,14,${0.05 + rnd() * 0.16})` : `rgba(255,226,180,${rnd() * 0.16})`;
      g.lineWidth = 0.6 + rnd() * 2.4; g.beginPath();
      for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y / h * Math.PI * 2 * f + i) * amp, y);
      g.stroke();
    }
    g.restore(); g.fillStyle = 'rgba(50,24,6,.4)'; g.fillRect(p * pw, 0, 1.2, h);
  }
};
const bricks = (tones, mortar) => (g, w, h) => {
  g.fillStyle = mortar; g.fillRect(0, 0, w, h);
  const rows = 14, cols = 5, bh = h / rows, bw = w / cols;
  for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) {
    const k = Math.floor(rnd() * tones.length), t = tones[c < 0 || c === cols ? 0 : k], x = c * bw + (r % 2 ? bw / 2 : 0);
    g.fillStyle = t; g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
    g.fillStyle = 'rgba(255,220,190,.10)'; g.fillRect(x + 2, r * bh + 2, bw - 4, 3);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 2, r * bh + bh - 5, bw - 4, 3);
  }
  speckle(g, w, h, 5000, 0.12);
};

export async function makeMaterials() {
  const std = o => new THREE.MeshStandardMaterial(o);
  const R = {
    paint: () => std({ vertexColors: true, roughness: 0.62 }),
    metal: () => std({ vertexColors: true, roughness: 0.34, metalness: 0.75 }),
    soft: () => std({ vertexColors: true, roughness: 0.95 }),
    concrete: () => std({ map: tiled(1024, 1024, 5, 5, mineral('#8c8780', 0.07)), roughness: 0.38, envMapIntensity: 0.9 }),
    plaster: () => std({ map: tiled(512, 512, 4, 4, mineral('#dcd3c6', 0.035)), roughness: 0.9 }),
    white: () => std({ map: tiled(256, 256, 4, 4, mineral('#ece9e3', 0.015)), roughness: 0.9 }),
    raw: () => std({ map: tiled(512, 512, 3, 3, mineral('#9a948b', 0.045)), roughness: 0.95 }),
    stone: () => std({ map: tiled(512, 512, 1.6, 1.6, mineral('#c9c4bc', 0.07)), roughness: 0.45 }),
    wood: () => std({ map: tiled(1024, 1024, 1.6, 2.6, grain([200, 160, 116], 7)), roughness: 0.6 }),
    woodT: () => std({ map: tiled(1024, 512, 2.4, 0.9, grain([196, 152, 106], 5, true)), roughness: 0.5 }),
    slat: () => std({ map: tiled(256, 64, 0.32, 1, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = '#1b1310'; g.fillRect(i * 64, 0, 64, h); g.fillStyle = '#8c5430'; g.fillRect(i * 64 + 10, 0, 44, h); g.fillStyle = '#a5663d'; g.fillRect(i * 64 + 14, 0, 12, h); } }), roughness: 0.6 }),
    brick: () => std({ map: tiled(1024, 1024, 1.3, 1.12, bricks(['#a86a4e', '#b27659', '#9a5f47', '#bb8263', '#a87053'], '#a39483')), roughness: 0.95 }),
    brickD: () => std({ map: tiled(1024, 1024, 1.3, 1.12, bricks(['#6b3a28', '#7a4430', '#5d3223', '#84492f', '#70402c'], '#3a2c25')), roughness: 0.95 }),
    carpet: () => std({ map: tiled(512, 512, 1.4, 1.4, (g, w, h) => { mineral('#5b5b5f', 0.03)(g, w, h); speckle(g, w, h, 26000, 0.3, 2.6); }), roughness: 1 }),
    carpetD: () => std({ map: tiled(512, 512, 1.4, 1.4, (g, w, h) => { mineral('#6d6a68', 0.04)(g, w, h); speckle(g, w, h, 26000, 0.34, 3); }), roughness: 1 }),
    tile: () => std({ map: tiled(512, 512, 0.9, 0.6, (g, w, h) => { g.fillStyle = '#22463c'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const k = rnd(); g.fillStyle = `rgb(${46 + k * 34},${108 + k * 36},${92 + k * 34})`; g.fillRect(c * 128 + (r % 2 ? 64 : 0) + 2, r * 64 + 2, 124, 60); } }), roughness: 0.18 }),
    hedge: () => std({ map: tiled(512, 512, 1.6, 1.6, (g, w, h) => { g.fillStyle = '#0e1a0d'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const k = rnd(); g.fillStyle = `rgba(${26 + k * 44},${52 + k * 66},${22 + k * 26},.85)`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 3 + k * 5, 2 + k * 2.5, rnd() * 3, 0, 7); g.fill(); } }), roughness: 1 }),
    asphalt: () => std({ map: tiled(1024, 1024, 5, 5, (g, w, h) => { g.fillStyle = '#4b4a4d'; g.fillRect(0, 0, w, h); speckle(g, w, h, 42000, 0.13, 2); }), roughness: 0.92 }),
    felt: () => std({ map: tiled(256, 256, 0.7, 0.7, (g, w, h) => { mineral('#b8b0a6', 0.04)(g, w, h); speckle(g, w, h, 9000, 0.22, 2); }), roughness: 1 }),
    marble: () => std({ map: tiled(512, 512, 1.4, 1.4, (g, w, h) => { mineral('#2f5a48', 0.12)(g, w, h); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(214,232,220,${0.08 + rnd() * 0.3})`; g.lineWidth = 0.6 + rnd() * 2.5; let x = rnd() * w, y = 0; g.beginPath(); g.moveTo(x, y); while (y < h) g.lineTo(x += (rnd() - 0.45) * 50, y += 30); g.stroke(); } }), roughness: 0.14 }),
    leaf: () => std({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }),
    porc: () => std({ map: tiled(1024, 1024, 2.4, 2.4, (g, w, h) => { mineral('#a9a8a5', 0.03)(g, w, h); g.fillStyle = 'rgba(110,104,96,.55)'; for (const q of [0, 512]) { g.fillRect(q, 0, 3, h); g.fillRect(0, q, w, 3); } }), roughness: 0.24, envMapIntensity: 1 }),
    ceram: () => std({ map: tiled(512, 512, 1.8, 1.8, (g, w, h) => { mineral('#d8cfba', 0.02)(g, w, h); g.fillStyle = 'rgba(150,140,120,.35)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }), roughness: 0.35 }),
    louver: () => std({ map: tiled(64, 512, 1, 0.56, (g, w, h) => { for (let i = 0; i < 8; i++) { const q = g.createLinearGradient(0, i * 64, 0, i * 64 + 64); q.addColorStop(0, '#0a0a0b'); q.addColorStop(0.22, '#17181a'); q.addColorStop(0.75, '#2b2c2f'); q.addColorStop(0.9, '#4a4b4f'); q.addColorStop(1, '#0c0c0d'); g.fillStyle = q; g.fillRect(0, i * 64, w, 64); } }), roughness: 0.42 }),
    carv: () => std({ map: tiled(1024, 1024, 1.6, 2.6, grain([158, 138, 122], 9)), roughness: 0.55 }),
    fosco: () => std({ color: 0xdfe5e8, roughness: 0.3 }),
    black: () => std({ color: 0x17181a, roughness: 0.7 }), graphite: () => std({ color: 0x46494d, roughness: 0.85 }),
    deck: () => std({ map: tiled(512, 256, 1.2, 0.6, (g, w, h) => { g.fillStyle = '#2b2c2f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = '#1b1c1e'; g.fillRect(0, i * 64, w, 26); g.fillStyle = '#3a3b3f'; g.fillRect(0, i * 64 + 26, w, 3); } g.fillStyle = 'rgba(0,0,0,.55)'; for (let x = 4; x < w; x += 10) for (let y = 34; y < h; y += 10) if (y % 64 > 30) g.fillRect(x, y, 4, 4); }), roughness: 0.8 }),
    clad: () => std({ map: tiled(64, 256, 1, 1.2, (g, w, h) => { g.fillStyle = '#1b1b1e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { g.fillStyle = '#26262a'; g.fillRect(0, i * h / 12, w, 12); g.fillStyle = '#0e0e10'; g.fillRect(0, i * h / 12 + 16, w, 3); } }), roughness: 0.6 }),
    glass: () => std({ color: 0xcfe0dc, transparent: true, opacity: 0.13, roughness: 0.06, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide }),
    reed: () => std({ color: 0x8a7f74, transparent: true, opacity: 0.5, roughness: 0.35, depthWrite: false, side: THREE.DoubleSide }),
    warm: () => new THREE.MeshBasicMaterial({ color: 0xffe9c8, toneMapped: false }),
    cool: () => new THREE.MeshBasicMaterial({ color: 0xfff8ec, toneMapped: false }),
    tv: () => std({ color: 0x050607, roughness: 0.16, metalness: 0.2 }),
  };
  const M = {}; for (const k in R) { M[k] = R[k](); await folga(); }
  return M;
}
const NOCAST = new Set(['glass', 'reed', 'warm', 'cool', 'felt', 'carpet', 'carpetD', 'asphalt']);

const col = new THREE.Color();
const V = new THREE.Vector3(), N = new THREE.Vector3(), NM = new THREE.Matrix3();
const ID = new THREE.Matrix4();
export const at = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));

// Junta peças que usam o mesmo material em uma malha só
export class Batch {
  constructor() { this.m = new Map(); }
  add(mat, geom, matrix = ID, color = '#ffffff') {
    const g = geom.index ? geom.toNonIndexed() : geom;
    const P = g.attributes.position, Nn = g.attributes.normal, C = g.attributes.color;
    let b = this.m.get(mat); if (!b) this.m.set(mat, b = { p: [], n: [], u: [], c: [] });
    NM.getNormalMatrix(matrix); col.set(color);
    for (let i = 0; i < P.count; i++) {
      V.fromBufferAttribute(P, i).applyMatrix4(matrix); N.fromBufferAttribute(Nn, i).applyMatrix3(NM).normalize();
      b.p.push(V.x, V.y, V.z); b.n.push(N.x, N.y, N.z);
      const ax = Math.abs(N.x), ay = Math.abs(N.y), az = Math.abs(N.z);
      if (ay > ax && ay > az) b.u.push(V.x, V.z); else if (ax > az) b.u.push(V.z, V.y); else b.u.push(V.x, V.y);
      if (C) b.c.push(C.getX(i), C.getY(i), C.getZ(i)); else b.c.push(col.r, col.g, col.b);
    }
    return this;
  }
  // Caixa por cantos opostos
  box(mat, x0, y0, z0, x1, y1, z1, color, matrix) {
    const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return this.add(mat, g, matrix, color);
  }
  cyl(mat, x, y0, z, y1, r, color, matrix, r2 = r, seg = 20) {
    const g = new THREE.CylinderGeometry(r2, r, y1 - y0, seg); g.translate(x, (y0 + y1) / 2, z); return this.add(mat, g, matrix, color);
  }
  rod(mat, a, b, r, color, matrix) {
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(r, r, D.length(), 6);
    const m = new THREE.Matrix4().compose(A.clone().addScaledVector(D, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()), new THREE.Vector3(1, 1, 1));
    return this.add(mat, g, matrix ? matrix.clone().multiply(m) : m, color);
  }
  slab(mat, x, y, z, w, d, h, r, color, matrix) { // placa de cantos redondos
    const s = new THREE.Shape(), a = w / 2, b = d / 2;
    s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
    return this.extrude(mat, s, x, y, z, h, color, matrix);
  }
  extrude(mat, shape, x, y, z, h, color, matrix) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 10 }); g.rotateX(Math.PI / 2); g.translate(x, y + h, z);
    return this.add(mat, g, matrix, color);
  }
  geometry(b) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    return g;
  }
  async junta(group, M) { // igual ao flush, uma malha por vez
    for (const [k, b] of [...this.m]) { const um = new Batch(); um.m.set(k, b); um.flush(group, M); await folga(); }
    this.m.clear();
  }
  flush(group, M) {
    for (const [k, b] of this.m) {
      const mesh = new THREE.Mesh(this.geometry(b), M[k]);
      mesh.castShadow = !NOCAST.has(k); mesh.receiveShadow = !['warm', 'cool', 'glass', 'reed'].includes(k); mesh.matrixAutoUpdate = false;
      if (k === 'glass' || k === 'reed') mesh.renderOrder = 5;
      group.add(mesh);
    }
    this.m.clear();
  }
}

/* ---------- móveis: cada função devolve um Batch solto, de frente para +z ---------- */
function bent(w, h, t, depth, seg = 8) { // encosto curvo
  const g = new THREE.BoxGeometry(w, h, t, seg, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = p.getX(i) / (w / 2); p.setZ(i, p.getZ(i) + depth * k * k); }
  g.computeVertexNormals(); return g;
}
const K = '#1c1d1f', K2 = '#2a2b2e';
export const F = {
  chair() { // cadeira do auditório: 46 cm de largura, 46 de profundidade, 77 de altura
    const b = new Batch(); b.slab('paint', 0, 0.42, 0.02, 0.43, 0.42, 0.05, 0.1, K2);
    // encosto arredondado no alto, contornado por tubo, como nas fotos
    const e = new THREE.Shape(); e.moveTo(-0.19, 0); e.lineTo(-0.2, 0.15); e.bezierCurveTo(-0.2, 0.27, -0.11, 0.3, 0, 0.3); e.bezierCurveTo(0.11, 0.3, 0.2, 0.27, 0.2, 0.15); e.lineTo(0.19, 0); e.closePath();
    const g = new THREE.ExtrudeGeometry(e, { depth: 0.035, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0.465, -0.225); b.add('paint', g, undefined, K2);
    for (const s of [-1, 1]) { b.rod('paint', [s * 0.218, 0, 0.215], [s * 0.2, 0.42, 0.13], 0.011, K); b.rod('paint', [s * 0.218, 0, -0.215], [s * 0.203, 0.63, -0.21], 0.011, K); b.rod('paint', [s * 0.2, 0.42, 0.13], [s * 0.207, 0.42, -0.21], 0.011, K); }
    return b;
  },
  office() {
    const b = new Batch(); b.slab('paint', 0, 0.45, 0.01, 0.48, 0.46, 0.07, 0.12, '#222326');
    b.add('paint', bent(0.44, 0.5, 0.03, 0.06), at(0, 0.82, -0.25), '#2d2f33'); b.rod('paint', [0, 0.42, -0.1], [0, 0.7, -0.27], 0.022, K);
    for (const s of [-1, 1]) { b.rod('paint', [s * 0.25, 0.48, -0.06], [s * 0.27, 0.66, -0.06], 0.014, K); b.box('paint', s * 0.27 - 0.03, 0.655, -0.16, s * 0.27 + 0.03, 0.68, 0.1, K); }
    b.cyl('paint', 0, 0.1, 0, 0.45, 0.028, K, undefined, 0.028, 8);
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.rod('paint', [0, 0.11, 0], [Math.sin(a) * 0.28, 0.07, Math.cos(a) * 0.28], 0.018, K); b.cyl('paint', Math.sin(a) * 0.28, 0, Math.cos(a) * 0.28, 0.055, 0.026, K, undefined, 0.026, 8); }
    return b;
  },
  stool(seat = K2, back = K2) { // banqueta alta
    const b = new Batch(); b.slab('paint', 0, 0.72, 0, 0.4, 0.4, 0.035, 0.09, seat); b.add('paint', bent(0.4, 0.2, 0.022, 0.06), at(0, 0.87, -0.2), back);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.rod('paint', [s * 0.2, 0, t * 0.2], [s * 0.15, 0.73, t * 0.14], 0.01, K);
    for (const [p, q] of [[[-0.18, 0.28, 0.18], [0.18, 0.28, 0.18]], [[-0.18, 0.28, -0.18], [0.18, 0.28, -0.18]], [[-0.18, 0.28, -0.18], [-0.18, 0.28, 0.18]], [[0.18, 0.28, -0.18], [0.18, 0.28, 0.18]]]) b.rod('paint', p, q, 0.008, K);
    return b;
  },
  concha(c = '#1b1c1e') { // banqueta alta de concha com pé de trenó, como as do bar
    const b = new Batch(); b.slab('paint', 0, 0.73, 0.01, 0.42, 0.38, 0.03, 0.12, c); b.add('paint', bent(0.42, 0.17, 0.022, 0.09), at(0, 0.83, -0.17), c);
    for (const s of [-1, 1]) { b.add('paint', new THREE.BoxGeometry(0.02, 0.09, 0.24), at(s * 0.2, 0.785, -0.07), c); for (const t of [-1, 1]) b.rod('paint', [s * 0.21, 0.01, t * 0.2], [s * 0.15, 0.74, t * 0.13], 0.009, K); b.rod('paint', [s * 0.21, 0.01, -0.2], [s * 0.21, 0.01, 0.2], 0.009, K); }
    for (const t of [-1, 1]) b.rod('paint', [-0.19, 0.26, t * 0.18], [0.19, 0.26, t * 0.18], 0.008, K);
    return b;
  },
  bistro() { // cadeira de madeira do café
    const b = new Batch(); b.cyl('soft', 0, 0.43, 0, 0.49, 0.2, '#e4dfd4'); b.add('paint', bent(0.42, 0.17, 0.02, 0.09), at(0, 0.74, -0.22), '#a8703a');
    for (const s of [-1, 1]) { b.rod('paint', [s * 0.18, 0, 0.16], [s * 0.15, 0.44, 0.12], 0.011, K); b.rod('paint', [s * 0.19, 0, -0.18], [s * 0.17, 0.78, -0.17], 0.011, K); }
    return b;
  },
  armchair(c = '#b5672c') {
    const b = new Batch(); b.slab('soft', 0, 0.36, 0.04, 0.6, 0.56, 0.13, 0.14, c); b.add('soft', bent(0.72, 0.46, 0.09, 0.2, 12), at(0, 0.62, -0.26), c);
    for (const s of [-1, 1]) { b.box('soft', s * 0.33 - 0.045, 0.4, -0.16, s * 0.33 + 0.045, 0.58, 0.26, c); b.rod('paint', [s * 0.32, 0, 0.3], [s * 0.36, 0.52, 0.2], 0.013, K); b.rod('paint', [s * 0.32, 0, -0.32], [s * 0.36, 0.52, -0.2], 0.013, K); }
    return b;
  },
  desk() { // mesa do auditório, com rodízio
    const b = new Batch(); b.box('paint', -0.88, 0.715, -0.22, 0.88, 0.74, 0.22, '#26272a'); b.box('paint', -0.7, 0.5, 0.14, 0.7, 0.68, 0.155, '#202124');
    for (const s of [-1, 1]) { b.rod('paint', [s * 0.78, 0.71, 0], [s * 0.78, 0.09, 0], 0.02, K); b.rod('paint', [s * 0.78, 0.09, -0.22], [s * 0.78, 0.09, 0.22], 0.016, K); for (const t of [-1, 1]) b.add('paint', new THREE.SphereGeometry(0.036, 8, 6), at(s * 0.78, 0.036, t * 0.21), K); }
    return b;
  },
  // mesa redonda com toalha até o chão; preta no auditório, como nos eventos, e clara no almoço da recepção
  banquet(cloth = '#efece5', work = false) {
    const b = new Batch(), g = new THREE.CylinderGeometry(0.75, 0.8, 0.74, 40, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + 0.045 * Math.sin(a * 13); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals(); g.translate(0, 0.37, 0); b.add('paint', g, undefined, cloth);
    if (work) for (let i = 0; i < 5; i++) { // água, caderno e prisma de nome
      const a = i * 1.2566 + 0.3, s = Math.sin(a), c = Math.cos(a), m = at(s * 0.5, 0.74, c * 0.5, a);
      b.box('paint', -0.1, 0, -0.07, 0.1, 0.012, 0.07, i % 2 ? '#e9e6df' : '#2c2d31', m); b.cyl('paint', s * 0.3 + c * 0.1, 0.74, c * 0.3 - s * 0.1, 0.92, 0.028, '#c9d9e2', undefined, 0.024, 8); b.cyl('paint', s * 0.3 + c * 0.1, 0.92, c * 0.3 - s * 0.1, 0.945, 0.014, '#2451a6', undefined, 0.014, 8);
    } else { b.cyl('paint', 0, 0.74, 0, 0.86, 0.05, '#00602e', undefined, 0.07); for (let i = 0; i < 12; i++) b.add('paint', new THREE.SphereGeometry(0.045, 7, 5), at(Math.sin(i * 2.4) * 0.07, 0.9 + (i % 3) * 0.035, Math.cos(i * 2.4) * 0.07), i % 3 ? '#4f8c46' : '#e9e3d2'); }
    return b;
  },
  round() { const b = new Batch(); b.cyl('paint', 0, 0.71, 0, 0.735, 0.38, '#d9d4cb', undefined, 0.38, 28); b.cyl('paint', 0, 0.02, 0, 0.71, 0.03, K); b.cyl('paint', 0, 0, 0, 0.02, 0.22, K); return b; },
  mesaPosta(r) { // mesa de buffet de 2,4 m com toalha até o chão; a frente é +z
    const b = new Batch(), p = (...a) => b.box('paint', ...a); p(-1.2, 0, -0.36, 1.2, 0.86, 0.36, '#f4f1ea'); p(-1.22, 0.86, -0.38, 1.22, 0.885, 0.38, '#ffffff'); p(-1.205, 0.62, 0.36, 1.205, 0.86, 0.366, '#00602e'); for (let i = -9; i <= 9; i++) p(i * 0.125 - 0.006, 0.02, 0.36, i * 0.125 + 0.006, 0.6, 0.368, '#dcd7cb');
    for (const s of [-1, 1]) b.cyl('paint', s * 0.0 + s * 1.05, 0.885, -0.24, 1.0, 0.06, '#33353a', undefined, 0.07, 10); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) leafAt(b, s * 1.05, 1.05 + rnd() * 0.14, -0.24, 0.16, 0.09, i * 0.9, 0.5 + rnd(), green());
    r(b, p); return b;
  },
  buffet() { // almoço: réchauds, saladas e pratos
    return F.mesaPosta((b, p) => {
      for (const x of [-0.72, -0.16, 0.4]) { p(x - 0.24, 0.93, -0.16, x + 0.24, 1.02, 0.18, '#c9cdd0'); b.cyl('paint', x - 0.18, 0.885, 0.0, 0.93, 0.03, K); b.cyl('paint', x + 0.18, 0.885, 0.0, 0.93, 0.03, K); p(x - 0.21, 1.02, -0.13, x + 0.21, 1.03, 0.15, ['#b5562a', '#e2b45a', '#7d9a3c'][Math.round((x + 0.72) / 0.56)]); p(x - 0.24, 1.03, -0.2, x + 0.24, 1.3, -0.16, '#dfe3e5'); p(x - 0.08, 1.2, -0.16, x + 0.08, 1.22, -0.12, K); }
      for (let i = 0; i < 8; i++) b.cyl('paint', 0.92, 0.89 + i * 0.016, 0.12, 0.902 + i * 0.016, 0.125, i % 2 ? '#ffffff' : '#e4e0d6', undefined, 0.125, 18);
      b.cyl('paint', -1.05, 0.885, 0.14, 0.97, 0.08, '#fbfaf7', undefined, 0.13, 16); b.cyl('paint', -1.05, 0.95, 0.14, 0.99, 0.11, '#5f8f35', undefined, 0.06, 12);
    });
  },
  cafe() { // coffee break: garrafas térmicas, xícaras, sucos, salgados e frutas
    return F.mesaPosta((b, p) => {
      for (const x of [-0.82, -0.62]) { b.cyl('paint', x, 0.885, -0.08, 1.2, 0.07, '#b9bec2', undefined, 0.065, 14); b.cyl('paint', x, 1.2, -0.08, 1.25, 0.055, K, undefined, 0.04, 12); p(x - 0.015, 1.12, -0.02, x + 0.015, 1.15, 0.06, K); }
      for (let i = 0; i < 8; i++) { const x = -0.92 + (i % 4) * 0.115, z = 0.12 + (i >> 2) * 0.12; b.cyl('paint', x, 0.885, z, 0.895, 0.05, '#ffffff', undefined, 0.05, 12); b.cyl('paint', x, 0.895, z, 0.95, 0.024, '#ffffff', undefined, 0.036, 12); }
      for (const [x, y, c] of [[-0.18, 0.96, '#d79a4b'], [0.22, 0.96, '#8a4a25']]) { b.cyl('paint', x, 0.885, 0.1, y, 0.03, '#c9cdd0'); b.cyl('paint', x, y, 0.1, y + 0.015, 0.18, '#f1eee6', undefined, 0.18, 22); for (let i = 0; i < 12; i++) { const a = i * 0.5236, q = i % 2 ? 0.13 : 0.07; b.cyl('paint', x + Math.cos(a) * q, y + 0.015, 0.1 + Math.sin(a) * q, y + 0.055, 0.03, c, undefined, 0.022, 8); } }
      for (const [x, c] of [[0.62, '#f0922b'], [0.8, '#c8324a']]) { b.cyl('paint', x, 0.93, -0.08, 1.2, 0.075, c, undefined, 0.075, 14); b.cyl('paint', x, 0.885, -0.08, 0.93, 0.08, K); b.cyl('paint', x, 1.2, -0.08, 1.23, 0.08, '#d7dadc', undefined, 0.05, 14); }
      for (let i = 0; i < 9; i++) b.cyl('paint', 0.62 + (i % 5) * 0.09, 0.885, 0.14 + (i / 5 | 0) * 0.1, 0.99, 0.024, '#dfe8ea', undefined, 0.03, 8);
      for (let i = 0; i < 9; i++) b.cyl('paint', 0.02 + Math.cos(i * 0.7) * 0.1, 0.9, -0.2 + Math.sin(i * 0.7) * 0.07, 0.97, 0.035, ['#d8342c', '#f1b32e', '#6f9b32'][i % 3], undefined, 0.03, 8);
    });
  },
  agua() { // aparador estreito de café e água para o público se servir; a frente é +z
    const b = new Batch(), p = (...a) => b.box('paint', ...a); p(-0.88, 0, -0.2, 0.88, 0.86, 0.2, '#f4f1ea'); p(-0.9, 0.86, -0.22, 0.9, 0.885, 0.22, '#ffffff'); p(-0.885, 0.64, 0.2, 0.885, 0.86, 0.206, '#00602e'); for (let i = -6; i <= 6; i++) p(i * 0.135 - 0.006, 0.02, 0.2, i * 0.135 + 0.006, 0.62, 0.208, '#dcd7cb');
    for (const x of [-0.74, -0.55]) { b.cyl('paint', x, 0.885, -0.07, 1.2, 0.07, '#b9bec2', undefined, 0.065, 14); b.cyl('paint', x, 1.2, -0.07, 1.25, 0.055, K, undefined, 0.04, 12); p(x - 0.015, 1.12, -0.01, x + 0.015, 1.15, 0.07, K); }
    for (let i = 0; i < 8; i++) { const x = -0.4 + (i % 4) * 0.105, z = -0.08 + (i >> 2) * 0.14; b.cyl('paint', x, 0.885, z, 0.895, 0.048, '#ffffff', undefined, 0.048, 12); b.cyl('paint', x, 0.895, z, 0.95, 0.024, '#ffffff', undefined, 0.035, 12); }
    p(-0.42, 0.885, 0.13, -0.1, 0.92, 0.19, '#5a3b22');
    b.cyl('paint', 0.18, 0.885, -0.06, 0.93, 0.085, K); b.cyl('paint', 0.18, 0.93, -0.06, 1.24, 0.08, '#bfe0ea', undefined, 0.08, 16); b.cyl('paint', 0.18, 1.24, -0.06, 1.27, 0.083, '#d7dadc', undefined, 0.05, 14); p(0.165, 0.95, 0.01, 0.195, 0.98, 0.07, '#8e9497');
    for (let i = 0; i < 15; i++) { const x = 0.38 + (i % 5) * 0.095, z = -0.13 + (i / 5 | 0) * 0.1; b.cyl('paint', x, 0.885, z, 1.05, 0.03, '#cfe4ee', undefined, 0.028, 8); b.cyl('paint', x, 0.95, z, 1.0, 0.0312, '#00602e', undefined, 0.0305, 8); b.cyl('paint', x, 1.05, z, 1.09, 0.014, '#2f7fc0', undefined, 0.014, 8); }
    for (let i = 0; i < 4; i++) b.cyl('paint', 0.08 + i * 0.07, 0.885, 0.13, 0.98, 0.024, '#e8f0f2', undefined, 0.03, 8);
    return b;
  },
  balcao() { // comida servida em cima do balcão do bar, a 1,08 m do chão; a frente é +z
    const b = new Batch(), p = (...a) => b.box('paint', ...a), y = 1.08; p(-0.72, y, -0.3, 0.72, y + 0.008, 0.3, '#f4f1ea');
    for (const [x, c] of [[-0.42, '#c8642f'], [0.1, '#e2b45a']]) { p(x - 0.22, y + 0.045, -0.16, x + 0.22, y + 0.13, 0.18, '#c9cdd0'); for (const s of [-1, 1]) b.cyl('paint', x + s * 0.17, y, 0, y + 0.045, 0.03, K); p(x - 0.19, y + 0.13, -0.13, x + 0.19, y + 0.14, 0.15, c); p(x - 0.22, y + 0.14, -0.2, x + 0.22, y + 0.38, -0.16, '#dfe3e5'); }
    b.cyl('paint', 0.53, y, 0.02, y + 0.09, 0.03, '#c9cdd0'); b.cyl('paint', 0.53, y + 0.09, 0.02, y + 0.105, 0.17, '#ffffff', undefined, 0.17, 22); for (let i = 0; i < 12; i++) { const a = i * 0.5236, q = i % 2 ? 0.12 : 0.06; b.cyl('paint', 0.53 + Math.cos(a) * q, y + 0.105, 0.02 + Math.sin(a) * q, y + 0.15, 0.03, i % 3 ? '#8a4a25' : '#d8342c', undefined, 0.022, 8); }
    return b;
  },
  runway() { const b = new Batch(); b.box('paint', -0.8, 0, -3, 0.8, 0.3, 3, '#c99a63'); b.box('paint', -0.82, 0.02, -3.02, 0.82, 0.05, 3.02, '#fff1d6'); return b; },
  high() { const b = new Batch(); b.cyl('paint', 0, 1.06, 0, 1.09, 0.34, '#eceae4', undefined, 0.34, 28); b.cyl('paint', 0, 0.02, 0, 1.06, 0.03, K); b.cyl('paint', 0, 0, 0, 0.02, 0.23, K); b.cyl('paint', 0, 1.09, 0, 1.2, 0.03, '#67c465', undefined, 0.035, 10); return b; },
};
// Copia um móvel para dentro do lote do ambiente
export function place(batch, piece, x, y, z, ry = 0, s = 1) {
  const m = at(x, y, z, ry, s);
  for (const [k, b] of piece.m) batch.add(k, piece.geometry(b), m);
}
export const merged = piece => { const all = { p: [], n: [], u: [], c: [] }; for (const b of piece.m.values()) for (const k in all) for (const v of b[k]) all[k].push(v); return piece.geometry(all); };

const leafGeo = (() => { const g = new THREE.PlaneGeometry(1, 1, 2, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5, w = Math.sin(Math.min(1, v * 1.02) * Math.PI) * 0.9 + 0.06; p.setX(i, p.getX(i) * w); p.setZ(i, Math.abs(p.getX(i)) * 0.35 - v * v * 0.35); p.setY(i, v); } g.computeVertexNormals(); return g; })();
const E = new THREE.Euler(), QT = new THREE.Quaternion();
export function leafAt(b, x, y, z, len, wid, yaw, tilt, color) {
  E.set(tilt, yaw, 0, 'YXZ'); QT.setFromEuler(E);
  b.add('leaf', leafGeo, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), QT, new THREE.Vector3(wid, len, wid)), color);
}
const GREENS = ['#3f7a34', '#4f8f3d', '#356b30', '#5d9c45', '#2f5f2c'];
export const green = () => GREENS[Math.floor(rnd() * GREENS.length)];
export function plant(b, x, y, z, s = 1, pot = '#d8d3c9') {
  b.cyl('paint', x, y, z, y + 0.38 * s, 0.15 * s, pot, undefined, 0.18 * s);
  b.rod('paint', [x, y + 0.3 * s, z], [x + 0.03, y + 1.1 * s, z], 0.014 * s, '#5a4630');
  for (let i = 0; i < 26; i++) { const h = 0.5 + rnd() * 0.75; leafAt(b, x, y + h * s, z, (0.3 + rnd() * 0.2) * s, 0.22 * s, i * 2.4, 0.5 + rnd() * 0.8, green()); }
}
export function vines(b, x0, y0, z0, x1, y1, z1, n, s = 0.1) {
  for (let i = 0; i < n; i++) leafAt(b, x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), z0 + rnd() * (z1 - z0), s * (0.7 + rnd() * 0.7), s * 0.7, rnd() * 6.3, 0.4 + rnd() * 2.2, green());
}

/* ---------- planos com arte, brilho e sombra de contato ---------- */
export function sign(group, tex, x, y, z, w, h, ry, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.alpha, toneMapped: false, depthWrite: !o.alpha, color: o.dim ? new THREE.Color(o.dim, o.dim, o.dim) : 0xffffff }));
  m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = o.alpha ? 2 : 0; group.add(m); return m;
}
const fade = picture(8, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.5)'); q.addColorStop(0.6, 'rgba(255,255,255,.13)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
const blob = picture(128, 128, (g, w) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.4, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
fade.wrapS = fade.wrapT = blob.wrapS = blob.wrapT = THREE.ClampToEdgeWrapping;
export function glow(group, x, y, z, w, h, rot, color = 0xffd9a0, op = 0.5, round = false) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: round ? blob : fade, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.set(rot[0], rot[1], rot[2] || 0, 'YXZ'); m.renderOrder = 1; group.add(m); return m;
}
const aoMat = new THREE.MeshBasicMaterial({ map: fade, color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false });
export function ao(group, x0, z0, x1, z1, y, d = 0.7) {
  const H = Math.PI / 2;
  for (const [x, z, w, r] of [[(x0 + x1) / 2, z0 + d / 2, x1 - x0, 0], [(x0 + x1) / 2, z1 - d / 2, x1 - x0, 2 * H], [x0 + d / 2, (z0 + z1) / 2, z1 - z0, H], [x1 - d / 2, (z0 + z1) / 2, z1 - z0, -H]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), aoMat); m.rotation.set(-H, r, 0, 'YXZ'); m.position.set(x, y + 0.006, z); m.renderOrder = 1; group.add(m);
  }
}
export { THREE };
