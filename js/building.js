// O prédio do ALL IN HUB, a partir da planta e das imagens do projeto.
// Metros. x cresce para a rua, z cresce para o palco do auditório, y para cima.
import { LEVE, THREE, Batch, F, place, at, rnd, plant, vines, leafAt, green, picture, sign, glow, ao, makeMaterials, folga } from './kit.js';
import { TIER_X, TIER_H, FUNDOS, arc } from './layouts.js';

export const UP = 3.8, W = 21.5, D = 15;
export const STAIR = { x0: 12.3, x1: 17.4, z0: 0.08, z1: 1.25 };
const H = Math.PI / 2, CG = 3.5, CU = UP + 2.95;

const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export const font = (w, s) => `${w} ${s}px Duplet, sans-serif`;
export function wrap(g, text, x, y, max, lh) {
  let line = '';
  for (const word of text.split(' ')) { if (g.measureText(line + word).width > max && line) { g.fillText(line.trim(), x, y); y += lh; line = ''; } line += word + ' '; }
  g.fillText(line.trim(), x, y); return y + lh;
}

export async function loadArt() {
  const [white, color, dark, symbol] = await Promise.all(['logo-branca', 'logo-verde', 'logo-escura', 'simbolo'].map(n => loadImg(`assets/${n}.png`)));
  await Promise.all([400, 600, 800].map(w => document.fonts.load(font(w, 40), 'Ação'))).catch(() => {});
  const poker = await new THREE.TextureLoader().loadAsync('assets/mesa-poker.jpg').catch(() => null); if (poker) { poker.colorSpace = THREE.SRGBColorSpace; poker.anisotropy = LEVE ? 2 : 8; }
  return { white, color, dark, symbol, poker };
}

export async function build(art) {
  const M = await makeMaterials();
  const G = { ext: new THREE.Group(), g0: new THREE.Group(), g1: new THREE.Group(), stair: new THREE.Group(), cap: new THREE.Group() };
  const solids = [[], []], walls = [[], []], hot = [];
  const b0 = new Batch(), b1 = new Batch(), ex = new Batch(), st = new Batch();
  const solid = (lv, x0, z0, x1, z1) => solids[lv].push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
  const wall = (lv, x0, z0, x1, z1) => { solid(lv, x0, z0, x1, z1); walls[lv].push([x0, z0, x1, z1]); };

  await folga();
  // Parede reta com aberturas. mats = [face do lado menor, face do lado maior]
  function wallX(b, lv, z, x0, x1, mats, y0, y1, open = [], t = 0.06) {
    let a = x0;
    const seg = (p, q, lo, hi) => { if (q - p > 0.01 && hi - lo > 0.01) { b.box(mats[0], p, lo, z - t, q, hi, z); b.box(mats[1], p, lo, z, q, hi, z + t); } };
    for (const [p, q, h = 2.2] of [...open].sort((u, v) => u[0] - v[0])) { seg(a, p, y0, y1); wall(lv, a, z - t, p, z + t); seg(p, q, y0 + h, y1); a = q; }
    seg(a, x1, y0, y1); wall(lv, a, z - t, x1, z + t);
  }
  function wallZ(b, lv, x, z0, z1, mats, y0, y1, open = [], t = 0.06) {
    let a = z0;
    const seg = (p, q, lo, hi) => { if (q - p > 0.01 && hi - lo > 0.01) { b.box(mats[0], x - t, lo, p, x, hi, q); b.box(mats[1], x, lo, p, x + t, hi, q); } };
    for (const [p, q, h = 2.2] of [...open].sort((u, v) => u[0] - v[0])) { seg(a, p, y0, y1); wall(lv, x - t, a, x + t, p); seg(p, q, y0 + h, y1); a = q; }
    seg(a, z1, y0, y1); wall(lv, x - t, a, x + t, z1);
  }
  await folga();
  // Divisória de vidro com montantes pretos
  function glassWall(b, lv, ax, c, p0, p1, y0, y1, open = [], step = 1, band) {
    const box = (m, u0, lo, u1, hi, t, clr) => ax === 'x' ? b.box(m, u0, lo, c - t, u1, hi, c + t, clr) : b.box(m, c - t, lo, u0, c + t, hi, u1, clr);
    let a = p0;
    const run = (p, q) => {
      if (q - p < 0.05) return;
      const n = Math.max(1, Math.round((q - p) / step));
      for (let i = 0; i <= n; i++) { const u = p + (q - p) * i / n; box('paint', u - 0.025, y0, u + 0.025, y1, 0.03, '#1a1b1d'); }
      box('glass', p, y0, q, y1, 0.008); if (band) box('reed', p, y0 + band[0], q, y0 + band[1], 0.012);
      ax === 'x' ? wall(lv, p, c - 0.04, q, c + 0.04) : wall(lv, c - 0.04, p, c + 0.04, q);
    };
    for (const [p, q] of open) { run(a, p); box('paint', p, y0 + 2.2, q, y0 + 2.26, 0.03, '#1a1b1d'); box('glass', p, y0 + 2.26, q, y1, 0.008); a = q; }
    run(a, p1); box('paint', p0, y1 - 0.05, p1, y1, 0.035, '#1a1b1d');
  }
  const led = (b, x0, y0, z0, x1, y1, z1, m = 'warm') => b.box(m, x0, y0, z0, x1, y1, z1);
  const logo = (img, k = 1, halo) => picture(1024 * k, 360 * k, (g, w, h) => { const s = w * 0.86 / img.width, iw = img.width * s, ih = img.height * s; if (halo) { g.shadowColor = halo; g.shadowBlur = 40 * k; g.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih); } g.shadowBlur = 0; g.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih); });

  await folga();
  // banheiros, copa e depósito, conforme a planta: corredor à direita, louças à esquerda
  function vasoEm(b, x, y, z, ry) { const m = at(x, y, z, ry); b.box('paint', -0.19, 0.36, -0.34, 0.19, 0.78, -0.17, '#f6f5f1', m); b.slab('paint', 0, 0, 0.04, 0.24, 0.42, 0.36, 0.1, '#eeede8', m); b.slab('paint', 0, 0.36, 0.06, 0.37, 0.5, 0.05, 0.17, '#fbfaf7', m); b.slab('paint', 0, 0.41, 0.07, 0.25, 0.34, 0.004, 0.12, '#cfd6d6', m); }
  function mictorioEm(b, x, y, z) { b.slab('paint', x, y + 0.42, z - 0.14, 0.3, 0.26, 0.5, 0.1, '#fbfaf7'); b.slab('paint', x, y + 0.921, z - 0.16, 0.2, 0.16, 0.003, 0.07, '#c9d2d2'); }
  function cubaEm(b, x, y, z, r = 0.19) { b.cyl('paint', x, y, z, y + 0.1, r * 0.8, '#fbfaf7', undefined, r, 28); b.cyl('paint', x, y + 0.1, z, y + 0.104, r * 0.82, '#c9d2d2', undefined, r * 0.82, 28); }
  function torneiraEm(b, x, y, z, s) { b.rod('metal', [x, y, z], [x, y + 0.24, z], 0.013, '#d3d6d8'); b.rod('metal', [x, y + 0.24, z], [x + s * 0.15, y + 0.22, z], 0.011, '#d3d6d8'); }
  function banheiros() {
    const X = 1.95, W2 = ['white', 'white'], PRETO = '#1b1c1e';
    // porta de veneziana preta, com placa verde; e porta de vidro fosco dos boxes
    const placa = (tipos, m, x) => tipos.forEach((t, i) => { for (const q of [0, 1]) { const v = new THREE.Vector3(x + (i - (tipos.length - 1) / 2) * 0.17, 1.62, q ? -0.03 : 0.03).applyMatrix4(m), ry = new THREE.Euler().setFromRotationMatrix(m, 'YXZ').y + (q ? Math.PI : 0); sign(G.g0, PICTO(t), v.x, v.y, v.z, 0.15, 0.225, ry); } });
    const porta = (x, z, ry, l = 0.68, tipos) => { const m = at(x, 0, z, ry), p = (...a) => b0.box('paint', ...a, PRETO, m); b0.box('louver', 0.05, 0.07, -0.014, l - 0.05, 2.03, 0.014, undefined, m); p(0, 0.02, -0.02, 0.05, 2.08, 0.02); p(l - 0.05, 0.02, -0.02, l, 2.08, 0.02); p(0.05, 0.02, -0.02, l - 0.05, 0.07, 0.02); p(0.05, 2.03, -0.02, l - 0.05, 2.08, 0.02); for (const s of [-1, 1]) p(l - 0.13, 1.0, s * 0.03 - 0.008, l - 0.02, 1.02, s * 0.03 + 0.008); if (tipos) placa(tipos, m, l / 2); };
    const portaBox = (x, z, ry, l) => { const m = at(x, 0, z, ry), p = (...a) => b0.box('paint', ...a, PRETO, m); b0.box('fosco', 0.02, 0.18, -0.006, l - 0.02, 2.05, 0.006, undefined, m); p(0, 0.18, -0.012, 0.02, 2.05, 0.012); p(l - 0.02, 0.18, -0.012, l, 2.05, 0.012); p(l - 0.1, 0.98, -0.03, l - 0.07, 1.01, 0.03); };
    const lixeira = (x, z) => { b0.box('paint', x - 0.11, 0, z - 0.11, x + 0.11, 0.38, z + 0.11, PRETO); b0.box('paint', x - 0.115, 0.3, z - 0.115, x + 0.115, 0.34, z + 0.115, '#3f8f8a'); }; const papel = (x, y, z, dx, dz) => b0.box('paint', x - dx, y, z - dz, x + dx, y + 0.27, z + dz, PRETO);
    b0.box('porc', 0, -0.1, 4.8, 3.2, 0, D); nc.box('white', 0, CG - 0.02, 1.94, X, CG, 8.34); nc.box('white', 0, CG - 0.02, 8.34, 3.2, CG, D);
    // corredor com teto preto rebaixado e spots
    nc.box('deck', X, 2.86, 1.94, 3.2, 2.9, 8.34); for (let z = 2.6; z < 8.2; z += 1.1) { nc.cyl('paint', 2.55, 2.76, z, 2.86, 0.04, PRETO); nc.cyl('cool', 2.55, 2.755, z, 2.76, 0.032); glow(G.g0, 2.55, 0.012, z, 1.1, 1.1, [-H, 0], 0xfff1dc, 0.22, true); }
    b0.box('white', 0, 0, 1.94, 0.06, CG, D); wall(0, 0, 1.9, 0.08, D); b0.box('white', 0, 0, D - 0.06, 3.2, CG, D); wall(0, 0, D - 0.08, 3.2, D);
    const vaso = (x, z, ry) => vasoEm(b0, x, 0, z, ry), cuba = (x, y, z, r) => cubaEm(b0, x, y, z, r), torneira = (x, y, z) => torneiraEm(b0, x, y, z, 1);
    // copa de apoio, com pia e geladeira
    wallZ(b0, 0, 1.45, 1.94, 4.38, ['white', 'tile'], 0, CG); wallX(b0, 0, 4.38, 0.06, X, W2, 0, CG);
    b0.box('woodT', 0.82, 0, 2.05, 1.38, 0.86, 3.55); b0.box('paint', 0.8, 0.86, 2.03, 1.39, 0.9, 3.57, PRETO); b0.box('metal', 0.92, 0.89, 2.95, 1.3, 0.904, 3.4, '#aeb3b5'); b0.box('paint', 0.8, 0, 3.68, 1.38, 1.72, 4.3, '#f3f3f0'); b0.box('paint', 0.9, 1.72, 3.74, 1.34, 1.98, 4.24, '#e9e9e6');
    // lavatórios do corredor
    b0.box('paint', 1.5, 0.6, 1.98, X + 0.03, 0.84, 4.32, PRETO); b0.box('tile', 1.512, 0.84, 1.98, 1.52, 1.16, 4.32); b0.box('metal', 1.512, 1.16, 2.0, 1.53, 2.25, 4.3, '#b9c6ca'); papel(1.62, 1.4, 4.31, 0.13, 0.06); papel(1.78, 1.4, 2.02, 0.13, 0.06);
    for (let i = 0; i < 4; i++) { const z = 2.38 + i * 0.54; cuba(1.74, 0.84, z, 0.215); b0.rod('metal', [1.52, 1.06, z], [1.68, 1.06, z], 0.013, '#d3d6d8'); b0.rod('metal', [1.68, 1.06, z], [1.68, 1.02, z], 0.012, '#d3d6d8'); }
    // três femininos individuais na lateral do corredor, cada um com vaso e pia; o último é mais largo, com barras de apoio
    const M0 = 8.34, M1 = 11.4, FO = ['fosco', 'fosco'], AZ = (z0, z1) => b0.box('ceram', 0.06, 0, z0 + 0.06, 0.07, 1.9, z1 - 0.06);
    for (const [z0, z1, l] of [[4.38, 5.6, 0.7], [5.6, 6.82, 0.7], [6.82, M0, 0.88]]) {
      const largo = l > 0.8, zm = (z0 + z1) / 2, zp = z0 + 0.14, c0 = z1 - 0.36, zv = largo ? z1 - 0.6 : zm; wallZ(b0, 0, X, z0, z1, W2, 0, CG, [[zp, zp + l, 2.1]], 0.04); porta(X, zp + l - 0.02, H + 0.14, l - 0.04, largo ? ['pcd', 'f'] : ['f']); b0.box('ceram', 0.06, 0, z0 + 0.04, X - 0.04, 1.9, z0 + 0.05); b0.box('ceram', 0.06, 0, z1 - 0.05, X - 0.04, 1.9, z1 - 0.04); for (const q of [zp, zp + l]) b0.box('paint', X - 0.05, 0, q - 0.02, X + 0.05, 2.12, q + 0.02, PRETO); b0.box('paint', X - 0.05, 2.09, zp - 0.02, X + 0.05, 2.13, zp + l + 0.02, PRETO); lixeira(0.22, (largo ? z1 - 0.6 : zm) - 0.36); if (!largo) wallX(b0, 0, z1, 0.06, X, W2, 0, CG, [], 0.04); AZ(z0, z1);
      vaso(0.42, zv, H); if (largo) { b0.box('paint', 1.0, 0.76, c0, 1.6, 0.8, z1 - 0.05, PRETO); cuba(1.3, 0.8, c0 + 0.16, 0.14); }
    }
    for (const q of [[[0.1, 0.75, M0 - 0.12], [0.95, 0.75, M0 - 0.12]], [[0.09, 0.75, M0 - 1.05], [0.75, 0.75, M0 - 1.05]]]) b0.rod('metal', ...q, 0.018, '#c9cccd');
    // masculino compartilhado, de frente para o corredor: dois boxes, três mictórios no fundo e pias
    wallX(b0, 0, M0, 0.06, 3.14, W2, 0, CG, [[2.15, 2.95, 2.1]], 0.04); porta(2.17, M0, -0.2 - H, 0.76, ['m']); for (const q of [2.15, 2.95]) b0.box('paint', q - 0.02, 0, M0 - 0.05, q + 0.02, 2.12, M0 + 0.05, PRETO); b0.box('paint', 2.13, 2.09, M0 - 0.05, 2.97, 2.13, M0 + 0.05, PRETO); AZ(M0, M1);
    for (const z of [9.3, 10.22]) wallX(b0, 0, z, 0.06, 1.35, FO, 0, 2.05, [], 0.012); wallZ(b0, 0, 1.35, M0 + 0.04, 10.22, FO, 0, 2.05, [[8.55, 9.17, 2.05], [9.45, 10.07, 2.05]], 0.02);
    for (const z of [8.84, 9.76]) { vaso(0.42, z, H); portaBox(1.35, z + 0.31, H + 0.3, 0.6); lixeira(0.24, z - 0.32); for (const q of [-0.32, 0.32]) b0.box('paint', 1.33, 0, z + q - 0.02, 1.37, 2.12, z + q + 0.02, PRETO); }
    wallX(b0, 0, M1, 0.06, 3.14, W2, 0, CG, [], 0.04); b0.box('ceram', 0.06, 0, M1 - 0.052, 3.14, 1.9, M1 - 0.04); b0.box('ceram', 3.13, 0, M0 + 0.04, 3.14, 1.9, M1 - 0.05); for (const x of [0.45, 1.1, 1.75]) mictorioEm(b0, x, 0, M1 - 0.05); for (const x of [0.775, 1.425]) { b0.box('fosco', x - 0.008, 0.45, M1 - 0.5, x + 0.008, 1.45, M1 - 0.05); for (const y of [0.62, 1.26]) b0.box('paint', x - 0.018, y, M1 - 0.11, x + 0.018, y + 0.05, M1 - 0.05, PRETO); }
    b0.box('paint', 2.7, 0.6, 9.48, 3.14, 0.84, 10.92, PRETO); b0.box('metal', 3.115, 1.12, 9.55, 3.13, 1.95, 10.85, '#b9c6ca'); led(b0, 3.1, 1.96, 9.55, 3.14, 1.99, 10.85); for (const z of [9.85, 10.55]) { cuba(2.92, 0.84, z, 0.17); torneiraEm(b0, 3.08, 0.84, z, -1); }
    // camarim: entra-se pela porta cinza ao lado do palco, sem ligação com os banheiros
    b0.box('paint', 3.11, 0, 12.4, 3.14, 2.22, 13.32, '#a0a4a6'); b0.box('paint', 3.1, 0, 12.46, 3.13, 2.16, 13.26, '#6d7174'); b0.box('metal', 3.05, 1.0, 12.54, 3.1, 1.03, 12.68, '#1c1d1f');
    // penteadeira com espelho iluminado
    b0.box('woodT', 0.4, 0.66, M1 + 0.04, 2.6, 0.76, 11.95); b0.box('metal', 0.5, 0.98, M1 + 0.04, 2.5, 1.9, M1 + 0.055, '#c3d0d4'); const c = F.chair(); for (const x of [0.95, 2.0]) place(b0, c, x, 0, 12.3, Math.PI);
    const luz = (x, y) => b0.add('warm', new THREE.SphereGeometry(0.035, 12, 8), at(x, y, M1 + 0.075)); for (let i = 0; i < 9; i++) for (const y of [0.92, 1.96]) luz(0.5 + i * 0.25, y); for (const y of [1.18, 1.44, 1.7]) for (const x of [0.44, 2.56]) luz(x, y);
    glow(G.g0, 1.5, 1.45, M1 + 0.06, 2.6, 1.7, [0, 0], 0xffd9a0, 0.5, true);
    // sofá, mesa de centro, arara de roupas e espelho de corpo inteiro
    b0.slab('carpet', 1.75, 0.006, 13.95, 2.3, 1.5, 0.01, 0.1); const so = new Batch(); so.slab('soft', 0, 0.12, 0, 1.9, 0.78, 0.3, 0.16, '#a09a8f'); so.slab('soft', 0, 0.36, -0.3, 1.9, 0.2, 0.42, 0.09, '#8f8a80'); for (const q of [-0.68, 0.68]) so.slab('soft', q, 0.42, -0.1, 0.4, 0.16, 0.34, 0.07, '#2f7a45'); place(b0, so, 1.75, 0, 14.45, Math.PI);
    b0.cyl('woodT', 1.75, 0.34, 13.55, 0.37, 0.27); b0.cyl('paint', 1.75, 0, 13.55, 0.34, 0.03, '#1c1d1f'); plant(b0, 2.85, 0, 14.6, 1.3);
    for (const z of [13.05, 14.2]) { b0.rod('paint', [0.38, 0, z], [0.38, 1.65, z], 0.016, '#1c1d1f'); b0.rod('paint', [0.16, 0.02, z], [0.6, 0.02, z], 0.016, '#1c1d1f'); } b0.rod('paint', [0.38, 1.65, 13.05], [0.38, 1.65, 14.2], 0.016, '#1c1d1f');
    ['#23262a', '#f1eee6', '#2f7a45', '#23262a', '#b9a98f', '#f1eee6', '#3c4a5c'].forEach((k, i) => b0.slab('soft', 0.38, 0.62 + (i % 3) * 0.08, 13.2 + i * 0.13, 0.42, 0.05, 0.94 - (i % 3) * 0.08, 0.02, k));
    b0.box('metal', 0.07, 0.2, 12.1, 0.085, 1.95, 12.75, '#c3d0d4');
    for (const [z0, z1] of [[8.9, 10.9], [12, 14.2]]) led(nc, 2.5, CG - 0.035, z0, 2.56, CG - 0.02, z1, 'cool');
    ao(G.g0, 1.99, 1.98, 3.14, 8.3, 0.004, 0.35);
  }

  await folga();
  /* ================= TÉRREO: recepção e café ================= */
  b0.box('porc', 0, -0.1, 0, W, 0, 4.8);
  b0.box('carpet', 3.2, -0.1, 4.8, W, 0, D);
  await folga();
  // paredes
  b0.box('plaster', 7.6, 0, -0.12, W, CG, 0); wall(0, 0, -0.12, W, 0.02);
  b0.box('plaster', 0, 0, -0.12, 7.6, CG, 0);
  const DOORS = [[8.95, 10.35], [13.75, 15.15]]; // uma porta dupla de cada lado da cabine
  wallX(b0, 0, 4.8, 3.2, W, ['wood', 'graphite'], 0, CG, DOORS.map(d => [...d, 2.2]));
  await folga();
  // portas do auditório, abertas para dentro, com batente cinza
  for (const [p, q] of DOORS) {
    for (const [x, s] of [[p, 1], [q, -1]]) { b0.box('wood', x - 0.02, 0, 4.86, x + 0.02, 2.18, 5.55); for (const t of [-1, 1]) { b0.box('paint', x + t * 0.06 - 0.012, 0.75, 5.43, x + t * 0.06 + 0.012, 1.55, 5.455, '#1c1d1f'); for (const y of [0.82, 1.46]) b0.box('paint', x + Math.min(0, t * 0.06), y, 5.435, x + Math.max(0, t * 0.06), y + 0.02, 5.45, '#1c1d1f'); } b0.box('paint', x - s * 0.07, 0, 4.86, x, 2.27, 4.885, '#a0a4a6'); }
    b0.box('paint', p - 0.07, 2.2, 4.86, q + 0.07, 2.27, 4.885, '#a0a4a6');
  }
  await folga();
  // fundo do café e serviços
  await folga();
  // fim do salão: porta dupla de veneziana preta
  b0.box('white', 0, 0, 0, 0.1, CG, 1.9); b0.box('paint', 0.1, 0, 0.18, 0.13, 2.24, 1.78, '#1b1c1e'); for (const z of [0.23, 1.0]) b0.box('louver', 0.13, 0.06, z, 0.145, 2.18, z + 0.73); b0.box('paint', 0.145, 1.0, 0.9, 0.18, 1.03, 1.02, '#1b1c1e');
  b0.box('paint', 0.35, 2.52, 0.0, 1.45, 2.8, 0.24, '#f1f1ee'); b0.box('paint', 0.42, 2.515, 0.06, 1.38, 2.53, 0.22, '#b9bbba');
  wall(0, 0, 0, 0.12, 4.8);
  b0.box('plaster', 0, 0, 1.86, 1.95, CG, 1.94); b0.box('plaster', 1.95, 2.7, 1.86, 3.2, CG, 1.94);
  wall(0, 0, 1.86, 1.95, 1.94); solid(0, 1.9, 1.86, 3.2, 1.98);
  b0.box('tile', 3.18, 0, 1.94, 3.2, CG, 4.8); b0.box('plaster', 3.14, 0, 1.86, 3.18, CG, 4.8); wall(0, 3.05, 1.9, 3.2, 4.8);
  await folga();
  // balcão de bebidas
  b0.box('woodT', 3.2, 0.08, 1.95, 3.85, 0.88, 4.0); b0.box('paint', 3.2, 0.88, 1.9, 3.88, 0.94, 4.02, '#1b1c1e'); b0.box('plaster', 3.2, 0, 1.86, 3.9, 0.94, 1.95); solid(0, 3.2, 1.9, 3.9, 4.8);
  for (const y of [0.32, 0.55, 0.78]) b0.box('paint', 3.85, y, 3.2, 3.87, y + 0.018, 3.9, '#1c1d1f');
  b0.box('metal', 3.2, 0, 4.06, 3.92, 1.86, 4.72, '#b4b7b9'); b0.box('paint', 3.921, 1.24, 4.06, 3.925, 1.25, 4.72, '#55585b');
  await folga();
  // prateleira iluminada: quadros de LED branco sobre o azulejo
  const luzB = (...a) => led(b0, ...a, 'cool'); for (const [y, z0, z1] of [[2.7, 2.0, 4.6], [2.32, 2.0, 4.6], [1.94, 2.0, 4.2], [1.52, 2.45, 3.75]]) { b0.box('woodT', 3.2, y, z0, 3.42, y + 0.025, z1); luzB(3.42, y, z0, 3.436, y + 0.028, z1); }
  for (const [z, y0, y1] of [[2.0, 1.94, 2.72], [2.45, 1.52, 2.72], [2.88, 1.94, 2.72], [3.32, 1.52, 2.72], [3.75, 1.52, 2.72], [4.2, 1.94, 2.72], [4.6, 2.32, 2.72]]) { b0.box('woodT', 3.2, y0, z, 3.42, y1, z + 0.025); luzB(3.42, y0, z, 3.436, y1 + 0.005, z + 0.028); }
  glow(G.g0, 3.46, 2.1, 3.3, 3.3, 2.0, [0, H], 0xfff3dc, 0.4, true);
  const bottles = ['#7a2230', '#274a2e', '#c9a14a', '#e7e1d4', '#b85a68', '#3a2a1c'];
  for (const y of [1.548, 1.968, 2.348]) for (let z = 2.6; z < 3.7; z += 0.115) if (rnd() > 0.28 && Math.abs((z - 2.5) % 0.45) > 0.05) { const c = bottles[Math.floor(rnd() * 6)]; b0.cyl('metal', 3.33, y, z, y + 0.2, 0.033, c, undefined, 0.033, 8); b0.cyl('metal', 3.33, y + 0.2, z, y + 0.29, 0.03, c, undefined, 0.011, 8); }
  vines(b0, 3.28, 2.5, 3.0, 3.44, 2.95, 3.6, 70, 0.11);
  await folga();
  // balcão do bar: madeira acinzentada, tampo preto grosso e rodapé branco
  b0.box('carv', 5.25, 0.08, 1.98, 5.8, 0.94, 4.74); b0.box('paint', 5.24, 0, 1.97, 5.81, 0.08, 4.74, '#e9e7e2'); b0.box('paint', 5.05, 0.94, 1.88, 5.9, 1.08, 4.74, '#1e1f22'); solid(0, 5.1, 1.88, 5.9, 4.8);
  b0.cyl('metal', 5.45, 1.08, 2.3, 1.42, 0.09, '#8f9294'); b0.box('paint', 5.3, 1.08, 4.0, 5.65, 1.4, 4.4, '#2a2b2e');
  await folga();
  // bancada na parede do grafite
  for (const [x0, x1] of [[1.0, 3.75], [3.8, 6.6]]) { b0.box('woodT', x0, 1.03, 0.04, x1, 1.07, 0.52); b0.box('paint', x0, 0.97, 0.05, x1, 1.03, 0.51, '#1b1c1e'); for (const x of [x0, x1 - 0.06]) for (const z of [0.05, 0.45]) b0.box('paint', x, 0, z, x + 0.06, 0.97, z + 0.06, '#1b1c1e'); b0.box('paint', x0, 0.1, 0.06, x1, 0.15, 0.1, '#1b1c1e'); }
  solid(0, 1, 0, 6.6, 0.95); const stK = F.concha();
  for (let x = 1.4; x < 6.6; x += 0.62) place(b0, stK, x, 0, 0.74, Math.PI);
  await folga();
  // pilares pretos junto à parede
  for (const x of [5.5, 8.7, 11.7]) { b0.box('paint', x - 0.09, 0, 0, x + 0.09, 3.0, 0.03, '#1b1c1e'); b0.box('paint', x - 0.09, 0, 0.15, x + 0.09, 3.0, 0.18, '#1b1c1e'); b0.box('paint', x - 0.012, 0, 0.03, x + 0.012, 3.0, 0.15, '#1b1c1e'); b0.box('paint', x - 0.17, 0, 0, x + 0.17, 0.015, 0.3, '#1b1c1e'); solid(0, x - 0.1, 0, x + 0.1, 0.2); }
  sign(G.g0, picture(2048, 940, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#8d877d'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w - 260, 0); g.quadraticCurveTo(w, 0, w, 260); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    const t = (s, x, y, c) => { g.font = font(800, 138); g.fillStyle = c; g.save(); g.translate(x, y); g.scale(0.86, 1.12); g.fillText(s, 0, 0); g.restore(); return g.measureText(s).width * 0.86; };
    const o = t('GRANDES ', 330, 215, '#f4f1ea'); t('OPORTUNIDADES', 330 + o, 215, '#c79a45'); const e = t('PASSAM POR AQUI!', 330, 385, '#f4f1ea'); g.drawImage(art.symbol, 330 + e + 40, 262, 290, 290 * art.symbol.height / art.symbol.width);
  }), 2.72, 1.24, 0.006, 5.4, 2.48, 0, { alpha: true });
  await folga();
  // móveis soltos: saem de cena quando a recepção troca de layout
  const bm = new Batch(), lounge = new THREE.Group(), loungeSolids = [], soft = (x0, z0, x1, z1) => loungeSolids.push([x0, z0, x1, z1]);
  await folga();
  // mesas altas compridas, tampo claro e estrutura preta, com banquetas dos dois lados
  { const bq = F.concha(), z = 2.75; soft(7.15, 1.95, 11.55, 3.55);
    for (const x0 of [7.2, 9.38]) { const x1 = x0 + 2.12; bm.box('stone', x0, 1.06, z - 0.4, x1, 1.1, z + 0.4); bm.box('paint', x0, 0.99, z - 0.4, x1, 1.06, z + 0.4, '#1f2022'); for (const x of [x0, x1 - 0.07]) for (const q of [-0.4, 0.33]) bm.box('paint', x, 0, z + q, x + 0.07, 0.99, z + q + 0.07, '#1f2022'); bm.box('paint', x0, 0.22, z - 0.025, x1, 0.27, z + 0.025, '#1f2022'); for (const x of [x0, x1 - 0.07]) bm.box('paint', x, 0.22, z - 0.35, x + 0.07, 0.27, z + 0.35, '#1f2022');
      for (let i = 0; i < 3; i++) { const x = x0 + 0.4 + i * 0.66; place(bm, bq, x, 0, z - 0.56, 0.06 * (i - 1)); place(bm, bq, x, 0, z + 0.56, Math.PI + 0.08 * (1 - i)); } } }
  await folga();
  // espera: sofá encostado na grade, ao lado do telão
  { const X = 17.7, Z = 3.62, L = 1.9, c = '#8f8a80', c2 = '#a09a8f', so = new Batch();
    so.box('woodT', -L / 2 + 0.06, 0.1, -0.38, L / 2 - 0.06, 0.16, 0.38); for (const x of [-1, 1]) for (const z of [-0.32, 0.32]) so.cyl('metal', x * (L / 2 - 0.14), 0, z, 0.1, 0.022, '#1c1d1f');
    so.slab('soft', 0, 0.16, -0.32, L, 0.2, 0.6, 0.08, c); for (const s of [-1, 1]) so.slab('soft', s * (L / 2 - 0.09), 0.16, 0, 0.18, 0.84, 0.42, 0.08, c);
    const w = (L - 0.38) / 2; for (const i of [-0.5, 0.5]) { so.slab('soft', i * w, 0.17, 0.08, w - 0.02, 0.66, 0.26, 0.07, c2); so.slab('soft', i * w, 0.42, -0.18, w - 0.03, 0.17, 0.38, 0.07, c2); }
    place(bm, so, X, 0, Z, -H); bm.slab('stone', 16.75, 0.36, 3.5, 0.55, 0.55, 0.04, 0.27); bm.cyl('paint', 16.75, 0, 3.5, 0.36, 0.03, '#1c1d1f'); bm.cyl('paint', 16.75, 0, 3.5, 0.02, 0.17, '#1c1d1f');
    soft(X - 0.45, Z - 0.98, X + 0.45, Z + 0.98); soft(16.45, 3.2, 17.05, 3.8);
    // segundo sofá, encostado na parede entre as duas portas, com mesa de centro e planta
    const redonda = (x, z, r, h) => { bm.slab('stone', x, h, z, r * 2, r * 2, 0.04, r * 0.98); bm.cyl('paint', x, 0, z, h, 0.03, '#1c1d1f'); bm.cyl('paint', x, 0, z, 0.02, r * 0.6, '#1c1d1f'); };
    place(bm, so, 12.45, 0, 4.26, Math.PI); redonda(12.45, 3.45, 0.36, 0.34); plant(bm, 11.05, 0, 4.4, 1.15, '#d8d3c9'); plant(bm, 12.55, 0.38, 3.47, 0.24, '#2a2b2e'); soft(11.45, 3.8, 13.45, 4.75); soft(12.05, 3.05, 12.85, 3.85); soft(10.8, 4.15, 11.3, 4.75);
    // duas poltronas de couro de costas para a escada; o corredor do meio fica livre
    const po = F.armchair(); place(bm, po, 13.5, 0, 1.78, 0.16); place(bm, po, 15.0, 0, 1.78, -0.16); redonda(14.25, 1.85, 0.25, 0.46); soft(13.05, 1.35, 15.45, 2.2); }
  await folga();
  // clorofito no pé da escada
  plant(b0, 18.2, 0, 0.42, 0.62, '#2a2b2e'); solid(0, 17.95, 0.15, 18.45, 0.7);
  bm.flush(lounge, M); G.g0.add(lounge);
  await folga();
  // quadro de energia ao lado da escada
  b0.box('paint', 17.95, 0.75, 0, 18.35, 1.95, 0.16, '#55585c'); b0.box('paint', 17.98, 0.78, 0.16, 18.32, 1.92, 0.165, '#4a4d51');
  await folga();
  // balcão da recepção, encostado no canto, com o letreiro centralizado atrás
  { const x = 20.35, z = 3.68; // centro do balcão
    b0.box('paint', x - 0.95, 0.45, z - 0.325, x + 0.95, 1.1, z + 0.325, '#e8e2d6'); const q = '#1b1c1e';
    // base de tela metálica preta
    for (const y of [0, 0.42]) b0.box('paint', x - 0.95, y, z - 0.325, x + 0.95, y + 0.03, z + 0.325, q); for (const u of [-0.95, 0.92]) for (const v of [-0.325, 0.295]) b0.box('paint', x + u, 0, z + v, x + u + 0.03, 0.45, z + v + 0.03, q);
    const tela = picture(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = '#1b1c1e'; g.lineWidth = 9; for (let i = -8; i < 17; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 256, 256); g.moveTo(i * 32 + 256, 0); g.lineTo(i * 32, 256); g.stroke(); } }); tela.repeat.set(9, 2); sign(G.g0, tela, x, 0.225, z - 0.326, 1.86, 0.4, Math.PI, { alpha: true });
    b0.box('metal', x - 0.35, 1.2, z + 0.2, x + 0.2, 1.52, z + 0.22, '#d4d4d4'); b0.box('metal', x - 0.11, 1.08, z + 0.17, x - 0.04, 1.22, z + 0.25, '#c4c4c4'); place(b0, F.office(), x - 0.05, 0, z + 0.7, Math.PI); solid(0, x - 0.95, z - 0.38, W, 4.75);
    sign(G.g0, logo(art.white, 1, 'rgba(60,40,20,.55)'), x + 0.05, 2.1, 4.725, 2.1, 0.738, Math.PI, { alpha: true }); }
  await folga();
  // treliça com folhagem e vasos, entre o balcão e a sala de espera
  for (const x of [18.24, 18.56]) { for (let z = 2.5; z <= 4.76; z += 0.45) b0.box('paint', x - 0.014, 0, z - 0.014, x + 0.014, 1.2, z + 0.014, '#1a1b1d'); for (const y of [0.03, 0.4, 0.79, 1.172]) b0.box('paint', x - 0.014, y, 2.486, x + 0.014, y + 0.028, 4.75, '#1a1b1d'); }
  for (let z = 2.5; z <= 4.76; z += 0.45) for (const y of [0.03, 0.4, 0.79, 1.172]) b0.box('paint', 18.24, y, z - 0.014, 18.56, y + 0.028, z + 0.014, '#1a1b1d'); solid(0, 18.2, 2.45, 18.6, 4.8);
  // folhagens da grade: jardineiras em cima e no meio, com as folhas caindo entre as barras
  for (const [y, z0, z1] of [[1.2, 2.54, 4.72], [0.43, 2.54, 3.36], [0.43, 3.88, 4.72], [0.82, 3.42, 3.84]]) b0.box('paint', 18.29, y, z0, 18.51, y + 0.13, z1, '#26282a');
  vines(b0, 18.24, 1.28, 2.52, 18.56, 1.62, 4.74, 330, 0.13); vines(b0, 18.2, 0.92, 2.55, 18.6, 1.26, 4.7, 150, 0.11); vines(b0, 18.24, 0.45, 2.55, 18.56, 0.8, 3.38, 110, 0.11); vines(b0, 18.24, 0.45, 3.86, 18.56, 0.8, 4.7, 110, 0.11); vines(b0, 18.26, 0.88, 3.42, 18.54, 1.12, 3.84, 50, 0.1);
  plant(b0, 18.86, 0, 4.42, 1.25, '#d8d3c9'); solid(0, 18.6, 4.2, 19.1, 4.8);
  await folga();
  // telão de LED em pé, entre a grade e a porta do auditório
  b0.box('paint', 16.02, 0.52, 4.66, 17.38, 2.76, 4.74, '#0a0b0c'); sign(G.g0, picture(900, 1520, (g, w, h) => telaRecepcao(g, w, h, art)), 16.7, 1.64, 4.655, 1.3, 2.18, Math.PI); glow(G.g0, 16.7, 0.012, 4.1, 1.7, 1.3, [-H, 0], 0x5fe08a, 0.28, true);
  await folga();
  // faixa branca e fita de LED em cima do painel de madeira
  b0.box('white', 3.2, 2.98, 4.725, W, CG, 4.739); led(b0, 3.2, 2.95, 4.7, W, 2.98, 4.74); glow(G.g0, 12.35, 2.6, 4.722, 18.3, 0.75, [0, Math.PI], 0xffd27a, 0.5); glow(G.g0, 12.35, 3.22, 4.72, 18.3, 0.5, [0, Math.PI, Math.PI], 0xffd9a0, 0.4); b0.box('paint', 3.9, 0, 4.725, 8.95, 0.09, 4.74, '#e9e7e2'); b0.box('paint', 10.35, 0, 4.725, 13.75, 0.09, 4.74, '#e9e7e2'); b0.box('paint', 15.15, 0, 4.725, W, 0.09, 4.74, '#e9e7e2');
  sign(G.g0, picture(512, 128, (g, w) => { g.fillStyle = '#f6efe2'; g.font = font(600, 78); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(255,200,120,.9)'; g.shadowBlur = 14; g.fillText('Auditório', w / 2, 66); }), 14.45, 2.62, 4.725, 1.2, 0.3, Math.PI, { alpha: true }).userData.go = 'auditorio';
  sign(G.g0, picture(512, 128, (g, w) => { g.fillStyle = '#3a332b'; g.font = font(600, 78); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Plenária  ↑', w / 2, 66); }), 18.0, 2.25, 0.012, 1.1, 0.275, 0, { alpha: true }).userData.go = 'plenaria';
  await folga();
  // teto técnico
  const nc = new Batch(); banheiros();
  nc.box('white', 0, CG, 1.25, W, CG + 0.05, 4.8); nc.box('white', 0, CG, 0, STAIR.x0, CG + 0.05, 1.25); nc.box('white', STAIR.x1, CG, 0, W, CG + 0.05, 1.25);
  await folga();
  // forro branco baixo ao longo da parede, até o fim do salão
  nc.box('white', 0, 3.0, 0, STAIR.x0, 3.06, 1.86); nc.box('white', 0, 3.0, 1.8, STAIR.x0, CG, 1.86); nc.box('white', STAIR.x0 - 0.06, 3.0, 1.25, STAIR.x0, CG, 1.86); nc.box('white', STAIR.x1, 3.0, 0, W, 3.06, 1.25); nc.box('white', STAIR.x1, 3, 1.2, W, CG, 1.26); nc.box('white', STAIR.x1 - 0.02, 3, 0, STAIR.x1, CG, 1.25);
  await folga();
  // vigas metálicas pretas e treliças aparentes
  const viga = z => { nc.box('black', 3.2, 3.42, z - 0.08, W, CG, z + 0.08); nc.box('black', 3.2, 3.3, z - 0.012, W, 3.42, z + 0.012); nc.box('black', 3.2, 3.27, z - 0.08, W, 3.3, z + 0.08); }; for (const z of [2.45, 3.75]) viga(z);
  for (const x of [4.9, 7.6, 10.3, 13, 15.7, 18.4, 20.9]) { const z0 = x < STAIR.x0 ? 1.86 : 1.27; for (const y of [2.98, 3.26]) nc.box('black', x - 0.04, y, z0, x + 0.04, y + 0.05, 4.72); const n = Math.round((4.72 - z0) / 0.42), d = (4.72 - z0) / n; for (let i = 0; i < n; i++) { const a = z0 + i * d; nc.rod('black', [x, 3.01, a], [x, 3.28, a + d / 2], 0.018); nc.rod('black', [x, 3.28, a + d / 2], [x, 3.01, a + d], 0.018); nc.box('black', x - 0.015, 3.0, a - 0.015, x + 0.015, 3.28, a + 0.015); } }
  await folga();
  // trilho de spots sobre o bar e luminárias redondas
  nc.box('black', 6.3, 2.94, 2.0, 6.34, 2.97, 4.6); for (const z of [2.2, 2.75, 3.3, 3.85, 4.4]) { nc.rod('black', [6.32, 2.94, z], [6.26, 2.8, z], 0.035); nc.cyl('cool', 6.255, 2.785, z, 2.79, 0.03); }
  for (const x of [8.95, 11.65, 14.35, 17.05, 19.65]) { nc.cyl('paint', x, 3.4, 3.1, CG, 0.13, '#f4f3ef'); nc.cyl('cool', x, 3.395, 3.1, 3.4, 0.11); }

  await folga();
  /* ================= TÉRREO: auditório ================= */
  wallZ(b0, 0, 3.2, 4.8, D, ['white', 'white'], 0, CG);
  await folga();
  // porta cinza ao lado do palco, que dá para os fundos
  b0.box('paint', 3.26, 0, 12.4, 3.29, 2.22, 13.32, '#a0a4a6'); b0.box('paint', 3.27, 0, 12.46, 3.3, 2.16, 13.26, '#6d7174'); b0.box('metal', 3.3, 1.0, 12.54, 3.35, 1.03, 12.68, '#1c1d1f');
  wallX(b0, 0, D - 0.06, 3.2, W, ['wood', 'wood'], 0, CG);
  await folga();
  // lado da rua: vidro escuro, cortina preta e parede branca até o palco
  b0.box('white', W - 0.12, 0, 9.7, W - 0.06, CG, D); b0.box('white', W - 0.12, 2.72, 4.8, W - 0.06, CG, 9.7); b0.box('tv', W - 0.1, 0, 4.86, W - 0.06, 2.72, 7.7); b0.box('black', W - 0.1, 0, 7.7, W - 0.06, 2.72, 9.7);
  for (const z of [4.9, 6.28, 7.66]) b0.box('paint', W - 0.13, 0, z - 0.025, W - 0.09, 2.72, z + 0.025, '#17181a');
  for (let i = 0; i < 17; i++) b0.cyl('soft', W - 0.17, 0.03, 7.62 + i * 0.125, 2.78, 0.075, i % 2 ? '#17181a' : '#1f2023', undefined, 0.06, 8); b0.rod('paint', [W - 0.17, 2.79, 4.9], [W - 0.17, 2.79, 9.75], 0.015, '#111');
  await folga();
  // rodapés, caixas de som e ar-condicionado
  b0.box('paint', 3.26, 0, 4.86, 3.275, 0.1, 12.4, '#e9e7e2'); b0.box('paint', W - 0.135, 0, 9.75, W - 0.12, 0.1, 13.45, '#e9e7e2');
  for (const [x, s] of [[3.26, 1], [W - 0.12, -1]]) { b0.rod('paint', [x, 2.05, 13.75], [x + s * 0.24, 2.05, 13.75], 0.02, '#17181a'); b0.box('paint', x + s * 0.14, 1.82, 13.58, x + s * 0.46, 2.36, 13.92, '#141517'); b0.box('paint', x + s * 0.17, 1.86, 13.565, x + s * 0.43, 2.32, 13.58, '#25272a'); }
  b0.box('paint', W - 0.72, 0, 12.75, W - 0.18, 0.62, 13.3, '#141517'); solid(0, W - 0.75, 12.7, W, 13.4); wall(0, W - 0.2, 4.8, W, D);
  await folga();
  // ponto de controle: 3,27 m de comprimento, janela aberta e TV com moldura de madeira
  {
    const x0 = 10.415, x1 = x0 + 3.27, z0 = 4.86, z1 = 6.45, wx0 = x0 + 0.31, wx1 = x1 - 0.29, y0 = 0.86, y1 = 1.82, cx = (x0 + x1) / 2, C = '#46494d';
    const p = (...a) => b0.box('paint', ...a, C);
    p(x0, 0, z0, x0 + 0.1, CG, z1); p(x1 - 0.1, 0, z0, x1, CG, z1); p(x0 + 0.1, 0, z1 - 0.1, x1 - 0.1, y0, z1); p(x0 + 0.1, y1, z1 - 0.1, x1 - 0.1, CG, z1); p(x0 + 0.1, y0, z1 - 0.1, wx0, y1, z1); p(wx1, y0, z1 - 0.1, x1 - 0.1, y1, z1);
    b0.box('paint', x0 + 0.1, 0, z0, x1 - 0.1, CG, z0 + 0.02, '#5d6064'); wall(0, x0, z0, x1, z1);
    b0.box('paint', x0 + 0.1, y0 - 0.12, z1 - 0.75, x1 - 0.1, y0 - 0.08, z1 - 0.1, '#1d1e20');
    // mesa de som, monitores e caixa
    b0.box('paint', cx - 0.45, y0 - 0.08, z1 - 0.6, cx + 0.35, y0 + 0.02, z1 - 0.2, '#141517'); for (let i = 0; i < 9; i++) b0.box('paint', cx - 0.4 + i * 0.085, y0 + 0.02, z1 - 0.5, cx - 0.375 + i * 0.085, y0 + 0.035, z1 - 0.3, i % 3 ? '#d8d8d4' : '#67c465');
    screen(b0, cx - 0.85, y0 - 0.08, z1 - 0.4, Math.PI); screen(b0, cx + 0.8, y0 - 0.08, z1 - 0.4, Math.PI);
    // TV
    b0.box('woodT', cx - 0.76, 1.84, z1, cx + 0.76, 2.6, z1 + 0.03); b0.box('paint', cx - 0.64, 1.89, z1 + 0.03, cx + 0.64, 2.6, z1 + 0.07, '#08090a');
    sign(G.g0, picture(1024, 568, (g, w, h) => { g.fillStyle = '#07140d'; g.fillRect(0, 0, w, h); grid(g, w, h, 0.4, 130); const lw = 620, lh = lw * art.white.height / art.white.width; g.drawImage(art.white, (w - lw) / 2, (h - lh) / 2, lw, lh); }), cx, 2.245, z1 + 0.073, 1.24, 0.69, 0);
  }
  await folga();
  // palco
  b0.box('woodT', 3.26, 0, 13.45, W - 0.12, 0.32, D - 0.1); solid(0, 3.2, 13.4, W, 13.75); led(b0, 3.3, 0.03, 13.43, W - 0.15, 0.05, 13.45);
  glow(G.g0, 12.4, 0.012, 13.0, 18, 0.9, [-H, Math.PI], 0xffd9a0, 0.55);
  await folga();
  // telão
  b0.box('paint', 5.75, 0.5, 14.72, 19.35, 3.08, 14.86, '#050506');
  const ledTex = picture(4096, 776, (g, w, h) => ledArt(g, w, h, art)); sign(G.g0, ledTex, 12.55, 1.79, 14.715, 13.5, 2.5, Math.PI);
  b0.box('black', 3.26, 3.1, 14.66, W - 0.12, CG, 14.88);
  await folga();
  // mesa alta de apoio no canto do palco
  b0.cyl('woodT', 4.7, 1.38, 14.1, 1.41, 0.3, undefined, undefined, 0.3, 28); b0.cyl('paint', 4.7, 0.32, 14.1, 1.38, 0.035, '#17181a'); for (const a of [0.78, -0.78]) b0.add('paint', new THREE.BoxGeometry(0.5, 0.03, 0.06), at(4.7, 0.335, 14.1, a), '#17181a');
  await folga();
  // teto aparente: laje metálica perfurada, vigas, treliças, dutos e tubos de LED, tudo preto
  nc.box('deck', 3.2, CG, 4.8, W, CG + 0.05, D);
  for (let z = 5.9; z < 14.6; z += 2.15) { nc.box('black', 3.2, 3.46, z - 0.08, W, CG, z + 0.08); nc.box('black', 3.2, 3.24, z - 0.012, W, 3.46, z + 0.012); nc.box('black', 3.2, 3.21, z - 0.08, W, 3.24, z + 0.08); }
  for (const x of [7.7, 12.35, 17]) {
    for (const y of [3.06, 3.42]) nc.box('black', x - 0.04, y, 4.86, x + 0.04, y + 0.05, 14.6);
    for (let z = 4.9; z < 14.4; z += 0.6) { nc.rod('black', [x, 3.1, z], [x, 3.43, z + 0.3], 0.016); nc.rod('black', [x, 3.43, z + 0.3], [x, 3.1, z + 0.6], 0.016); }
  }
  for (const x of [5.6, 19.2]) nc.box('metal', x - 0.09, 3.3, 4.9, x + 0.09, 3.42, 14.5, '#3a3c40');
  for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) {
    const x = 4.35 + i * 2.27, z = 5.35 + k * 2.2 + (i % 2) * 0.95; if (z > 13) continue;
    nc.box('paint', x - 0.03, 3.0, z, x + 0.03, 3.035, z + 1.25, '#1c1d1f'); led(nc, x - 0.028, 2.965, z + 0.01, x + 0.028, 3.0, z + 1.24, 'cool'); for (const q of [0.15, 1.1]) nc.rod('paint', [x, 3.03, z + q], [x, CG, z + q], 0.004, '#333');
  }
  for (const x of [6.6, 12.35, 18.1]) for (const z of [5.4, 9.4]) led(nc, x - 0.009, 2.99, z, x + 0.009, 3.005, z + 3.4);
  for (const [x, s, zs] of [[3.27, 1, [6.2, 8.9, 11.3]], [W - 0.13, -1, [10.4, 12.6]]]) for (const z of zs) { nc.box('paint', x, 2.74, z - 0.65, x + s * 0.62, 2.98, z + 0.65, '#eeeeea'); nc.box('paint', x + s * 0.62, 2.78, z - 0.55, x + s * 0.628, 2.86, z + 0.55, '#8f9294'); nc.box('paint', x + s * 0.08, 2.732, z - 0.55, x + s * 0.34, 2.74, z + 0.55, '#b9bbba'); }
  ao(G.g0, 3.25, 0, W, 4.74, 0); ao(G.g0, 3.26, 4.86, W - 0.12, 13.45, 0);

  await folga();
  /* ================= ESCADA ================= */
  { const cp = new Batch(); cp.box('white', 10.3, 3.5, -0.05, 10.36, CU, 1.4); cp.box('black', 10.3, CU, -0.05, STAIR.x1 + 0.1, CU + 0.04, 1.4); cp.box('white', 10.3, UP, 1.3, STAIR.x0, CU, 1.36); cp.box('plaster', 10.3, UP, -0.06, STAIR.x0, CU, 0); cp.flush(G.cap, M);
    const n = 20, run = (STAIR.x1 - STAIR.x0) / n, rise = UP / n, len = Math.hypot(STAIR.x1 - STAIR.x0, UP), a = Math.atan2(UP, STAIR.x0 - STAIR.x1);
    for (let i = 0; i < n; i++) st.box('paint', STAIR.x1 - (i + 1) * run - 0.03, (i + 1) * rise - 0.05, STAIR.z0 + 0.04, STAIR.x1 - i * run, (i + 1) * rise, STAIR.z1 - 0.04, '#1f2022'), st.box('paint', STAIR.x1 - (i + 1) * run + 0.01, (i + 1) * rise, STAIR.z0 + 0.06, STAIR.x1 - i * run - 0.03, (i + 1) * rise + 0.012, STAIR.z1 - 0.06, '#8f897f');
    for (const z of [STAIR.z0, STAIR.z1 - 0.04]) { const g = new THREE.BoxGeometry(len, 0.26, 0.04); st.add('paint', g, new THREE.Matrix4().compose(new THREE.Vector3((STAIR.x0 + STAIR.x1) / 2, UP / 2 - 0.02, z + 0.02), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a + Math.PI), new THREE.Vector3(1, 1, 1)), '#1a1b1d'); }
    st.rod('paint', [STAIR.x1, 0.98, STAIR.z1 - 0.02], [STAIR.x0, UP + 0.98, STAIR.z1 - 0.02], 0.024, '#c6c9cb'); for (let i = 1; i < 6; i++) { const t = i / 6; st.rod('metal', [STAIR.x1 + (STAIR.x0 - STAIR.x1) * t, UP * t + 0.05, STAIR.z1], [STAIR.x1 + (STAIR.x0 - STAIR.x1) * t, UP * t + 0.98, STAIR.z1], 0.012, '#c6c9cb'); } st.box('paint', STAIR.x1 + 0.12, 0, 0, STAIR.x1 + 0.28, CG, 0.16, '#1b1c1e');
    const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute([STAIR.x1, 0.1, 0, STAIR.x0, UP + 0.1, 0, STAIR.x0, UP + 0.96, 0, STAIR.x1, 0.1, 0, STAIR.x0, UP + 0.96, 0, STAIR.x1, 0.96, 0], 3)); gl.computeVertexNormals(); st.add('glass', gl, at(0, 0, STAIR.z1 - 0.02));
    // caixa da escada
    st.box('plaster', STAIR.x0, 0, -0.06, STAIR.x1 + 0.1, CU, 0.001); st.box('white', STAIR.x1, CG, 0, STAIR.x1 + 0.08, CU, 1.25); st.box('white', STAIR.x0, CG, 1.25, STAIR.x1, CU, 1.31); nc.box('white', STAIR.x0 - 0.05, CG, 0, STAIR.x0, UP, 1.25);
    led(st, STAIR.x0 + 0.2, CU - 0.02, 0.62, STAIR.x1 - 0.2, CU, 0.66, 'cool');
    walls[0].push([STAIR.x0, STAIR.z0, STAIR.x1, STAIR.z1, 1]); walls[1].push([STAIR.x0, STAIR.z0, STAIR.x1, STAIR.z1, 1]); }

  await folga();
  /* ================= ANDAR DE CIMA ================= */
  const n1 = new Batch(), Y = UP;
  for (const [a, c, d, e] of [[0, 1.25, W, D], [0, 0, STAIR.x0, 1.25], [STAIR.x1, 0, W, 1.25]]) n1.box('concrete', a, Y - 0.12, c, d, Y, e);
  n1.box('carpetD', 0, Y, 0, 7.8, Y + 0.012, 10.6);
  b1.box('plaster', 0, Y, -0.06, W, CU, 0); wall(1, 0, -0.12, W, 0.02);
  await folga();
  // plenária
  b1.box('white', -0.06, Y, 0, 0.0, CU, 10.6); wall(1, -0.1, 0, 0.05, 10.6);
  b1.box('wood', 0, Y, 0, 7.8, CU, 0.04);
  wallX(b1, 1, 10.62, 0, 13, ['wood', 'white'], Y, CU, [[...FUNDOS, 2.7]]); wallZ(b1, 1, 7.88, 0, 10.6, ['wood', 'white'], Y, CU, [[0.12, 1.1, 2.25]]);
  b1.box('wood', 7.0, Y, 0.1, 7.8, Y + 2.2, 0.14); b1.box('metal', 7.15, Y + 0.85, 0.15, 7.17, Y + 1.35, 0.17, '#5a3d20');
  await folga();
  // porta nos fundos da plenária, aberta: do nível mais alto, os degraus descem para o corredor dos banheiros
  { const [a, c] = FUNDOS, y = Y + TIER_H[0]; b1.box('carpetD', a, Y, 10.54, c, y, 10.7); b1.box('stone', 0.06, Y, 10.7, c, Y + 0.36, 10.98); b1.box('stone', 0.06, Y, 10.98, c, Y + 0.18, 11.26); b1.box('warm', 0.1, Y + 0.325, 10.98, c - 0.04, Y + 0.34, 10.985); b1.box('warm', 0.1, Y + 0.145, 11.26, c - 0.04, Y + 0.16, 11.265);
    for (const x of [a - 0.03, c]) b1.box('paint', x, y, 10.54, x + 0.03, Y + 2.73, 10.7, '#8d5f35'); b1.box('paint', a - 0.03, Y + 2.7, 10.54, c + 0.03, Y + 2.73, 10.7, '#8d5f35');
    b1.box('wood', c + 0.06, y, 10.5, c + 0.99, y + 2.13, 10.53); b1.box('metal', c + 0.86, y + 0.85, 10.48, c + 0.88, y + 1.35, 10.5, '#5a3d20');
    b1.rod('paint', [c + 0.03, Y + 1.32, 10.74], [c + 0.03, Y + 0.92, 11.24], 0.018, '#1c1d1f'); b1.rod('paint', [c + 0.03, Y, 11.24], [c + 0.03, Y + 0.92, 11.24], 0.018, '#1c1d1f'); }
  const strip = (mat, f0, f1, y0, y1, z0, z1, bt = b1, n = 22) => { // peça curva entre dois arcos
    const p = [], q = (...v) => p.push(...v[0], ...v[1], ...v[2], ...v[0], ...v[2], ...v[3]);
    for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, c = z0 + (z1 - z0) * (i + 1) / n, A = [f0(a), f1(a)], C = [f0(c), f1(c)];
      q([A[0], y1, a], [C[0], y1, c], [C[1], y1, c], [A[1], y1, a]); q([A[1], y0, a], [A[1], y1, a], [C[1], y1, c], [C[1], y0, c]); q([A[0], y1, a], [A[0], y0, a], [C[0], y0, c], [C[0], y1, c]); }
    for (const [z, s] of [[z0, 1], [z1, -1]]) { const l = [f0(z), y0, z], r = [f1(z), y0, z], R = [f1(z), y1, z], Lh = [f0(z), y1, z]; s > 0 ? q(l, Lh, R, r) : q(l, r, R, Lh); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); bt.add(mat, g); };
  for (let i = 0; i < 3; i++) { const e = z => arc(TIER_X[i], z) + 0.36; strip('carpetD', () => 0.0, e, Y, Y + TIER_H[i], 0.04, 10.56, n1); strip('warm', z => e(z) - 0.005, z => e(z) + 0.012, Y + TIER_H[i + 1] + 0.012, Y + TIER_H[i + 1] + 0.03, 0.05, 10.55, n1); }
  await folga();
  // bancadas curvas (só no layout "Bancadas")
  const desks = new THREE.Group(), db = new Batch();
  TIER_X.forEach((xm, i) => { const y = Y + TIER_H[i] + 0.012; strip('stone', z => arc(xm, z) - 0.25, z => arc(xm, z) + 0.28, y + 0.72, y + 0.765, 1.15, 9.75, db); strip('wood', z => arc(xm, z) + 0.2, z => arc(xm, z) + 0.26, y + 0.08, y + 0.72, 1.17, 9.73, db); for (const z of [1.18, 9.67]) db.box('wood', arc(xm, z) - 0.22, y, z, arc(xm, z) + 0.25, y + 0.72, z + 0.05); });
  db.flush(desks, M); G.g1.add(desks);
  await folga();
  // telas e painel
  const tvs = [];
  for (const z of [3.85, 7.95]) { b1.box('paint', 7.72, Y + 0.95, z - 1.24, 7.8, Y + 2.42, z + 1.24, '#0a0b0c'); const c = document.createElement('canvas'); c.width = 1280; c.height = 740; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; sign(G.g1, t, 7.712, Y + 1.685, z, 2.42, 1.4, -H); tvs.push({ c, t }); }
  b1.box('paint', 7.7, Y + 0.55, 5.28, 7.8, Y + 2.65, 6.52, '#0a0b0c');
  { const c = document.createElement('canvas'); c.width = 640; c.height = 1100; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; sign(G.g1, t, 7.695, Y + 1.6, 5.9, 1.2, 2.06, -H); tvs.push({ c, t }); }
  { const w = 3.7, h = w * art.dark.height / art.dark.width; sign(G.g1, picture(2048, Math.round(2048 * h / w), (g, W2, H2) => g.drawImage(art.dark, 0, 0, W2, H2)), 0.012, Y + 2.06, 5.3, w, h, H, { alpha: true }); }
  await folga();
  // forro da plenária
  n1.box('black', 0, CU, 0, 7.8, CU + 0.04, 10.6);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) n1.slab('white', 1.15 + i * 1.84, CU - 0.2, 1.4 + k * 1.97, 1.62, 1.78, 0.07, 0.2);
  for (const x of [2.07, 3.91, 5.75]) { led(n1, x - 0.025, CU - 0.13, 0.3, x + 0.025, CU - 0.1, 10.3, 'cool'); glow(G.g1, x, CU - 0.21, 5.3, 0.9, 10, [H, 0], 0xfff0d8, 0.16, true); }
  led(n1, 7.7, CU - 0.06, 0.1, 7.74, CU - 0.03, 10.5); glow(G.g1, 7.79, CU - 0.6, 5.3, 10.5, 1.15, [0, -H], 0xffc887, 0.75); glow(G.g1, 3.9, CU - 0.5, 10.53, 7.8, 1, [0, Math.PI], 0xffc887, 0.45); glow(G.g1, 3.9, CU - 0.5, 0.05, 7.8, 1, [0, 0], 0xffc887, 0.45); glow(G.g1, 0.01, CU - 0.5, 5.3, 10.5, 1, [0, H], 0xffdfb8, 0.4);
  ao(G.g1, 0, 0, 7.8, 10.56, Y + 0.012, 0.5);
  await folga();
  // hall
  wallX(b1, 1, 1.28, 7.9, 10.4, ['white', 'white'], Y, CU); wallZ(b1, 1, 10.4, 1.28, 3.1, ['white', 'white'], Y, CU); solid(1, 7.9, 1.3, 10.4, 3.2);
  wallZ(b1, 1, 13, 1.28, 3.2, ['white', 'white'], Y, CU, [[1.4, 2.5, 2.25]]); wall(1, STAIR.x0 + 0.02, 1.22, STAIR.x1, 1.33); wall(1, STAIR.x1, 0, STAIR.x1 + 0.08, 1.3);
  wallX(b1, 1, 3.2, 7.9, 13, ['white', 'brick'], Y, CU);
  sign(G.g1, picture(640, 150, (g) => { g.fillStyle = '#0c5a30'; g.font = font(600, 92); g.textBaseline = 'middle'; g.fillText('←  Plenária', 20, 78); }), 8.72, Y + 1.75, 1.215, 1.5, 0.35, Math.PI, { alpha: true }).userData.go = 'plenaria';
  sign(G.g1, picture(800, 150, (g) => { g.fillStyle = '#0c5a30'; g.font = font(600, 92); g.textBaseline = 'middle'; g.fillText('←  Coworking', 20, 78); }), 11.7, Y + 1.75, 3.135, 1.85, 0.35, Math.PI, { alpha: true }).userData.go = 'coworking';
  n1.box('white', 7.8, CU, 0, 13, CU + 0.04, 3.2); led(n1, 8.2, CU - 0.015, 0.62, 12.2, CU, 0.66, 'cool'); led(n1, 11.7, CU - 0.015, 1.4, 11.74, CU, 3, 'cool'); ao(G.g1, 7.95, 0, 12.3, 1.2, Y, 0.4);
  await folga();
  // sala de máquinas, TI e servidores
  {
    b1.box('paint', 7.96, Y, 1.34, 10.34, Y + 0.02, 3.14, '#5b6064'); for (let x = 8.56; x < 10.3; x += 0.6) b1.box('paint', x, Y + 0.02, 1.34, x + 0.008, Y + 0.022, 3.14, '#3a3d40'); for (const z of [1.94, 2.54]) b1.box('paint', 7.96, Y + 0.02, z, 10.34, Y + 0.022, z + 0.008, '#3a3d40');
    for (let r = 0; r < 3; r++) { const x = 8.05 + r * 0.64, f = 2.3; b1.box('paint', x, Y + 0.02, f, x + 0.6, Y + 2.05, 3.1, '#1b1d20'); b1.box('paint', x + 0.04, Y + 0.08, f - 0.012, x + 0.56, Y + 2.0, f, '#0c0d0f');
      for (let u = 0; u < 17; u++) { const y = Y + 0.13 + u * 0.108; b1.box('paint', x + 0.06, y, f - 0.03, x + 0.54, y + 0.09, f - 0.012, u % 5 === 3 ? '#4a4e53' : '#2a2d31'); for (let k = 0; k < 4; k++) if (rnd() > 0.25) b1.box('paint', x + 0.1 + k * 0.035, y + 0.035, f - 0.034, x + 0.115 + k * 0.035, y + 0.05, f - 0.03, rnd() > 0.2 ? '#6dff74' : '#58b7ff'); }
      for (let k = 0; k < 3; k++) b1.box('paint', x + 0.1 + k * 0.15, Y + 2.05, 2.55, x + 0.2 + k * 0.15, Y + 2.07, 2.95, '#6d7277'); b1.rod('paint', [x + 0.45, Y + 2.05, 3.0], [x + 0.45, Y + 2.5, 3.0], 0.025, '#2f7a46'); }
    b1.box('metal', 7.98, Y + 2.5, 2.88, 10.34, Y + 2.53, 3.1, '#8d9296');
    // nobreaks, quadro elétrico, ar-condicionado e bancada de apoio
    for (const x of [10.0]) for (const z of [2.42, 2.78]) { b1.box('paint', x, Y + 0.02, z, x + 0.3, Y + 0.75, z + 0.3, '#2b2e32'); b1.box('paint', x - 0.006, Y + 0.55, z + 0.05, x, Y + 0.68, z + 0.25, '#67c465'); }
    b1.box('paint', 7.96, Y + 1.0, 1.55, 8.08, Y + 1.75, 2.05, '#c9ccce'); b1.box('soft', 8.5, Y + 2.35, 1.34, 9.4, Y + 2.65, 1.56, '#f1f1ee');
    b1.box('woodT', 9.95, Y + 0.72, 1.36, 10.34, Y + 0.75, 2.2); screen(b1, 10.18, Y + 0.75, 1.8, -H);
    glow(G.g1, 9.0, Y + 0.03, 2.15, 2.2, 0.7, [-H, 0], 0x6dff74, 0.25);
    // porta no corredor
    b1.box('paint', 9.55, Y, 1.205, 10.35, Y + 2.15, 1.222, '#7a7f83'); b1.box('metal', 9.62, Y + 1.0, 1.17, 9.74, Y + 1.03, 1.205, '#c9c9c9');
    sign(G.g1, picture(512, 128, (g, w) => { g.fillStyle = '#ffffff'; g.font = font(600, 62); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TI e servidores', w / 2, 66); }), 9.95, Y + 1.65, 1.2, 0.72, 0.18, Math.PI, { alpha: true });
  }
  await folga();
  // estúdio de podcast
  wallZ(b1, 1, 13, 3.2, 6.1, ['white', 'white'], Y, CU);
  glassWall(b1, 1, 'x', 7.1, 7.9, 13, Y, CU, [], 0.85, [0.7, 1.9]);
  b1.box('brickD', 7.94, Y, 7.0, 12.94, CU, 7.06); b1.box('raw', 7.94, Y, 3.255, 12.94, CU, 3.262); solid(1, 7.9, 6.98, 13, 7.1);
  b1.box('paint', 7.94, Y, 3.26, 7.98, CU, 7.0, '#7d7f80'); for (const z of [4.45, 5.75]) b1.box('paint', 7.98, Y, z - 0.004, 7.982, CU, z + 0.004, '#4c4e4f');
  { const X = 8.0, bar = (y0, z0, y1, z1) => b1.rod('cool', [X, Y + y0, z0], [X, Y + y1, z1], 0.016);
    bar(0.95, 3.3, 0.95, 6.98); bar(2.0, 3.3, 2.0, 6.98); bar(0.95, 6.75, 2.85, 5.95); bar(0.95, 6.2, 2.85, 5.4); bar(0.95, 4.0, 2.85, 4.75); bar(0.95, 3.5, 2.85, 4.25); glow(G.g1, 7.99, Y + 1.5, 5.1, 3.9, 2.4, [0, H], 0xfff0dc, 0.45); }
  b1.box('paint', 8.74, Y + 1.22, 6.95, 10.14, Y + 2.04, 7.0, '#0a0b0c'); b1.box('tv', 8.77, Y + 1.25, 6.945, 10.11, Y + 2.01, 6.95);
  sign(G.g1, picture(1024, 512, (g, w) => { g.strokeStyle = g.fillStyle = '#fff6e8'; g.shadowColor = '#ffb45e'; g.shadowBlur = 34; g.lineWidth = 11; g.beginPath(); g.roundRect(150, 150, 724, 230, 46); g.stroke(); g.font = font(600, 150); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ON AIR', w / 2, 272); }), 9.44, Y + 2.42, 6.985, 1.15, 0.575, Math.PI, { alpha: true }); glow(G.g1, 9.44, Y + 2.42, 6.99, 2.4, 1.5, [0, Math.PI], 0xffa04c, 0.45, true);
  await folga();
  // mesa de gravação com microfones
  b1.cyl('paint', 9.95, Y + 0.71, 6.0, Y + 0.75, 0.62, '#17181a', undefined, 0.62, 40); b1.cyl('paint', 9.95, Y, 6.0, Y + 0.71, 0.09, '#17181a'); b1.cyl('paint', 9.95, Y, 6.0, Y + 0.02, 0.34, '#17181a', undefined, 0.34, 32);
  { const of = F.office(); for (const a of [H, -H, Math.PI]) { const s = Math.sin(a), c = Math.cos(a); place(b1, of, 9.95 + s * 0.86, Y, 6.0 + c * 0.86, a + Math.PI); b1.rod('paint', [9.95 + s * 0.2, Y + 0.76, 6.0 + c * 0.2], [9.95 + s * 0.34, Y + 1.0, 6.0 + c * 0.34], 0.008, '#111'); b1.cyl('paint', 9.95 + s * 0.36, Y + 0.98, 6.0 + c * 0.36, Y + 1.15, 0.032, '#111', undefined, 0.032, 10); } }
  solid(1, 8.85, 5.15, 11.05, 6.98);
  await folga();
  // estar: sofá, mesa baixa e poltrona
  { const c = '#b9b7b1', sofa = new Batch(); sofa.slab('soft', 0, 0.12, 0, 1.7, 0.8, 0.32, 0.38, c); sofa.box('soft', -0.6, 0.42, -0.4, 0.6, 0.78, -0.2, c); for (const s of [-1, 1]) sofa.cyl('soft', s * 0.6, 0.12, -0.18, 0.78, 0.22, c); place(b1, sofa, 8.55, Y, 4.35, H); solid(1, 7.9, 3.4, 9.0, 5.15);
    b1.cyl('paint', 9.65, Y + 0.33, 4.15, Y + 0.36, 0.34, '#17181a', undefined, 0.34, 32); for (let i = 0; i < 4; i++) b1.rod('paint', [9.65 + Math.sin(i * H) * 0.3, Y, 4.15 + Math.cos(i * H) * 0.3], [9.65 + Math.sin(i * H) * 0.3, Y + 0.33, 4.15 + Math.cos(i * H) * 0.3], 0.01, '#17181a'); b1.cyl('soft', 9.62, Y + 0.36, 4.12, Y + 0.44, 0.11, '#d9d4ca'); solid(1, 9.35, 3.85, 9.95, 4.45);
    place(b1, F.armchair('#c4703a'), 10.75, Y, 4.2, -H - 0.2); solid(1, 10.4, 3.8, 11.15, 4.6); plant(b1, 8.4, Y, 3.55, 1.25); }
  await folga();
  // estante iluminada
  b1.box('woodT', 9.3, Y + 0.55, 3.26, 12.4, Y + 0.95, 3.62); solid(1, 9.3, 3.2, 12.4, 3.62);
  for (const y of [1.4, 1.85, 2.3]) { b1.box('woodT', 9.3, Y + y, 3.26, 12.4, Y + y + 0.03, 3.54); led(b1, 9.32, Y + y - 0.012, 3.28, 12.38, Y + y, 3.3); }
  for (const x of [9.3, 10.33, 11.37, 12.4]) { b1.box('paint', x - 0.015, Y + 0.5, 3.52, x + 0.015, CU, 3.55, '#17181a'); b1.box('paint', x - 0.015, Y + 0.5, 3.26, x + 0.015, CU, 3.29, '#17181a'); }
  for (const y of [0.95, 1.43, 1.88]) for (let x = 9.45; x < 12.2; x += 0.05 + rnd() * 0.04) if (Math.sin(x * 3.1 + y * 5) > 0.1) b1.box('paint', x, Y + y, 3.32, x + 0.035, Y + y + 0.2 + rnd() * 0.1, 3.48, ['#e6e1d6', '#3a3c3e', '#8b8f90', '#b98d5b', '#5b6b5e'][Math.floor(rnd() * 5)]); else if (rnd() > 0.86) b1.cyl('metal', x, Y + y, 3.4, Y + y + 0.2, 0.04, '#b88a4a');
  vines(b1, 9.45, Y + 2.05, 3.34, 10.2, Y + 2.62, 3.66, 110, 0.12); vines(b1, 11.5, Y + 2.05, 3.34, 12.3, Y + 2.62, 3.66, 110, 0.12);
  await folga();
  // teto técnico com trilhos de luz
  n1.box('black', 7.9, CU, 3.2, 13, CU + 0.04, 7.1); for (let i = 0; i < 16; i++) n1.box('metal', 8.2 + i * 0.29, CU - 0.07, 3.3, 8.25 + i * 0.29, CU - 0.02, 7.0, '#8d8a85');
  for (const z of [4.3, 5.6]) { n1.box('paint', 8.2, CU - 0.2, z - 0.015, 12.8, CU - 0.17, z + 0.015, '#111'); for (let x = 8.7; x < 12.8; x += 0.8) { n1.cyl('paint', x, CU - 0.36, z, CU - 0.2, 0.04, '#111', undefined, 0.04, 12); n1.cyl('cool', x, CU - 0.365, z, CU - 0.36, 0.034, undefined, undefined, 0.034, 12); } }
  ao(G.g1, 7.98, 3.26, 12.94, 7.0, Y, 0.5);
  await folga();
  // sala de reunião
  wallZ(b1, 1, 7.94, 7.1, 10.6, ['raw', 'raw'], Y, CU, [], 0.03);
  glassWall(b1, 1, 'z', 13, 7.1, 10.6, Y, CU, [[7.25, 8.2]], 0.85, [0.6, 1.8]);
  await folga();
  // porta do estúdio
  glassWall(b1, 1, 'z', 13, 6.1, 7.1, Y, CU, [[6.12, 7.06]], 0.9);
  mesaPoker(G.g1, art.poker, 10.6, Y, 8.85); const of2 = F.office();
  for (const k of [-0.75, 0, 0.75]) for (const s of [-1, 1]) place(b1, of2, 10.6 + k, Y, 8.85 + s * 0.98, s > 0 ? Math.PI : 0); place(b1, of2, 8.95, Y, 8.85, H); place(b1, of2, 12.2, Y, 8.85, -H); solid(1, 8.7, 7.75, 12.45, 9.95);
  b1.box('woodT', 7.98, Y + 0.35, 7.3, 8.38, Y + 0.85, 10.4); solid(1, 7.9, 7.2, 8.4, 10.5); b1.box('tv', 7.98, Y + 1.1, 7.95, 8.03, Y + 2.1, 9.75); led(b1, 8.0, Y + 2.4, 7.3, 8.02, Y + 2.42, 10.4); glow(G.g1, 7.985, Y + 2.0, 8.85, 3.1, 0.9, [0, H], 0xffc887, 0.6);
  sign(G.g1, logo(art.dark), 10.6, Y + 1.6, 10.545, 3.1, 1.09, Math.PI, { alpha: true }); b1.box('plaster', 7.94, Y, 10.55, 13, CU, 10.56);
  n1.box('white', 7.9, CU, 7.1, 13, CU + 0.04, 10.6); n1.box('paint', 9.1, CU - 0.42, 8.1, 12.1, CU - 0.2, 9.6, '#1c1d1f'); n1.box('warm', 9.14, CU - 0.43, 8.14, 12.06, CU - 0.42, 9.56); glow(G.g1, 10.6, Y + 0.012, 8.85, 4.6, 3.4, [-H, 0], 0xffd9a0, 0.22, true); ao(G.g1, 7.98, 7.14, 12.96, 10.54, Y, 0.5);
  await folga();
  // coworking
  n1.box('black', 13, CU, 1.25, W, CU + 0.04, 12.1); n1.box('black', STAIR.x1, CU, 0, W, CU + 0.04, 1.25);
  n1.box('carpetD', 14.15, Y, 5.4, 18.05, Y + 0.01, 10.5); n1.box('carpetD', 18.45, Y, 2.9, 21.1, Y + 0.01, 10.5);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const x = 14.3 + i * 1.95, z = 2.7 + k * 2.5; if (i < 2 && k === 0) continue; n1.slab('felt', x, CU - 0.42, z, 1.65, 2.3, 0.07, 0.24); }
  for (const x of [15.28, 17.23, 19.18]) for (let k = 0; k < 4; k++) if (!(x < 16 && k === 0)) { led(n1, x - 0.03, CU - 0.37, 1.8 + k * 2.5, x + 0.03, CU - 0.34, 3.5 + k * 2.5); }
  for (const [x, z0, z1] of [[16.1, 5.5, 10.4], [19.75, 3, 10.4]]) { n1.box('paint', x - 0.03, CU - 0.85, z0, x + 0.03, CU - 0.79, z1, '#1c1d1f'); led(n1, x - 0.02, CU - 0.855, z0, x + 0.02, CU - 0.85, z1); for (const z of [z0 + 0.4, z1 - 0.4]) n1.rod('paint', [x, CU - 0.8, z], [x, CU, z], 0.005, '#111'); }
  const bench = (x0, z0, x1, z1) => { b1.box('woodT', x0, Y + 0.7, z0, x1, Y + 0.74, z1); b1.box('paint', x0, Y + 0.66, z0, x1, Y + 0.7, z1, '#1c1d1f'); for (const x of [x0 + 0.03, x1 - 0.03]) for (const z of [z0 + 0.03, z1 - 0.03]) b1.box('paint', x - 0.03, Y, z - 0.03, x + 0.03, Y + 0.7, z + 0.03, '#1c1d1f'); };
  for (const zc of [6.55, 9.35]) { bench(14.3, zc - 0.68, 17.9, zc + 0.68); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const x = 14.9 + i * 1.2; place(b1, of2, x, Y, zc + s * 0.98, s > 0 ? Math.PI : 0); (i + (s > 0 ? 1 : 0)) % 3 ? screen(b1, x, Y + 0.74, zc + s * 0.2, s > 0 ? 0 : Math.PI) : laptop(b1, x, Y + 0.74, zc + s * 0.36, s > 0 ? 0 : Math.PI); } solid(1, 14.25, zc - 1.2, 17.95, zc + 1.2); }
  bench(19.1, 3.2, 20.4, 10.3); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = 3.8 + i * 1.18; place(b1, of2, 19.75 + s * 0.96, Y, z, s > 0 ? -H : H); i % 2 ? laptop(b1, 19.75 + s * 0.35, Y + 0.74, z, s * H) : screen(b1, 19.75 + s * 0.2, Y + 0.74, z, s * H); } solid(1, 18.55, 3.1, 20.95, 10.4);
  await folga();
  // três cabines individuais lado a lado, com as portas de vidro para o coworking
  const cab = [14.2, 15.3, 16.4, 17.5];
  glassWall(b1, 1, 'x', 4.0, 14.2, 17.5, Y, CU, cab.slice(0, 3).map(x => [x + 0.14, x + 0.92]), 0.9, [0.6, 1.9]); wallZ(b1, 1, 14.2, 1.3, 4.03, ['white', 'felt'], Y, CU); wallZ(b1, 1, 17.5, 1.3, 4.1, ['felt', 'brick'], Y, CU);
  for (const x of cab.slice(1, 3)) wallZ(b1, 1, x, 1.3, 3.97, ['felt', 'felt'], Y, CU, [], 0.03);
  for (const a of cab.slice(0, 3)) { const x = a + 0.55; b1.box('carpetD', a + 0.05, Y, 1.32, a + 1.05, Y + 0.008, 3.96); b1.box('woodT', a + 0.06, Y + 0.72, 1.33, a + 1.04, Y + 0.76, 1.95); place(b1, of2, x, Y, 2.5, Math.PI); laptop(b1, x, Y + 0.76, 1.66, 0); led(b1, a + 0.1, Y + 1.5, 1.33, a + 1.0, Y + 1.53, 1.37); }
  solid(1, 14.25, 1.3, 17.5, 4);
  n1.box('white', 14.2, CU - 0.02, 1.3, 17.5, CU, 4); for (const a of cab.slice(0, 3)) led(n1, a + 0.53, CU - 0.035, 1.6, a + 0.57, CU - 0.02, 3.7, 'cool');
  await folga();
  // estante e copa na lateral das cabines
  b1.box('woodT', 17.57, Y + 0.02, 2.46, 17.95, Y + 0.9, 4.0); b1.box('woodT', 17.57, Y + 1.6, 2.46, 17.85, Y + 1.63, 4.0); led(b1, 17.83, Y + 1.58, 2.46, 17.85, Y + 1.595, 4.0); for (const z of [2.42, 4.0]) b1.box('paint', 17.57, Y, z, 17.95, CU, z + 0.05, '#3f6b3c'); vines(b1, 17.6, Y + 1.35, 2.7, 17.86, Y + 1.95, 3.7, 90, 0.12); glow(G.g1, 17.58, Y + 1.25, 3.23, 1.5, 0.65, [0, H], 0xffc887, 0.7); solid(1, 17.5, 2.35, 18.0, 4.1);
  await folga();
  // sala de reunião pequena, de frente para o coworking
  glassWall(b1, 1, 'x', 2.3, 17.55, W - 0.05, Y, CU, [[20.4, 21.3]], 0.95, [0.6, 1.8]); solid(1, 17.5, 0, W, 2.35);
  b1.box('carpetD', 17.6, Y, 0.05, W - 0.06, Y + 0.008, 2.24); b1.slab('stone', 19.5, Y + 0.71, 1.15, 2.5, 0.8, 0.045, 0.36); b1.slab('paint', 19.5, Y, 1.15, 1.5, 0.34, 0.71, 0.16, '#3a3734');
  for (const k of [-0.75, 0, 0.75]) for (const q of [-1, 1]) place(b1, of2, 19.5 + k, Y, 1.15 + q * 0.7, q > 0 ? Math.PI : 0); for (const [x, q] of [[18.9, 1], [20.1, -1]]) laptop(b1, x, Y + 0.755, 1.15 + q * 0.16, q > 0 ? 0 : Math.PI);
  b1.box('tv', 17.58, Y + 1.15, 0.55, 17.63, Y + 1.95, 1.75); led(n1, 18.4, CU - 0.4, 1.13, 20.6, CU - 0.37, 1.17);
  await folga();
  // escritórios: cinco iguais e um maior
  const SALAS = [6.4, 8.65, 10.9, 13.15, 15.4, 17.65];
  glassWall(b1, 1, 'x', 12.1, 6.4, W, Y, CU, [...SALAS.slice(0, 5).map(x => [x + 0.15, x + 1.05]), [18.4, 19.4]], 0.95, [0.5, 1.9]); wallX(b1, 1, D - 0.06, 6.4, W, ['raw', 'raw'], Y, CU);
  for (const x of SALAS) x === 6.4 ? wallZ(b1, 1, x, 12.1, D, ['white', 'plaster'], Y, CU) : wallZ(b1, 1, x, 12.1, D, ['plaster', 'plaster'], Y, CU, [], 0.03);
  SALAS.forEach((a, i) => { const c = SALAS[i + 1] || 21.4; const x = (a + c) / 2 + (i > 4 ? 0.6 : 0); office(b1, x, a, c, i); });
  n1.box('white', 0, CU, 10.6, W, CU + 0.04, D); for (const x of [7.5, 9.8, 12, 14.3, 16.5, 19.6]) for (const z of [13, 14]) led(n1, x - 0.8, CU - 0.015, z, x + 0.8, CU, z + 0.035); for (let x = 8; x < 21; x += 2.2) n1.cyl('warm', x, CU - 0.01, 11.35, CU, 0.06);
  ao(G.g1, 13, 10.7, W, 12.1, Y, 0.4); servicos();
  await folga();
  // ala de serviço ao lado da plenária: banheiros masculino e feminino e depósito, no mesmo corredor
  function servicos() {
    const W2 = ['white', 'white'], Z = 12.1, A = [0.06, 2.2, 4.34, 6.34], F0 = 13.55;
    b1.box('white', 0, Y, 10.68, 0.06, CU, D); wall(1, -0.1, 10.6, 0.08, D); b1.box('white', 0, Y, D - 0.1, 6.4, CU, D); wall(1, 0, D - 0.12, 6.4, D);
    wallX(b1, 1, Z, 0, 6.4, W2, Y, CU, A.slice(0, 3).map(x => [x + 0.2, x + 1.1, 2.1])); for (const x of [A[1], A[2]]) wallZ(b1, 1, x, Z, D, W2, Y, CU, [], 0.04);
    const placa = (t, x) => sign(G.g1, picture(640, 128, (g, w) => { g.fillStyle = '#0c5a30'; g.font = font(600, 74); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(t, w / 2, 66); }), x, Y + 1.65, Z - 0.066, 0.86, 0.172, Math.PI, { alpha: true });
    ['Masculino', 'Feminino', 'Depósito'].forEach((t, i) => { const x = A[i]; placa(t, x + 1.6); b1.box('woodT', 0, 0.02, -0.02, 0.86, 2.08, 0.02, undefined, at(x + 0.22, Y, Z + 0.06, -H + 0.12)); });
    for (const [k, x0] of [[0, A[0]], [1, A[1]]]) {
      const x1 = A[k + 1] - 0.04, m = (x0 + x1) / 2 + 0.02; b1.box('stone', x0, Y, Z + 0.06, x1, Y + 0.006, D - 0.1); b1.box('tile', x0 + 0.04, Y, D - 0.115, x1, Y + 1.3, D - 0.1);
      // bancada com duas cubas e espelho
      b1.box('woodT', x1 - 0.44, Y + 0.5, 12.3, x1, Y + 0.8, 13.4); b1.box('marble', x1 - 0.46, Y + 0.8, 12.28, x1, Y + 0.84, 13.42); solid(1, x1 - 0.46, 12.28, x1, 13.42); b1.box('metal', x1 - 0.015, Y + 1.12, 12.34, x1, Y + 1.95, 13.36, '#b9c6ca'); led(b1, x1 - 0.03, Y + 1.96, 12.34, x1, Y + 1.99, 13.36);
      for (const z of [12.58, 13.12]) { cubaEm(b1, x1 - 0.25, Y + 0.84, z, 0.17); torneiraEm(b1, x1 - 0.06, Y + 0.84, z, -1); }
      // cabines ao fundo; no masculino, uma delas vira dois mictórios
      wallZ(b1, 1, m, F0, D - 0.1, W2, Y, Y + 2.24, [], 0.025);
      for (const [q, a, c] of [[0, x0, m], [1, m, x1]]) {
        const x = (a + c) / 2; if (!k && q) { for (const u of [-0.24, 0.24]) mictorioEm(b1, x + u, Y, D - 0.1); b1.box('metal', x - 0.01, Y + 0.45, D - 0.5, x + 0.01, Y + 1.25, D - 0.1, '#c9cccd'); solid(1, a, D - 0.45, c, D); continue; }
        wallX(b1, 1, F0, a, c, W2, Y, Y + 2.24, [[x - 0.34, x + 0.34, 2.05]], 0.025); vasoEm(b1, x, Y, D - 0.5, Math.PI); solid(1, x - 0.24, D - 0.85, x + 0.24, D); b1.box('woodT', 0, 0.12, -0.015, 0.64, 2.0, 0.015, undefined, at(x - 0.33, Y, F0 + 0.03, -H + 0.35));
      }
    }
    // depósito: estantes com caixas e cadeiras empilhadas
    const xa = A[2] + 0.04, xb = A[3]; for (const y of [0.1, 0.65, 1.2, 1.75]) { b1.box('woodT', xa, Y + y, D - 0.58, xb, Y + y + 0.03, D - 0.12); b1.box('woodT', xb - 0.42, Y + y, 12.75, xb, Y + y + 0.03, D - 0.6);
      for (let i = 0; i < 4; i++) { const h = 0.22 + ((i * 7 + y * 10) % 4) * 0.05, c = ['#b98a5a', '#c79a68', '#2f7a45', '#8f9396'][(i + Math.round(y * 4)) % 4], u = xa + 0.1 + i * 0.47; b1.box('paint', u, Y + y + 0.03, D - 0.52, u + 0.38, Y + y + 0.03 + h, D - 0.18, c); if (i < 3) b1.box('paint', xb - 0.37, Y + y + 0.03, 12.85 + i * 0.5, xb - 0.06, Y + y + 0.03 + h, 13.22 + i * 0.5, c); } }
    for (const x of [xa + 0.01, xb - 0.04]) b1.box('paint', x, Y, D - 0.6, x + 0.03, Y + 2.1, D - 0.57, '#1c1d1f'); for (const z of [12.75, 13.6]) b1.box('paint', xb - 0.43, Y, z, xb - 0.4, Y + 2.1, z + 0.03, '#1c1d1f');
    solid(1, xa, D - 0.6, xb, D); solid(1, xb - 0.44, 12.7, xb, D); const cad = F.chair(); for (let k = 0; k < 5; k++) place(b1, cad, xa + 0.32, Y + k * 0.13, 13.75, H); solid(1, xa, 13.45, xa + 0.6, 14.05);
    for (const x of [1.1, 3.2, 5.3]) led(n1, x - 0.5, CU - 0.015, 13, x + 0.5, CU, 13.035); for (const x of [1.2, 3.4, 5.6]) n1.cyl('warm', x, CU - 0.01, 11.35, CU, 0.06); ao(G.g1, 0.06, 10.7, 6.4, 12.04, Y, 0.35);
    sign(G.g1, picture(640, 128, (g, w) => { g.fillStyle = '#f6efe2'; g.font = font(600, 74); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Banheiros', w / 2, 66); }), 1.62, Y + 2.14, 10.494, 0.8, 0.16, Math.PI, { alpha: true });
  }
  function office(b, x, x0, x1, i) {
    const big = i > 4, z = 13.35; if (big) { b.slab('marble', x, Y + 0.71, z, 2.1, 0.9, 0.05, 0.42); } else b.box('woodT', x - 0.75, Y + 0.71, z - 0.33, x + 0.75, Y + 0.75, z + 0.33);
    for (const s of [-1, 1]) { b.box('paint', x + s * 0.62 - 0.03, Y, z - 0.25, x + s * 0.62 + 0.03, Y + 0.71, z + 0.25, '#1c1d1f'); place(b, F.armchair(big ? '#8a4b36' : '#a5604a'), x + s * 0.42, Y, z - 0.85, 0, 0.88); }
    place(b, of2, x, Y, z + 0.7, Math.PI); laptop(b, x, Y + 0.76, z + 0.05, 0); solid(1, x - 1.05, z - 1.2, x + 1.05, z + 1);
    for (const y of [1.15, 1.6, 2.05]) { b.box('woodT', x0 + 0.06, Y + y, 14.62, x1 - 0.06, Y + y + 0.03, D - 0.12); led(b, x0 + 0.06, Y + y - 0.012, 14.64, x1 - 0.06, Y + y, 14.66); glow(G.g1, (x0 + x1) / 2, Y + y - 0.22, D - 0.125, x1 - x0 - 0.1, 0.42, [0, Math.PI], 0xffc887, 0.7); books(b, x0 + 0.25 + (y * 10 % 3) * 0.3, Y + y + 0.03, 14.76, 7, 'x'); }
    for (let k = 0; k <= 3; k++) b.box('paint', x0 + 0.06 + (x1 - x0 - 0.12) * k / 3 - 0.012, Y, 14.6, x0 + 0.06 + (x1 - x0 - 0.12) * k / 3 + 0.012, CU, 14.63, '#1c1d1f');
    b.box('woodT', x0 + 0.06, Y + 0.4, 14.55, x1 - 0.06, Y + 0.85, D - 0.12); vines(b, x1 - 0.6, Y + 1.3, 14.62, x1 - 0.2, Y + 1.95, 14.8, 40, 0.11);
    if (big) { const c = '#ece7dc', s = new Batch(); s.slab('soft', 0, 0.12, 0, 1.6, 0.8, 0.3, 0.35, c); s.box('soft', -0.65, 0.4, -0.4, 0.65, 0.76, -0.2, c); place(b, s, x0 + 0.65, Y, 13.4, H); solid(1, x0, 12.6, x0 + 1.1, 14.3); b.add('soft', new THREE.SphereGeometry(0.12, 18, 12), at(x + 0.9, Y + 1.75, 14.76), '#d2572a'); }
  }
  await folga();
  // vista para a rua
  glassWall(b1, 1, 'z', W - 0.04, 0, 12.05, Y, CU, [], 1.25); wall(1, W - 0.12, 12, W, D); b1.box('plaster', W - 0.14, Y, 12.1, W - 0.1, CU, D);

  await folga();
  /* ================= FACHADA ================= */
  const hY = 7.85;
  ex.box('asphalt', W - 1, -0.32, -40, 70, -0.2, 45); ex.box('concrete', W, -0.2, -26, W + 2.5, -0.01, 8.3); ex.box('paint', W + 2.5, -0.22, -26, W + 2.58, 0.0, 8.3, '#1c1b1c');
  ex.box('brick', W - 0.05, -0.3, 12.2, W + 0.5, hY + 0.35, D + 0.3); ex.box('brick', 0, -0.3, D, W + 0.49, hY + 0.35, D + 0.3);
  ex.box('brick', W - 0.05, -0.3, 8, W + 0.16, UP + 0.1, 12.2); ex.box('brick', W - 0.05, -0.3, 7.75, W + 0.3, hY - 0.05, 8.05); ex.box('metal', W + 0.3, 1, 7.84, W + 0.36, 7, 7.9, '#7a2a24');
  ex.box('brick', W - 0.05, -0.1, 4.4, W + 0.2, 3.4, 7.75);
  ex.box('clad', W - 0.05, CU, 8.05, W + 0.14, hY, 12.2); ex.box('clad', W - 0.05, CU - 0.25, 0, W + 0.14, hY, 7.75);
  ex.box('black', 0, CU + 0.1, 0, W, hY - 0.1, D); ex.box('clad', 12, 3, -0.4, W + 0.14, hY, -0.13);
  await folga();
  // marquise
  ex.box('paint', W, 3.05, -26, W + 2.4, 3.12, 7.9, '#4a3b38'); ex.box('clad', W, 3.12, -26, W + 2.42, 3.92, 7.95); ex.box('paint', W + 2.42, 3.05, -26, W + 2.46, 3.95, 7.95, '#3d2f2e');
  for (let z = 6.6; z > -24; z -= 2.2) { ex.cyl('warm', W + 1.5, 3.035, z, 3.05, 0.07); glow(G.ext, W + 1.5, 0.002, z, 2.6, 2.6, [-H, 0], 0xffc887, 0.32, true); }
  await folga();
  // entrada de vidro
  for (const y of [[2.75, 3.05], [-0.02, 0.1]]) ex.box('paint', W - 0.06, y[0], 0, W + 0.1, y[1], 4.4, '#d9d4cc');
  for (const z of [0, 4.35]) ex.box('paint', W - 0.06, 0, z, W + 0.1, 3, z + 0.08, '#d9d4cc'); ex.box('glass', W - 0.01, 0.1, 2.6, W + 0.01, 2.75, 4.35); ex.box('glass', W - 0.01, 0.1, 0.08, W + 0.01, 2.75, 0.45); ex.box('paint', W - 0.03, 0.1, 2.56, W + 0.03, 2.75, 2.6, '#1a1b1d'); ex.box('paint', W - 0.03, 0.1, 0.42, W + 0.03, 2.75, 0.46, '#1a1b1d');
  wall(0, W - 0.05, 2.58, W + 0.1, 4.8); wall(0, W - 0.05, 0, W + 0.1, 0.45); solid(0, W + 0.02, 0, W + 0.2, 4.8);
  const doors = [0.46, 2.56].map((z, i) => { const p = new THREE.Group(); p.position.set(W, 0, z); const b = new Batch(), s = i ? -1 : 1; b.box('glass', -0.01, 0.1, 0, 0.01, 2.72, s * 1.03); b.box('metal', 0.03, 0.7, s * 0.9, 0.05, 1.6, s * 0.93, '#c9c5be'); b.box('paint', -0.02, 0.08, 0, 0.02, 0.14, s * 1.03, '#1a1b1d'); b.flush(p, M); G.ext.add(p); return { p, s }; });
  await folga();
  // cerca viva
  ex.box('hedge', W + 0.25, -0.3, 8.3, W + 1.5, 2.75, 22); ex.box('stone', W + 1.4, -0.3, 8.2, W + 1.62, 0.02, 22);
  for (let i = 0; i < 1500; i++) leafAt(ex, W + 1.44 + rnd() * 0.12, rnd() * 2.75, 8.3 + rnd() * 13, 0.13, 0.09, rnd() * 6, rnd() * 2, ['#22401d', '#2f5526', '#1a3316', '#3c6a30'][i % 4]);
  for (let i = 0; i < 420; i++) leafAt(ex, W + 0.3 + rnd() * 1.2, 2.72 + rnd() * 0.08, 8.3 + rnd() * 13, 0.15, 0.1, rnd() * 6, rnd() * 1.4, '#2f5526');
  await folga();
  // vizinhos, sem marca
  for (let i = 0; i < 4; i++) { const z = -0.4 - i * 6; ex.box('brick', W, 3.9, z - 0.5, W + 0.55, 6.6, z, '#776'); ex.box('clad', W - 0.3, 3.9, z - 6, W, 6.1, z - 0.5); ex.box('warm', W - 0.6, 0.15, z - 5.7, W - 0.55, 2.7, z - 0.6); ex.box('glass', W, 0.1, z - 5.8, W + 0.02, 2.8, z - 0.5); for (let k = 0; k < 6; k++) ex.box('paint', W - 0.54, 0.3 + (k % 3) * 0.75, z - 5.4 + (k > 2 ? 2.6 : 0), W - 0.4, 0.34 + (k % 3) * 0.75, z - 3.3 + (k > 2 ? 2.6 : 0), '#5a4636'); ex.box('paint', W - 0.02, 0, z - 3.05, W + 0.05, 3, z - 2.95, '#1a1b1d'); }
  ex.box('black', 0, 0, -30, W - 0.7, 6, -0.45);
  await folga();
  // vagas, dos dois lados da pista do estacionamento
  for (let i = 0; i < 13; i++) for (const x of [W + 5, W + 17]) ex.box('paint', x, -0.199, 9.7 - i * 2.7, x + 4.8, -0.195, 9.8 - i * 2.7, '#e4dfd3');
  for (const x of [W + 4.95, W + 21.8]) ex.box('paint', x, -0.199, -22.7, x + 0.1, -0.195, 9.8, '#e4dfd3');
  carro(ex, W + 7.5, 5.7, '#d9dbdc', 1); carro(ex, W + 7.4, -7.8, '#22262b', 1); carro(ex, W + 7.5, -13.2, '#7d1f1c', 1);
  [['#1d2024', 5.7], ['#c9ccce', 3], ['#5b6168', -2.4], ['#e6e6e2', -5.1], ['#1f3a56', -10.5], ['#2a2c2f', -15.9]].forEach(([c, z]) => carro(ex, W + 19.3, z, c, -1));
  await folga();
  // divisa: canteiro com árvores, postes, calçada e avenida
  ex.box('stone', W + 23.4, -0.25, -40, W + 23.7, 0.08, 45); ex.box('hedge', W + 23.7, -0.25, -40, W + 24.8, 0.75, 45); ex.box('stone', W + 24.8, -0.25, -40, W + 25.1, 0.08, 45); ex.box('concrete', W + 25.1, -0.25, -40, W + 27.6, -0.04, 45);
  for (let z = -36; z < 44; z += 5) ex.box('paint', W + 33, -0.199, z, W + 33.14, -0.195, z + 2.4, '#e4dfd3');
  for (let i = 0; i < 1400; i++) leafAt(ex, W + 23.7 + rnd() * 1.1, 0.7 + rnd() * 0.16, -24 + rnd() * 40, 0.2, 0.13, rnd() * 6, rnd() * 2, ['#22401d', '#2f5526', '#1a3316'][i % 3]);
  for (const [z, h] of [[-19, 5.4], [-12.4, 4.6], [-4.6, 5.8], [3.4, 5], [10.4, 5.6], [17.5, 4.8]]) {
    ex.cyl('paint', W + 24.25, -0.2, z, h * 0.62, 0.13, '#4a3a2c', undefined, 0.09, 8);
    for (let i = 0; i < 420; i++) { const t = rnd() * 6.283, f = Math.acos(2 * rnd() - 1), r = 1.75 * Math.cbrt(0.3 + rnd() * 0.7); leafAt(ex, W + 24.25 + Math.sin(f) * Math.cos(t) * r, h * 0.78 + Math.cos(f) * r * 0.72, z + Math.sin(f) * Math.sin(t) * r, 0.5, 0.3, rnd() * 6, rnd() * 2, ['#1f3a1b', '#2c5023', '#17300f', '#37612b'][i % 4]); }
  }
  for (const z of [-15.6, -0.6, 14]) { ex.cyl('paint', W + 23.1, -0.2, z, 6.4, 0.075, '#23262a', undefined, 0.055, 10); ex.box('paint', W + 21.7, 6.36, z - 0.05, W + 23.15, 6.44, z + 0.05, '#23262a'); ex.box('warm', W + 21.6, 6.32, z - 0.13, W + 22.4, 6.36, z + 0.13); glow(G.ext, W + 21.4, -0.17, z, 10, 10, [-H, 0], 0xffcf94, 0.42, true); glow(G.ext, W + 21.95, 6.3, z, 1.8, 1.8, [0, -H], 0xffdcae, 0.6, true); }
  await folga();
  // cidade ao fundo, com as janelas acesas
  { const t = picture(4096, 512, (g, w, h) => {
      const casa = (n, a, b, c, luz) => { let x = -40; while (x < w) { const l = 46 + rnd() * 120, t = a + rnd() * rnd() * b; g.fillStyle = c; g.fillRect(x, h - t, l, t); if (rnd() < 0.3) g.fillRect(x + l * 0.3, h - t - 14, l * 0.25, 14); for (let yy = h - t + 12; yy < h - 60; yy += 15) for (let xx = x + 9; xx < x + l - 9; xx += 13) if (rnd() < luz) { g.fillStyle = ['rgba(255,214,150,.85)', 'rgba(255,236,205,.7)', 'rgba(190,214,255,.5)'][Math.floor(rnd() * 3)]; g.fillRect(xx, yy, 6, 7); } x += l + rnd() * n; } };
      casa(90, 110, 330, '#5d5478', 0.12); casa(120, 90, 200, '#3a3853', 0.2);
      for (let i = 0; i < 520; i++) { g.fillStyle = ['#141d1a', '#1a2620', '#101715'][i % 3]; g.beginPath(); g.arc(rnd() * w, h - 14 - rnd() * 62, 16 + rnd() * 26, 0, 7); g.fill(); } });
    const c = new THREE.CylinderGeometry(58, 58, 15, 48, 1, true, 0.12, Math.PI - 0.24), m = new THREE.Mesh(c, new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, toneMapped: false })); m.position.set(W + 2, 7, 2); m.renderOrder = -1; G.ext.add(m); }
  await folga();
  // letreiros
  sign(G.ext, picture(2048, 720, (g, w) => { const s = w * 0.8 / art.color.width, iw = art.color.width * s, ih = art.color.height * s, x = (w - iw) / 2, y = (720 - ih) / 2; g.shadowColor = '#2dff5a'; g.shadowBlur = 90; g.globalAlpha = 0.85; g.drawImage(art.color, x, y, iw, ih); g.globalAlpha = 1; g.shadowBlur = 0; g.drawImage(art.color, x, y, iw, ih); }), W + 0.16, 7.18, 2.75, 4.1, 1.441, H, { alpha: true }); glow(G.ext, W + 0.15, 7.15, 2.75, 6.5, 2.4, [0, H], 0x35c95c, 0.3, true);
  sign(G.ext, picture(1024, 640, (g, w) => { g.shadowColor = '#ffd58a'; g.shadowBlur = 26; g.strokeStyle = g.fillStyle = '#fff0cf'; g.lineWidth = 46; g.lineJoin = 'round'; const mk = () => { g.beginPath(); g.moveTo(235, 400); g.quadraticCurveTo(400, 100, 470, 95); g.lineTo(650, 380); g.moveTo(640, 250); g.lineTo(705, 190); g.lineTo(820, 400); g.stroke(); g.font = font(800, 118); g.textAlign = 'center'; g.fillText('ARENA MALL', w / 2, 560); }; mk(); g.shadowBlur = 0; g.strokeStyle = g.fillStyle = '#17130f'; g.lineWidth = 34; mk(); }), W + 0.515, 6, 13.72, 2.5, 1.56, H, { alpha: true });
  led(ex, W + 0.15, CU - 0.27, 0, W + 0.16, CU - 0.25, 7.75);

  for (const [b, g] of [[b0, G.g0], [nc, G.g0], [b1, G.g1], [n1, G.g1], [ex, G.ext], [st, G.stair]]) await b.junta(g, M);
  for (const m of [...G.g0.children, ...G.g1.children]) if (m.userData.go) hot.push(m);
  // forros e lajes não fazem sombra: a luz de apoio vem de cima
  for (const m of G.g1.children) if (m.isMesh && [M.concrete, M.black, M.white].includes(m.material)) m.castShadow = false;
  for (const m of G.g0.children) if (m.isMesh && [M.raw, M.black, M.white, M.metal, M.deck].includes(m.material)) m.castShadow = false;
  G.ext.traverse(m => { m.castShadow = false; });
  return { G, M, solids, walls, hot, desks, tvs, doors, lounge, loungeSolids };
}

// carro estacionado: perfil lateral extrudado, com vidros, rodas e lanternas
function carro(b, x, z, cor, s) {
  const lado = (pts, w, bev) => { const p = new THREE.Shape(); pts.forEach(([u, v], i) => i ? p.lineTo(u, v) : p.moveTo(u, v)); const g = new THREE.ExtrudeGeometry(p, { depth: w - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 4 }); g.translate(0, 0, -(w - bev * 2) / 2); g.deleteAttribute('uv'); const n = g.index ? g.toNonIndexed() : g; n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); return n; };
  const m = at(x, -0.2, z, s > 0 ? 0 : Math.PI);
  b.add('metal', lado([[-2.0, 0.34], [-2.05, 0.72], [-1.85, 0.86], [-0.95, 0.94], [1.5, 0.96], [2.02, 0.9], [2.06, 0.5], [1.98, 0.3]], 1.78, 0.07), m, cor);
  b.add('paint', lado([[-1.0, 0.94], [-0.3, 1.38], [1.05, 1.4], [1.72, 0.95]], 1.5, 0.07), m, '#0e1114');
  b.add('metal', lado([[-0.28, 1.41], [-0.2, 1.46], [0.95, 1.47], [1.05, 1.42]], 1.34, 0.03), m, cor);
  for (const u of [-1.3, 1.32]) for (const w of [-0.82, 0.82]) { const g = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 24); g.rotateX(H); g.translate(u, 0.33, w); b.add('paint', g, m, '#121314'); const k = new THREE.CylinderGeometry(0.2, 0.2, 0.23, 16); k.rotateX(H); k.translate(u, 0.33, w * 1.02); b.add('metal', k, m, '#b9bdc0'); }
  for (const w of [-0.64, 0.64]) { b.box('paint', -2.13, 0.66, w - 0.2, -2.05, 0.78, w + 0.2, '#f4f1e6', m); b.box('paint', 2.07, 0.7, w - 0.2, 2.14, 0.84, w + 0.2, '#a81712', m); }
  b.box('paint', -1.9, 0.012, -0.85, 1.9, 0.016, 0.85, '#171717', m);
}
// mesa estilo poker do Hub: tampo com a arte aprovada, borda acolchoada, porta-copos cromados e base em tronco de cone
function mesaPoker(group, tampo, x, y, z) {
  const N = LEVE ? 48 : 96, HL = 0.65; // meia parte reta
  const volta = (r, i) => { const P = 4 * HL + 2 * Math.PI * r; let d = i / N * P; // anda pelo contorno
    if (d < 2 * HL) return [HL - d, r]; d -= 2 * HL; if (d < Math.PI * r) { const t = d / r; return [-HL - Math.sin(t) * r, Math.cos(t) * r]; } d -= Math.PI * r; if (d < 2 * HL) return [-HL + d, -r]; const t = (d - 2 * HL) / r; return [HL + Math.sin(t) * r, -Math.cos(t) * r]; };
  const malha = (perfil, mat, k = 1) => { const p = [], ix = []; // perfil = [raio, altura]; k encurta a parte reta
    for (let i = 0; i <= N; i++) for (const [r, h] of perfil) { const [a, b] = volta(0.5, i % N), reto = Math.max(-HL, Math.min(HL, a)), nx = (a - reto) / 0.5, nz = b / 0.5; p.push(reto * k + nx * r, h, nz * r); }
    const m = perfil.length; for (let i = 0; i < N; i++) for (let j = 0; j < m - 1; j++) { const q = i * m + j; ix.push(q, q + m, q + 1, q + 1, q + m, q + m + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  const couro = new THREE.MeshStandardMaterial({ color: 0x211f1d, roughness: 0.42, side: THREE.DoubleSide }), base = new THREE.MeshStandardMaterial({ color: 0x35343a, roughness: 0.6, side: THREE.DoubleSide }), cromo = new THREE.MeshStandardMaterial({ color: 0xc9cdd2, roughness: 0.22, metalness: 0.7, side: THREE.DoubleSide }), fundo = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.5 });
  const rolo = []; for (let j = 0; j <= 14; j++) { const t = -0.35 + j / 14 * (Math.PI + 0.9); rolo.push([0.565 + Math.cos(t) * 0.085, 0.735 + Math.sin(t) * 0.055]); } malha([[0.5, 0.68], ...rolo], couro);
  malha([[0.33, 0], [0.33, 0.02], [0.24, 0.69]], base, 0.72);
  const f = new THREE.Shape(); f.moveTo(-HL, -0.5); f.lineTo(HL, -0.5); f.absarc(HL, 0, 0.5, -Math.PI / 2, Math.PI / 2); f.lineTo(-HL, 0.5); f.absarc(-HL, 0, 0.5, Math.PI / 2, Math.PI * 1.5);
  const fg = new THREE.ShapeGeometry(f, 20), uv = fg.attributes.uv, ps = fg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / 2.42 + 0.5, ps.getY(i) / 1.163 + 0.5);
  const feltro = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: tampo, roughness: 0.95 })); feltro.rotation.set(-Math.PI / 2, 0, Math.PI); feltro.position.set(x, y + 0.752, z); feltro.receiveShadow = true; group.add(feltro);
  for (const [cx, cz] of [[-0.62, 1], [0, 1], [0.62, 1], [-0.62, -1], [0, -1], [0.62, -1], ...[-1, 1].flatMap(s => [-1, 1].map(t => [s * (HL + 0.565 * Math.cos(0.42)), t * Math.sin(0.42)]))]) {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.012, 20, 1, true), cromo), q = new THREE.Mesh(new THREE.RingGeometry(0.033, 0.046, 20), cromo), d = new THREE.Mesh(new THREE.CircleGeometry(0.034, 20), fundo); q.rotation.x = d.rotation.x = -Math.PI / 2;
    for (const [m, h] of [[o, 0.79], [q, 0.7965], [d, 0.7955]]) { m.position.set(x + cx, y + h, z + cz * 0.565); group.add(m); }
  }
}
function laptop(b, x, y, z, ry) { const m = at(x, y, z, ry); b.box('metal', -0.16, 0, -0.11, 0.16, 0.012, 0.11, '#9b9da0', m); b.box('metal', -0.16, 0.01, -0.125, 0.16, 0.22, -0.115, '#8b8d90', m); b.box('cool', -0.145, 0.025, -0.1145, 0.145, 0.205, -0.1135, undefined, m); }
function screen(b, x, y, z, ry) { const m = at(x, y, z, ry); b.box('paint', -0.27, 0.12, -0.02, 0.27, 0.45, 0.01, '#1c1d20', m); b.box('tv', -0.255, 0.135, 0.01, 0.255, 0.435, 0.012, undefined, m); b.box('paint', -0.02, 0, -0.04, 0.02, 0.16, -0.02, '#1c1d20', m); b.box('paint', -0.11, 0, -0.08, 0.11, 0.012, 0.06, '#1c1d20', m); b.box('paint', -0.2, 0, 0.2, 0.2, 0.015, 0.32, '#2a2b2e', m); }
function books(b, x, y, z, n) { const C = ['#1f2326', '#e9e4da', '#7b2f22', '#e9e4da', '#30343a', '#c9b48c', '#eeeae2']; for (let i = 0; i < n; i++) { const w = 0.028 + rnd() * 0.025, h = 0.19 + rnd() * 0.07; b.box('soft', x, y, z - 0.08, x + w, y + h, z + 0.08, C[Math.floor(rnd() * 7)]); x += w + 0.003; } }

// Grade arquitetônica inclinada, da identidade do Hub
export function grid(g, w, h, a = 0.5, step = 150) {
  const q = g.createLinearGradient(0, h, w, 0); q.addColorStop(0, 'rgba(103,196,101,0)'); q.addColorStop(1, `rgba(103,196,101,${a})`); g.strokeStyle = q; g.lineWidth = 3;
  for (let x = -h; x < w + h; x += step) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h * 0.42, 0); g.stroke(); }
}
// telas da plenária: peças na identidade do Hub, sem fotos
export function telaMarca(g, w, h, art, tipo) {
  const q = g.createLinearGradient(0, h, w, 0); q.addColorStop(0, '#04170d'); q.addColorStop(0.5, '#00552f'); q.addColorStop(1, '#16a34d'); g.fillStyle = q; g.fillRect(0, 0, w, h); grid(g, w, h, 0.5, 130);
  const r = g.createRadialGradient(w * 0.95, h * 0.1, 0, w * 0.95, h * 0.1, w * 0.7); r.addColorStop(0, 'rgba(150,255,140,.38)'); r.addColorStop(1, 'rgba(60,200,90,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h);
  const m = w * 0.08, ih = art.symbol.height / art.symbol.width; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
  if (tipo === 'marca') {
    const lw = w * 0.27; g.drawImage(art.white, m, h * 0.11, lw, lw * art.white.height / art.white.width);
    g.font = font(400, 54); g.fillText('A plataforma de', m, h * 0.46); g.font = font(800, 118); g.fillText('Alta performance', m, h * 0.46 + 122); g.fillText('empresarial', m, h * 0.46 + 238);
    g.fillStyle = '#67c465'; g.fillRect(m, h * 0.88, w * 0.14, 8);
  } else if (tipo === 'frase') {
    g.save(); g.globalAlpha = 0.13; g.drawImage(art.symbol, w * 0.42, h * 0.16, w * 0.75, w * 0.75 * ih); g.restore();
    g.font = font(800, 116); g.fillText('A casa do', m, h * 0.38); g.fillText('empreendedor', m, h * 0.38 + 124); g.fillStyle = '#a9f0a0'; g.fillText('do Norte', m, h * 0.38 + 248);
  } else if (tipo === 'lema') {
    const iw = w * 0.62; g.save(); g.shadowColor = '#7dff84'; g.shadowBlur = 60; g.drawImage(art.symbol, m, h * 0.12, iw, iw * ih); g.restore();
    g.font = font(800, 92); ['Se for', 'pra ir,', 'vai de', 'All In!'].forEach((t, i) => { g.fillStyle = i > 1 ? '#a9f0a0' : '#fff'; g.fillText(t, m, h * 0.54 + i * 98); });
  }
}
function telaRecepcao(g, w, h, art) {
  telaMarca(g, w, h, art, ''); const m = w * 0.09;
  g.save(); g.globalAlpha = 0.14; g.drawImage(art.symbol, w * 0.2, h * 0.56, w * 1.0, w * art.symbol.height / art.symbol.width); g.restore();
  const lw = w * 0.5; g.drawImage(art.white, m, h * 0.08, lw, lw * art.white.height / art.white.width); g.fillStyle = '#fff'; g.font = font(400, 74); g.fillText('Bem-vindos à', m, h * 0.36); g.font = font(800, 118); g.fillText('Casa do', m, h * 0.36 + 130); g.font = font(800, 104); g.fillText('empreendedor', m, h * 0.36 + 245); g.fillStyle = '#a9f0a0'; g.fillText('do Norte', m, h * 0.36 + 360);
}
// placas verdes dos banheiros
const pictos = {};
function PICTO(t) {
  return pictos[t] ||= picture(256, 384, (g, w, h) => {
    g.fillStyle = '#1f7a55'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#f4f6f2'; g.lineCap = g.lineJoin = 'round';
    if (t === 'pcd') { g.beginPath(); g.arc(112, 82, 24, 0, 7); g.fill(); g.lineWidth = 24; g.beginPath(); g.moveTo(114, 122); g.lineTo(122, 200); g.lineTo(176, 200); g.lineTo(200, 268); g.stroke(); g.beginPath(); g.moveTo(118, 156); g.lineTo(168, 156); g.stroke(); g.lineWidth = 18; g.beginPath(); g.arc(124, 238, 62, -0.1 + 0.5, Math.PI * 1.35); g.stroke(); return; }
    g.beginPath(); g.arc(128, 78, 28, 0, 7); g.fill(); g.beginPath(); if (t === 'f') { g.moveTo(104, 116); g.lineTo(152, 116); g.lineTo(192, 244); g.lineTo(64, 244); } else g.rect(86, 116, 84, 130); g.closePath(); g.fill(); g.fillRect(98, 240, 24, 80); g.fillRect(134, 240, 24, 80);
  });
}
function poster(g, w, h, art, lines) {
  const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#0d1f16'); q.addColorStop(0.5, '#0a3a20'); q.addColorStop(1, '#07140d'); g.fillStyle = q; g.fillRect(0, 0, w, h); grid(g, w, h, 0.35, 120);
  g.drawImage(art.symbol, 60, 80, 170, 97); g.fillStyle = '#f3f1ea'; g.font = font(800, 84); lines.forEach((l, i) => g.fillText(l, 58, 330 + i * 92));
  g.save(); g.shadowColor = '#6dff74'; g.shadowBlur = 50; g.strokeStyle = '#8df08a'; g.lineWidth = 16; g.lineJoin = 'round'; g.beginPath(); g.moveTo(w * 0.1, h * 0.95); g.lineTo(w * 0.42, h * 0.64); g.lineTo(w * 0.6, h * 0.8); g.lineTo(w * 0.72, h * 0.7); g.lineTo(w * 0.92, h * 0.95); g.stroke(); g.restore();
}
export function ledArt(g, w, h, art) {
  const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#04170d'); q.addColorStop(0.34, '#00482a'); q.addColorStop(0.7, '#007a3b'); q.addColorStop(1, '#16b556'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.save(); g.globalAlpha = 0.5; grid(g, w, h, 0.55, 190); g.restore();
  // seta de luz subindo
  const T = [w * 0.905, h * 0.1], path = (dx, dy) => { g.beginPath(); g.moveTo(w * 0.6 + dx, h * 1.08 + dy); g.bezierCurveTo(w * 0.72 + dx * 0.8, h * 1.0 + dy * 0.6, w * 0.87 + dx * 0.35, h * 0.85, T[0] + dx * 0.05, T[1]); };
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  const r = g.createRadialGradient(w * 0.85, h * 0.75, 0, w * 0.85, h * 0.75, h * 0.95); r.addColorStop(0, 'rgba(170,255,150,.55)'); r.addColorStop(1, 'rgba(60,200,90,0)'); g.fillStyle = r; g.fillRect(w * 0.5, 0, w * 0.5, h);
  for (let i = -9; i <= 9; i++) { const k = 1 - Math.abs(i) / 10; for (const [lw, a] of [[34, 0.05], [12, 0.13], [4, 0.75]]) { g.strokeStyle = `rgba(${150 + 90 * k},255,${130 + 90 * k},${a * (0.35 + k * 0.65)})`; g.lineWidth = lw * (0.5 + k); path(i * 46, i * 9); g.stroke(); } }
  for (const s of [-1, 1]) for (const [lw, a] of [[70, 0.08], [34, 0.2], [13, 0.95]]) { g.strokeStyle = `rgba(214,255,196,${a})`; g.lineWidth = lw; g.beginPath(); g.moveTo(T[0], T[1]); g.quadraticCurveTo(T[0] + s * h * 0.12, h * 0.3, T[0] + s * h * 0.34, h * 0.47); g.stroke(); }
  g.restore();
  const lw = 760, lh = lw * art.white.height / art.white.width; g.drawImage(art.white, 200, (h - lh) / 2, lw, lh); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(1130, h * 0.24, 4, h * 0.52);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = '#f6f8f4'; g.font = font(400, 74); g.fillText('A plataforma de', 1290, 215); g.font = font(800, 168); g.fillText('Alta performance', 1282, 385); g.fillText('empresarial', 1282, 545); g.font = font(400, 74); g.fillText('do Norte do Brasil', 1290, 660);
}
