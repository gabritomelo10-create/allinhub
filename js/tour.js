// Passeio: câmera, caminhada, rotas, troca de layouts e telas da plenária.
import { THREE, F, merged, LEVE, folga } from './kit.js';
import { build, loadArt, telaMarca, UP, STAIR, font, wrap, grid } from './building.js';
import { LAYOUTS, arrange, tierHeight, pisoAlto } from './layouts.js';
import { createFacade } from './facade.js';

const EYE = 1.62, R = 0.24, CELL = 0.2, NX = 108, NZ = 76;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
const angle = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
// yaw 0 olha para +z; PI/2 olha para +x
export const PLACES = {
  recepcao: { name: 'Recepção', x: 21.1, z: 1.75, lv: 0, yaw: -1.2, pitch: -0.2, zoom: -0.8 },
  salao: { name: 'Recepção', x: 17.75, z: 1.75, lv: 0, yaw: -1.33, pitch: -0.24 }, // recepção vista de dentro, para ver os layouts
  auditorio: { name: 'Auditório', x: 12.05, z: 6.8, lv: 0, yaw: 0, pitch: -0.24 },
  plenaria: { name: 'Plenária', x: 6.75, z: 0.75, lv: 1, yaw: -0.36, pitch: -0.3 },
};
// Quanto a câmera sobe acima dos olhos em cada sala, para o espaço aparecer inteiro. Entre uma sala e outra ela desce, para passar pelas portas
const ERGUE = { recepcao: 0.3, auditorio: 1.25, plenaria: 1.05 };
// Só nestas salas a pessoa anda por conta própria. O resto do prédio é passagem.
export const LIVRES = ['auditorio', 'plenaria'];
// Enquadramentos: lado que fica no alto na visão superior
const PLANTA = [0, 0, 21.4, 14.9]; // a vista de cima mostra sempre o andar inteiro
const VIEWS = {
  recepcao: { y: 0, top: [0, 1] },
  auditorio: { y: 0, top: [0, 1] },
  plenaria: { y: UP, top: [1, 0] },
};
// nomes que aparecem na vista de cima: x0, z0, x1, z1; vale o primeiro que contém o ponto
const NOMES = [[
  [10.4, 4.8, 13.7, 6.45, 'Cabine de controle'], [3.2, 13.45, 21.4, 14.95, 'Palco'], [3.2, 4.8, 21.4, 13.45, 'Auditório'],
  [12.3, 0, 17.4, 1.25, 'Escada para a plenária'], [17.4, 0, 21.4, 4.8, 'Recepção'], [10.6, 0, 17.4, 4.8, 'Sala de espera'], [0, 1.9, 1.45, 4.38, 'Copa de apoio'], [0, 4.38, 1.95, 5.6, 'Banheiro feminino 1'], [0, 5.6, 1.95, 6.82, 'Banheiro feminino 2'], [0, 6.82, 1.95, 8.34, 'Banheiro feminino 3, acessível'], [0, 8.34, 3.2, 11.4, 'Banheiro masculino'], [0, 11.4, 3.2, 15, 'Camarim'], [0, 1.9, 3.2, 8.34, 'Banheiros'], [3.2, 0, 10.6, 4.8, 'Café'], [0, 0, 3.2, 1.9, 'Café'],
], [
  [0, 0, 7.9, 10.6, 'Plenária'], [7.9, 1.28, 10.4, 3.2, 'TI e servidores'], [7.9, 3.2, 13, 7.1, 'Estúdio'], [7.9, 7.1, 13, 10.6, 'Sala de conselho'],
  [12.3, 0, 17.45, 1.3, 'Escada'], [14.2, 1.3, 15.3, 4.05, 'Cabine 1'], [15.3, 1.3, 16.4, 4.05, 'Cabine 2'], [16.4, 1.3, 17.5, 4.05, 'Cabine 3'], [17.5, 0, 21.5, 2.3, 'Sala de reunião'],
  ...[6.4, 8.65, 10.9, 13.15, 15.4].map((x, i) => [x, 12.1, x + 2.25, 15, `Escritório ${i + 1}`]), [17.65, 12.1, 21.5, 15, 'Escritório 6'],
  [0, 12.1, 2.2, 15, 'Banheiro masculino'], [2.2, 12.1, 4.34, 15, 'Banheiro feminino'], [4.34, 12.1, 6.4, 15, 'Depósito'], [0, 10.6, 21.5, 12.1, 'Corredor'], [7.9, 0, 13, 3.2, 'Circulação'], [13, 4.05, 21.5, 10.6, 'Coworking'], [17.5, 2.3, 21.5, 4.05, 'Coworking'], [13, 1.3, 14.2, 4.05, 'Circulação'],
]];
// ajustes para tela em pé
const TALL = { recepcao: { yaw: -1.43 } };
const roomAt = (x, z, lv) => {
  if (lv === 0) return x > W0 ? 'rua' : z > 4.8 && x > 3.2 ? 'auditorio' : x > 10.6 ? 'recepcao' : 'cafe';
  if ((x < 7.9 && z < 10.6) || (z > 10.6 && x < (z > 12.1 ? 6.4 : 7.7))) return 'plenaria'; // a plenária inclui o corredor dos banheiros
  if (x < 13 && z > 7.1 && z < 10.6) return 'reuniao'; if (x < 13 && z > 3.2 && z < 7.1) return 'estudio';
  return (x < 13 && z < 3.2) || (x < 17.45 && z < 1.35) ? 'hall' : z > 12.1 ? 'escritorios' : 'coworking';
};
const W0 = 21.5;

export async function createTour(canvasEl, { onRoom, onReady, onBlocked, onView, onPlacas = () => {}, onNome = () => {}, onPasso = () => {}, area = () => [0, 0.1, 1, 0.9], reduced }) {
  const art = await loadArt(); await folga(true); // monta por partes, para a página não travar
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio || 1, LEVE ? 1.25 : 1.75);
  const MIN = LEVE ? 0.7 : 0.8; renderer.setPixelRatio(ratio); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  renderer.setClearColor(0x17191b); const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4); renderer.clippingPlanes = LEVE ? [] : [cut]; // no celular o corte só liga na vista de cima: ligado, pesa em cada ponto da tela
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = LEVE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.05, 260);

  // luz ambiente a partir de uma sala simples com réguas de LED
  { const s = new THREE.Scene(), box = (w, h, d, x, y, z, c, k = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    box(20, 8, 20, 0, 2, 0, '#99958f', 0.62); box(20, 0.1, 20, 0, -1.9, 0, '#8a8781', 0.6); for (let i = -3; i <= 3; i++) box(0.35, 0.05, 14, i * 2.6, 5.6, 0, '#fff3e2', 9); box(0.1, 4, 14, 9.6, 2, 0, '#cbb096', 1); box(14, 3, 0.1, 0, 2, 9.6, '#ffeedd', 1.6);
    const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, 0.03).texture; scene.environmentIntensity = 0.72; p.dispose(); }
  // céu de fim de tarde
  { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 300); q.addColorStop(0, '#16275a'); q.addColorStop(0.5, '#3b4d92'); q.addColorStop(0.78, '#9a7da6'); q.addColorStop(0.93, '#eba06a'); q.addColorStop(1, '#f7c07c'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); g.fillStyle = 'rgba(18,30,78,.5)'; const l = g.createLinearGradient(0, 0, 512, 0); l.addColorStop(0, 'rgba(18,30,78,.0)'); l.addColorStop(0.5, 'rgba(18,30,78,.72)'); l.addColorStop(1, 'rgba(18,30,78,0)'); g.fillStyle = l; g.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.offset.x = 0.18; const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, toneMapped: false })); sky.position.x = 20; scene.add(sky); scene.userData.sky = sky; }

  await folga(true);   onPasso(0.1); const B = await build(art), { G } = B; onPasso(0.45); await folga(true); scene.add(G.ext, G.g0, G.g1, G.stair, G.cap);
  // topo das paredes, visível só na visão superior
  const tops = B.walls.map((list, lv) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xf2f0ea }); for (const [a, b, c, d, stair] of list) { if (stair || c - a < 0.02 || d - b < 0.02) continue; const q = new THREE.Mesh(new THREE.BoxGeometry(c - a, 0.03, d - b), m); q.position.set((a + c) / 2, (lv ? UP : 0) + 2.225, (b + d) / 2); g.add(q); } g.visible = g.matrixAutoUpdate = false; scene.add(g); return g; });
  const hemi = new THREE.HemisphereLight(0xfffaf3, 0xb3aba1, 0.85); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff8ee, 1.25); sun.castShadow = true; sun.shadow.mapSize.set(LEVE ? 1024 : 2048, LEVE ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5; scene.add(sun, sun.target);
  const lamps = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffe3c2, 6, 9, 1.6); scene.add(l); return l; });
  const LIGHT = {
    rua: { c: [18, 0, 3], s: 14, sun: 1.5, hemi: 0.8, off: [13, 9, 5], lamps: [[23, 2.7, 2, 9], [23, 2.7, 6, 7], [18, 2.4, 3, 8], [19.5, UP + 2.3, 7, 9]] },
    recepcao: { c: [15, 0, 2.4], s: 7.5, sun: 1.05, hemi: 0.9, lamps: [[19.8, 2.3, 3.6, 5], [15.5, 2.4, 3.4, 5], [11.5, 2.4, 2.4, 5], [6.8, 2.2, 3, 5]] },
    auditorio: { c: [12.2, 0, 9.8], s: 10, sun: 1.05, hemi: 0.72, lamps: [[7, 2.6, 13, 5], [12.4, 2.6, 13, 5], [18, 2.6, 13, 5], [12.4, 2.7, 8, 4]] },
    plenaria: { c: [3.9, UP, 5.3], s: 6.6, sun: 1.05, hemi: 0.9, lamps: [[7, UP + 2.5, 2.2, 5], [7, UP + 2.5, 8.4, 5], [1, UP + 2.4, 5.3, 4], [4, UP + 2.4, 5.3, 3]] },
    coworking: { c: [15, UP, 7.6], s: 9, sun: 1.15, hemi: 0.85, lamps: [[16, UP + 2.2, 7.5, 5], [19.8, UP + 2.2, 7, 5], [10.6, UP + 2.2, 8.8, 5], [10.4, UP + 2.1, 4.6, 5]] },
  };
  const rua = await createFacade(W0); scene.add(rua.group);
  let zone = null;
  function light(z) {
    z = { cafe: 'recepcao', hall: 'coworking', reuniao: 'coworking', estudio: 'coworking', escritorios: 'coworking' }[z] || z; if (z === zone) return; zone = z;
    const L = LIGHT[z]; sun.intensity = L.sun; hemi.intensity = L.hemi; const o = L.off || [1.6, 12, -1.2]; sun.position.set(L.c[0] + o[0], L.c[1] + o[1], L.c[2] + o[2]); sun.target.position.set(...L.c);
    const c = sun.shadow.camera; c.left = c.bottom = -L.s; c.right = c.top = L.s; c.near = 6; c.far = L.off ? 34 : 14; c.updateProjectionMatrix(); shadowDirty = 2;
    L.lamps.forEach((l, i) => { lamps[i].position.set(l[0], l[1], l[2]); lamps[i].intensity = l[3]; });
  }
  let shadowDirty = 2;

  /* ---------- móveis dos layouts ---------- */
  const fm = B.M.paint;
  const pool = (piece, n) => { const m = new THREE.InstancedMesh(merged(piece), fm, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G[n < 0 ? 'g0' : 'g0'].add(m); return { m, n, cur: Array.from({ length: n }, () => [12, 0, 9, 0, 0]), from: null, to: null }; };
  const sets = {
    auditorio: { chairs: pool(F.chair(), 180), rect: pool(F.desk(), 50), round: pool(F.banquet('#1a1b1e', true), 16), high: pool(F.high(), 22), run: pool(F.runway(), 1), agua: pool(F.agua(), 2), y: () => 0 },
    recepcao: { chairs: pool(F.chair(), 40), rect: pool(F.desk(), 6), round: pool(F.banquet(), 4), high: pool(F.high(), 10), buffet: pool(F.buffet(), 1), cafe: pool(F.cafe(), 2), balcao: pool(F.balcao(), 1), y: () => 0 },
    plenaria: { chairs: pool(F.office(), 56), round: pool(F.round(), 16), high: pool(F.high(), 14), y: (x, z) => UP + tierHeight(x, z) + 0.012 },
  };
  for (const k of ['chairs', 'round', 'high']) G.g1.add(sets.plenaria[k].m);
  await folga();
  const dyn = { auditorio: [], plenaria: [], recepcao: [] }, current = {}, anim = {};
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  function write(p) { p.cur.forEach(([x, y, z, a, s], i) => p.m.setMatrixAt(i, m4.compose(v1.set(x, y, z), q4.setFromAxisAngle(up, a), v2.setScalar(Math.max(s, 0.0001))))); p.m.instanceMatrix.needsUpdate = true; }
  function setLayout(room, id, instant, n) {
    const base = LAYOUTS[room].find(v => v.id === id); if (!base) return; const l = arrange(base, n); current[room] = id; const S = sets[room];
    for (const k of ['chairs', 'rect', 'round', 'high', 'run', 'buffet', 'cafe', 'balcao', 'agua']) { const p = S[k]; if (!p) continue; const list = l[k]; p.from = p.cur.map(v => v.slice());
      p.to = p.cur.map((v, i) => { const t = list[i]; if (!t) return [v[0], v[1], v[2], v[3], 0]; return [t[0], S.y(t[0], t[1]), t[1], t[2] || 0, 1]; });
      p.from.forEach((f, i) => { if (f[4] === 0) { const t = p.to[i]; f[0] = t[0]; f[1] = t[1]; f[2] = t[2]; f[3] = t[3]; } else p.to[i][3] = f[3] + angle(f[3], p.to[i][3]); }); }
    dyn[room] = [...l.chairs.map(([x, z]) => [x - 0.23, z - 0.23, x + 0.23, z + 0.23]), ...l.rect.map(([x, z, a]) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = 0.85 * c + 0.2 * s, d = 0.85 * s + 0.2 * c; return [x - w, z - d, x + w, z + d]; }), ...l.round.map(([x, z]) => { const r = room === 'plenaria' ? 0.35 : 0.7; return [x - r, z - r, x + r, z + r]; }), ...l.high.map(([x, z]) => [x - 0.28, z - 0.28, x + 0.28, z + 0.28]), ...[...l.buffet, ...l.cafe].map(([x, z]) => [x - 1.25, z - 0.42, x + 1.25, z + 0.42]), ...l.run.map(([x, z]) => [x - 0.8, z - 3, x + 0.8, z + 3]), ...l.agua.map(([x, z, a]) => a ? [x - 0.24, z - 0.92, x + 0.24, z + 0.92] : [x - 0.92, z - 0.24, x + 0.92, z + 0.24])];
    if (room === 'recepcao') { B.lounge.visible = l.base; if (l.base) dyn[room] = [...B.loungeSolids, ...dyn[room]]; }
    if (room === 'plenaria') { B.desks.visible = l.desks; }
    grids = [null, null]; anim[room] = instant || reduced ? 1 : 0; if (anim[room]) step(room, 1); if (!walk && me.lv !== 's' && !free(me.x, me.z, me.lv)) { const f = nearest(me.x, me.z, me.lv); if (f) { me.x = f[0]; me.z = f[1]; } }
  }
  function step(room, t) {
    for (const k of ['chairs', 'rect', 'round', 'high', 'run', 'buffet', 'cafe', 'balcao', 'agua']) { const p = sets[room][k]; if (!p || !p.to) continue; const n = p.cur.length;
      p.cur = p.from.map((f, i) => { const e = ease(clamp(t * 1.5 - 0.5 * i / n, 0, 1)), g = p.to[i]; return f.map((v, j) => v + (g[j] - v) * e); }); write(p); }
    shadowDirty = 1;
  }

  /* ---------- colisão e rotas ---------- */
  const me = { x: 21, z: 1.95, lv: 0, y: 0 };
  let grids = [null, null];
  const same = (x, z) => LIVRES.includes(room) && roomAt(x, z, me.lv) === room;
  const boxes = lv => lv ? [B.solids[1], dyn.plenaria] : [B.solids[0], dyn.auditorio, dyn.recepcao];
  function free(x, z, lv, r = R) {
    if (x < 0.2 || z < 0.2 || x > W0 - 0.1 || z > 14.8) return false;
    if (x > STAIR.x0 - 0.05 && x < STAIR.x1 + 0.05 && z < STAIR.z1 + 0.1) return false;
    for (const l of boxes(lv)) for (const b of l) if (x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r) return false;
    return true;
  }
  const gridOf = lv => grids[lv] || (grids[lv] = (() => { const g = new Uint8Array(NX * NZ); for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) g[i + j * NX] = free(i * CELL, j * CELL, lv) ? 1 : 0; return g; })());
  function nearest(x, z, lv) { const g = gridOf(lv), i0 = Math.round(x / CELL), j0 = Math.round(z / CELL); for (let r = 0; r < 14; r++) { let best = null, bd = 1e9; for (let i = i0 - r; i <= i0 + r; i++) for (let j = j0 - r; j <= j0 + r; j++) if (i >= 0 && j >= 0 && i < NX && j < NZ && g[i + j * NX]) { const d = (i * CELL - x) ** 2 + (j * CELL - z) ** 2; if (d < bd) { bd = d; best = [i * CELL, j * CELL, i, j]; } } if (best) return best; } return null; }
  function route(a, b, lv) {
    const g = gridOf(lv), s = nearest(a[0], a[1], lv), t = nearest(b[0], b[1], lv); if (!s || !t) return null;
    const N = NX * NZ, cost = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N), S0 = s[2] + s[3] * NX, T0 = t[2] + t[3] * NX, heap = [[0, S0]]; cost[S0] = 0;
    const push = n => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return top; };
    while (heap.length) { const [, n] = pop(); if (done[n]) continue; done[n] = 1; if (n === T0) break; const i = n % NX, j = (n / NX) | 0;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const u = i + di, v = j + dj; if (u < 0 || v < 0 || u >= NX || v >= NZ) continue; const m = u + v * NX; if (!g[m] || (di && dj && !(g[i + v * NX] && g[u + j * NX]))) continue; const c = cost[n] + (di && dj ? 1.414 : 1); if (c < cost[m]) { cost[m] = c; prev[m] = n; push([c + Math.hypot(u - t[2], v - t[3]), m]); } } }
    if (cost[T0] > 1e8) return null; const raw = []; for (let n = T0; n >= 0; n = prev[n]) raw.push([n % NX * CELL, ((n / NX) | 0) * CELL]); raw.reverse();
    const see = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.ceil(d / 0.1); for (let i = 1; i < k; i++) if (!free(p[0] + (q[0] - p[0]) * i / k, p[1] + (q[1] - p[1]) * i / k, lv, R - 0.02)) return false; return true; };
    const out = [raw[0]]; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !see(raw[i], raw[j])) j--; out.push(raw[j]); i = j; } return out;
  }
  const FOOT = [STAIR.x1 + 0.3, 0.7], TOP = [STAIR.x0 - 0.35, 0.7];
  const rampY = x => clamp((STAIR.x1 - x) / (STAIR.x1 - STAIR.x0), 0, 1) * UP;
  function fullRoute(x, z, lv) { // devolve pontos [x, z, y do piso]
    const h = (p, l) => [p[0], p[1], l], add = (r, l) => r && r.map(p => h(p, l)); const here = [me.x, me.z], from = me.lv;
    if (from === 's') { const upw = lv === 1, r = route(upw ? TOP : FOOT, [x, z], upw ? 1 : 0); if (!r) return null; if (upw || lv === 0) return [h(here, 's'), h(upw ? TOP : FOOT, upw ? 1 : 0), ...add(r, upw ? 1 : 0)]; }
    if (from === lv) return add(route(here, [x, z], lv), lv);
    const a = route(here, from ? TOP : FOOT, from), b = route(from ? FOOT : TOP, [x, z], lv); return a && b ? [...add(a, from), h(from ? TOP : FOOT, 's'), h(from ? FOOT : TOP, 's'), ...add(b, lv)] : null;
  }

  /* ---------- câmera ---------- */
  let yaw = -1.35, pitch = 0, bob = 0, walk = null, mode = 'fora', fly = null, room = null, camY = EYE;
  let ergue = 0; const alturaDe = () => walk?.end || me.lv === 's' ? 0 : ERGUE[roomAt(me.x, me.z, me.lv)] || 0;
  let passo = 1, voo = 0; // 0 no quadro do vídeo, 1 dentro da recepção
  function follow(pts, speed, end) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); walk = { pts, i: 1, v: speed || clamp(L / 2.7, 3.8, 10), end, look: true, left: L }; }
  function goTo(id, instant) {
    if (view !== 'andar') setView('andar');
    const p = cam.aspect < 1 && TALL[id] ? { ...PLACES[id], ...TALL[id] } : PLACES[id]; if (!p) return; zoomTo = p.zoom || 0; if (instant || reduced) { zoom = zoomTo; lens(); me.x = p.x; me.z = p.z; me.lv = p.lv; const f = free(p.x, p.z, p.lv) ? [p.x, p.z] : nearest(p.x, p.z, p.lv); if (f) { me.x = f[0]; me.z = f[1]; } yaw = p.yaw; pitch = p.pitch; walk = null; camY = floor() + EYE; ergue = alturaDe(); visible(); return; }
    const r = fullRoute(p.x, p.z, p.lv); if (r) follow(r, 0, p); else goTo(id, true);
  }
  let rapido = 0; // 1 enquanto a câmera vai sozinha de uma sala à outra
  function floor() { return me.lv === 's' ? rampY(me.x) : me.lv ? UP + pisoAlto(me.x, me.z) : 0; }
  const keys = new Set(), stick = { x: 0, y: 0 };
  function move(dx, dz) {
    if (free(me.x + dx, me.z, me.lv) && same(me.x + dx, me.z)) me.x += dx;
    if (free(me.x, me.z + dz, me.lv) && same(me.x, me.z + dz)) me.z += dz;
  }
  function tick(dt) {
    let f = 0, s = 0; const k = c => keys.has(c); f += (k('KeyW') || k('ArrowUp')) - (k('KeyS') || k('ArrowDown')); s += (k('KeyD') || k('ArrowRight')) - (k('KeyA') || k('ArrowLeft')); f -= stick.y; s += stick.x;
    let moving = 0; if ((f || s) && !LIVRES.includes(room)) { f = s = 0; if (!walk) onBlocked(); }
    if (Math.abs(f) + Math.abs(s) > 0.05) {
      walk = null; const n = Math.max(1, Math.hypot(f, s)), v = (k('ShiftLeft') ? 4.6 : 2.7) * dt; f *= v / n; s *= v / n; const n2 = Math.ceil(Math.hypot(f, s) / 0.08);
      for (let i = 0; i < n2; i++) move((Math.sin(yaw) * f - Math.cos(yaw) * s) / n2, (Math.cos(yaw) * f + Math.sin(yaw) * s) / n2); moving = 1;
    } else if (walk) {
      let d = walk.v * dt * clamp(walk.left / (walk.end ? 0.3 * walk.v : 0.8), 0.2, 1) * (walk.t = Math.min(1, (walk.t || 0.2) + dt * 2.6)); const p = walk.pts; walk.left -= d;
      while (d > 0 && walk.i < p.length) { const t = p[walk.i], L = Math.hypot(t[0] - me.x, t[1] - me.z); me.lv = p[walk.i - 1][2] === 's' ? 's' : t[2] === 's' && p[walk.i - 1][2] !== 's' ? p[walk.i - 1][2] : t[2]; if (L <= d) { me.x = t[0]; me.z = t[1]; d -= L; walk.i++; } else { me.x += (t[0] - me.x) * d / L; me.z += (t[1] - me.z) * d / L; d = 0; } }
      if (me.lv === 's' && me.x > STAIR.x1 + 0.2) me.lv = 0; if (me.lv === 's' && me.x < STAIR.x0 - 0.2) me.lv = 1;
      if (walk.i >= p.length) { if (walk.end) settle = { yaw: walk.end.yaw, pitch: walk.end.pitch }; walk = null; }
      else if (walk.look) { let i = walk.i, rem = walk.end ? 2.2 : 1.5, x = me.x, z = me.z; while (i < p.length) { const L = Math.hypot(p[i][0] - x, p[i][1] - z); if (L >= rem || i === p.length - 1) { const q = Math.min(1, rem / (L || 1)); x += (p[i][0] - x) * q; z += (p[i][1] - z) * q; break; } rem -= L; x = p[i][0]; z = p[i][1]; i++; }
        const w = walk.end && walk.left < 1.6 ? walk.end.yaw : Math.atan2(x - me.x, z - me.z), e = 1 - Math.exp(-dt * (walk.end ? 7.5 : 4)); yaw += angle(yaw, w) * e; const sp = me.lv === 's' ? (Math.sin(yaw) < 0 ? 0.32 : -0.4) : 0; pitch += (sp - pitch) * e * 0.8; }
      moving = 1;
    } else if (settle) { const e = 1 - Math.exp(-dt * 5); yaw += angle(yaw, settle.yaw) * e; pitch += (settle.pitch - pitch) * e; if (Math.abs(angle(yaw, settle.yaw)) < 0.004) settle = null; }
    rapido = walk?.end ? 1 : 0; bob += dt * moving * 8; const ty = floor() + EYE; camY += (ty - camY) * (1 - Math.exp(-dt * 14));
    ergue += (alturaDe() - ergue) * (reduced ? 1 : 1 - Math.exp(-dt * 2.6)); const alto = camY + ergue + Math.max(0, -zoom) * 0.75; cam.position.set(me.x, (me.lv === 1 ? Math.min(alto, Math.max(camY, UP + 2.45)) : alto) + (reduced ? 0 : Math.sin(bob) * 0.012 * moving * (rapido ? 0 : 1)), me.z); cam.rotation.set(pitch, yaw + Math.PI, 0, 'YXZ');
  }
  let settle = null, view = 'andar', orbit = 0;
  const at3 = new THREE.Vector3();
  // vista de cima: menor distância em que a sala inteira cabe na área livre da tela
  const LEAN = 1.18; let orbitTo = 0, quarter = null, shown = null; // inclinação da câmera em radianos
  function fitTop(v, a, [l, t, r, b]) {
    const [x0, z0, x1, z1] = PLANTA, c = Math.cos(LEAN), s = Math.sin(LEAN), dx = Math.sin(a), dz = Math.cos(a), f = new THREE.Vector3(dx * c, -s, dz * c), R = new THREE.Vector3(-dz, 0, dx), U = new THREE.Vector3(dx * s, c, dz * s), o = new THREE.Vector3((x0 + x1) / 2, v.y, (z0 + z1) / 2), q = new THREE.Vector3();
    const ky = Math.tan(cam.fov * Math.PI / 360), kx = ky * cam.aspect, sl = (2 * l - 1) * kx, sr = (2 * r - 1) * kx, st = (1 - 2 * t) * ky, sb = (1 - 2 * b) * ky; let ax = -1e9, bx = 1e9, ay = -1e9, by = 1e9;
    for (const x of [x0 - 0.15, x1 + 0.15]) for (const z of [z0 - 0.15, z1 + 0.15]) for (const y of [0, 2.25]) { q.set(x, v.y + y, z).sub(o); const X = q.dot(R), Y = q.dot(U), Z = q.dot(f); ax = Math.max(ax, X - sr * Z); bx = Math.min(bx, X - sl * Z); ay = Math.max(ay, Y - st * Z); by = Math.min(by, Y - sb * Z); }
    const d = Math.max((ax - bx) / (sr - sl), (ay - by) / (st - sb)), mx = (ax - sr * d + bx - sl * d) / 2, my = (ay - st * d + by - sb * d) / 2;
    return { d, f, p: o.addScaledVector(R, mx).addScaledVector(U, my).addScaledVector(f, -d) };
  }
  const turn = a => { if (view === 'cima') orbitTo += a; };
  function viewTick(dt) {
    const v = VIEWS[room];
    if (view === 'cima') {
      orbit += (orbitTo - orbit) * (reduced ? 1 : 1 - Math.exp(-dt * 7));
      const t = area(), e = !shown || reduced ? 1 : 1 - Math.exp(-dt * 8); shown = shown ? shown.map((n, i) => n + (t[i] - n) * e) : t;
      const base = Math.atan2(...v.top);
      // gira a sala 90 graus quando ela aproveita melhor a tela deitada ou em pé
      if (quarter === null) quarter = fitTop(v, base + Math.PI / 2, t).d < fitTop(v, base, t).d * 0.88 ? Math.PI / 2 : 0;
      const f = fitTop(v, base + quarter + orbit, shown); cam.position.copy(f.p).addScaledVector(f.f, f.d * zoom * (zoom < 0 ? 0.6 : 0.5)); cam.lookAt(at3.copy(cam.position).add(f.f));
    }
  }
  function setView(v) {
    if (v !== 'andar' && (!VIEWS[room] || me.lv === 's')) return; if (v !== 'andar') walk = settle = null; view = v; orbit = orbitTo = 0; zoom = zoomTo = 0; nomear(); quarter = shown = null; lens(); visible(); if (v === 'andar') { camY = floor() + EYE; ergue = alturaDe(); } shadowDirty = 2; onView(v);
  }
  // na vista de cima, escolher outra sala mostra essa sala também de cima
  function irDeCima(id) {
    const p = PLACES[id]; if (!p || view !== 'cima') return; const outro = VIEWS[room].y !== VIEWS[id].y, f = free(p.x, p.z, p.lv) ? [p.x, p.z] : nearest(p.x, p.z, p.lv) || [p.x, p.z];
    walk = settle = null; me.x = f[0]; me.z = f[1]; me.lv = p.lv; if (outro) view = 'andar'; visible(); if (outro) setView('cima'); destaca(id);
  }
  let vistos = -1;
  function visible() {
    const inn = mode === 'dentro', r = inn ? roomAt(me.x, me.z, me.lv === 's' ? (me.x > 15 ? 0 : 1) : me.lv) : 'rua', st = me.lv === 's';
    G.g0.visible = !inn || me.lv === 0 || st || r === 'hall'; G.g1.visible = !inn || me.lv === 1 || st; G.stair.visible = true; G.cap.visible = me.lv === 0; rua.show(!inn, G.ext, B.doors); G.ext.visible = !inn || me.x > 13;
    const up = inn && view === 'cima', lv = up ? VIEWS[room].y > 0 : 0; const cai = up && room === 'auditorio' ? 0.085 : 0; cut.normal.set(0, -1, cai); cut.constant = up ? VIEWS[room].y + (cai ? 1.5 - 4.8 * cai : 2.25) : 1e4; // no auditório o corte desce em direção à recepção, para a parede não esconder as mesas de café e água
    tops[0].matrix.set(1, 0, 0, 0, 0, 1, cai, cai ? -0.75 - 4.8 * cai : 0, 0, 0, 1, 0, 0, 0, 0, 1); if (LEVE && up !== !!renderer.clippingPlanes.length) renderer.clippingPlanes = up ? [cut] : []; tops[0].visible = up && !lv; tops[1].visible = sombra.visible = up && !!lv; scene.userData.sky.visible = !up;
    if (up) { G.g0.visible = !lv; G.g1.visible = !!lv; G.ext.visible = G.cap.visible = false; }
    const andares = (G.g0.visible ? 1 : 0) + (G.g1.visible ? 2 : 0) + (up ? 4 : 0); if (andares !== vistos) { vistos = andares; shadowDirty = 2; } // o outro andar não deixa sombra no piso
    light(r); if (inn && r !== room) { room = r; onRoom(r); }
  }

  ['marca', 'frase', 'lema'].forEach((tipo, i) => { const { c, t } = B.tvs[i]; telaMarca(c.getContext('2d'), c.width, c.height, art, tipo); t.needsUpdate = true; }); // telas da plenária

  /* ---------- controles ---------- */
  const el = canvasEl.parentElement; let drag = null; const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const luz = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x67c465, transparent: true, opacity: 0.3, depthTest: false, depthWrite: false })); luz.rotation.x = -Math.PI / 2; luz.renderOrder = 20; luz.visible = false; scene.add(luz);
  const dot = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.22, 40), new THREE.MeshBasicMaterial({ color: 0x67c465, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); dot.rotation.x = -Math.PI / 2; dot.renderOrder = 9; scene.add(dot);
  canvasEl.addEventListener('pointerdown', e => { if (mode !== 'dentro') return; drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, id: e.pointerId, t: performance.now() }; canvasEl.setPointerCapture(e.pointerId); });
  canvasEl.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const k = (e.pointerType === 'touch' ? 0.0052 : 0.0036); if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) { drag.moved = true; settle = null; if (walk) { walk.look = false; } } if (view === 'cima') { orbit = orbitTo = orbitTo - (e.clientX - drag.x) * k; if (drag.moved) nomear(); drag.x = e.clientX; drag.y = e.clientY; return; } yaw += (e.clientX - drag.x) * k; pitch = clamp(pitch + (e.clientY - drag.y) * k * 0.8, -1.1, 1.1); drag.x = e.clientX; drag.y = e.clientY; });
  const drop = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.moved && e.type === 'pointerup') tap(e); }; canvasEl.addEventListener('pointerup', drop); canvasEl.addEventListener('pointercancel', drop);
  const mirar = e => { const r = canvasEl.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, cam); };
  // vista de cima: o ambiente sob o ponteiro acende e mostra o nome
  // andar de cima visto do alto: só a plenária e os banheiros ficam acesos; o resto aparece escuro e não abre
  const ACESO = [[0, 0], [7.9, 0], [7.9, 12.1], [4.34, 12.1], [4.34, 15], [0, 15]], aceso = (x, z) => x < 7.9 && (z < 12.1 || x < 4.34);
  const sombra = new THREE.Group(), breu = new THREE.MeshBasicMaterial({ color: 0x0b0d0e, transparent: true, opacity: 0.68, depthWrite: false }), fio = new THREE.MeshBasicMaterial({ color: 0x67c465 });
  for (const [a, b, c, d] of [[7.9, -0.13, 21.62, 15.13], [4.34, 12.1, 7.9, 15.13]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(c - a, d - b), breu); q.rotation.x = -Math.PI / 2; q.position.set((a + c) / 2, UP + 2.246, (b + d) / 2); q.renderOrder = 15; sombra.add(q); }
  ACESO.forEach(([a, b], i) => { const [c, d] = ACESO[(i + 1) % ACESO.length], q = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(c - a) + 0.1, 0.02, Math.abs(d - b) + 0.1), fio); q.position.set((a + c) / 2, UP + 2.236, (b + d) / 2); sombra.add(q); });
  sombra.visible = false; scene.add(sombra);
  let zona = null;
  function nomear(e) {
    let z = null;
    if (e && mode === 'dentro' && view === 'cima') { mirar(e); const y = VIEWS[room].y, o = ray.ray.origin, d = ray.ray.direction, t = (y - o.y) / d.y, px = o.x + d.x * t, pz = o.z + d.z * t; z = NOMES[y ? 1 : 0].find(q => px >= q[0] && px <= q[2] && pz >= q[1] && pz <= q[3]) || null; if (z && y && !aceso(px, pz)) z = null; }
    if (z !== zona) need = true; zona = z; luz.visible = !!z; if (z) { luz.position.set((z[0] + z[2]) / 2, VIEWS[room].y + 0.04, (z[1] + z[3]) / 2); luz.scale.set(z[2] - z[0], z[3] - z[1], 1); }
    onNome(z ? z[4] : '', e);
  }
  // acende a sala escolhida por um instante
  let apaga = 0;
  function destaca(id) {
    const z = { recepcao: [10.6, 0, 21.4, 4.8], auditorio: [3.2, 4.8, 21.4, 14.95], plenaria: [0, 0, 7.9, 12.1] }[id]; zona = null; onNome(''); luz.visible = true; need = true; luz.position.set((z[0] + z[2]) / 2, VIEWS[id].y + 0.04, (z[1] + z[3]) / 2); luz.scale.set(z[2] - z[0], z[3] - z[1], 1);
    clearTimeout(apaga); apaga = setTimeout(() => { if (!zona) { luz.visible = false; need = true; } }, 1300);
  }
  canvasEl.addEventListener('pointermove', e => { if (!drag && e.pointerType !== 'touch') nomear(e); });
  canvasEl.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') nomear(); });
  function tap(e) {
    if (view === 'cima' && e.pointerType === 'touch') { const antes = luz.visible && zona; nomear(e); if (zona && zona !== antes) return; } // 1º toque mostra o nome, 2º entra
    mirar(e);
    if (view === 'cima') { const o = ray.ray.origin, d = ray.ray.direction, y = VIEWS[room].y, t = (y - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t; if (y && !aceso(x, z)) return; const to = roomAt(x, z, me.lv); if (to !== room) { if (PLACES[to]) irDeCima(to); return; } if (!LIVRES.includes(room)) return setView('andar'); const q = nearest(x, z, me.lv); if (!q || !same(q[0], q[1])) return; me.x = q[0]; me.z = q[1]; const v = VIEWS[room]; yaw = Math.atan2(v.top[0], v.top[1]); pitch = 0; setView('andar'); return; }
    const h = ray.intersectObjects(B.hot.filter(m => m.parent.visible))[0]; if (h && PLACES[h.object.userData.go] && h.object.userData.go !== room) return goTo(h.object.userData.go);
    const o = ray.ray.origin, d = ray.ray.direction, lv = me.lv === 's' ? (d.x < 0 ? 1 : 0) : me.lv, y = lv ? floor() : 0; if (d.y > -0.03) return; const t = ((lv === me.lv ? floor() : y) - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t;
    if (lv === 0 && z < STAIR.z1 && x < STAIR.x1 + 0.2 && x > STAIR.x0) return goTo('plenaria'); if (x < 0 || z < 0 || x > W0 || z > 15) return;
    if (!LIVRES.includes(room)) { if (!walk) onBlocked(); return; } const q0 = nearest(x, z, lv); if (!q0 || !same(q0[0], q0[1])) return;
    const p = fullRoute(x, z, lv); if (p) { settle = null; follow(p, 3); const q = p[p.length - 1]; dot.position.set(q[0], (lv ? UP + pisoAlto(q[0], q[1]) : 0) + 0.03, q[1]); dot.material.opacity = 0.9; }
  }
  addEventListener('keydown', e => { if (mode !== 'dentro' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return; if (/^(Key[WASD]|Arrow)/.test(e.code)) { if (e.target.closest?.('[data-arrows]')) return; e.preventDefault(); settle = null; if (view === 'cima') { if (/Left|KeyA/.test(e.code)) turn(-Math.PI / 12); if (/Right|KeyD/.test(e.code)) turn(Math.PI / 12); return; } } keys.add(e.code); });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());

  /* ---------- quadro ---------- */
  function size() { const r = el.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height)); renderer.setSize(w, h, false); cam.aspect = w / h; quarter = null; lens(); need = true; }
  const inside = () => { const b = cam.aspect > 1 ? 68 : 80; return zoom < 0 ? b - zoom * (cam.aspect > 1 ? 26 : 22) : b - zoom * 30; };
  // zoom de -1 (afasta e sobe um pouco a câmera) a 1 (aproxima)
  let zoom = 0, zoomTo = 0; const zoomBy = d => { zoomTo = clamp(zoomTo + d, -1, 1); };
  function zoomTick(dt) { if (Math.abs(zoomTo - zoom) < 0.002) return; zoom += (zoomTo - zoom) * (reduced ? 1 : 1 - Math.exp(-dt * 9)); lens(); }
  canvasEl.addEventListener('wheel', e => { if (mode !== 'dentro') return; e.preventDefault(); zoomBy(-clamp(e.deltaY, -120, 120) * 0.0022); }, { passive: false });
  const dedos = new Map(); let pinca = 0; // dois dedos no celular
  canvasEl.addEventListener('pointerdown', e => { dedos.set(e.pointerId, e); if (dedos.size === 2) { drag = null; const [a, b] = [...dedos.values()]; pinca = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } });
  canvasEl.addEventListener('pointermove', e => { if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, e); if (dedos.size !== 2) return; const [a, b] = [...dedos.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); zoomBy((d - pinca) / 180); pinca = d; });
  for (const t of ['pointerup', 'pointercancel']) canvasEl.addEventListener(t, e => dedos.delete(e.pointerId));
  // desloca o centro da imagem para o espaço que sobra ao lado das fotos
  const desvio = [0, 0];
  function centrar(dt) {
    const w = el.clientWidth, h = el.clientHeight, a = mode === 'dentro' && view === 'andar' ? area() : null, k = reduced ? 1 : 1 - Math.exp(-dt * 6), alvo = a ? [((1 - a[2]) * w) / 2, w > h ? 0 : (0.5 - (a[1] + a[3]) / 2) * h] : [0, 0];
    for (const i of [0, 1]) desvio[i] = a ? desvio[i] + (alvo[i] - desvio[i]) * k : 0;
    if (Math.abs(desvio[0]) + Math.abs(desvio[1]) < 0.5) { if (cam.view?.enabled) cam.clearViewOffset(); } else cam.setViewOffset(w, h, desvio[0], desvio[1], w, h);
  }
  function lens() { if (mode === 'fora' || mode === 'voo') cam.fov = rua.fov(el.clientWidth, el.clientHeight) + (inside() - rua.fov(el.clientWidth, el.clientHeight)) * ease(clamp(voo * 1.3 - 0.3, 0, 1)); else cam.fov = view === 'cima' ? 40 : inside(); cam.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(el);
  const visto = new Float32Array(32); let desenha = true, feito = 0, parada = false;
  let last = 0, seen = true, need = true, slow = 0, frames = 0; new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(el);
  const tv = new THREE.Vector3(), tq = new THREE.Quaternion(), lm = new THREE.Matrix4();
  const lookQ = (p, t) => tq.clone().setFromRotationMatrix(lm.lookAt(new THREE.Vector3(...p), new THREE.Vector3(...t), up));
  // placas de "Auditório" e "Plenária" presas na porta e na escada, só na recepção
  const M = (sala, x, y, z, t, go) => ({ sala, p: new THREE.Vector3(x, y, z), t, go });
  const PLACAS = [M('recepcao', 14.45, 2.75, 4.7, 'Auditório', 'auditorio'), M('recepcao', 15.3, 1.75, 0.66, 'Plenária', 'plenaria'), M('recepcao', 5.5, 1.7, 3.3, 'Café'), M('recepcao', 16.75, 1.25, 4.75, 'Telão de boas-vindas'), M('recepcao', 15.6, 0.85, 3.6, 'Sala de espera'), M('recepcao', 20.4, 1.2, 3.6, 'Balcão de recepção'),
    M('auditorio', 9.65, 2.3, 4.9, 'Recepção', 'recepcao'), M('auditorio', 12.1, 2.9, 14.6, 'Telão de LED'), M('auditorio', 8.2, 0.55, 13.5, 'Palco de madeira'), M('auditorio', 12.05, 2, 6.45, 'Cabine de controle'),
    M('plenaria', 7.4, UP + 2.1, 0.5, 'Recepção', 'recepcao'), M('plenaria', 7.8, UP + 2.2, 5.5, 'Duas telas e um totem'), M('plenaria', 3, UP + 1.45, 5.6, 'Quatro níveis curvos'), M('plenaria', 0.7, UP + 2.1, 10.5, 'Banheiros')]; let placasOn = false;
  // borrão de movimento na ida de uma sala à outra: o quadro pronto é copiado e espalhado na direção em que a câmera anda e gira
  const borrao = (() => {
    const copia = new THREE.FramebufferTexture(1, 1), tam = new THREE.Vector2(), u = { map: { value: copia }, foco: { value: new THREE.Vector2(0.5, 0.5) }, anda: { value: 0 }, gira: { value: new THREE.Vector2() } }; copia.minFilter = copia.magFilter = THREE.LinearFilter;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D map; uniform vec2 foco, gira; uniform float anda; varying vec2 p; void main(){ vec2 d = (p - foco) * anda + gira; float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); vec3 c = vec3(0.0); for (int i = 0; i < ${LEVE ? 8 : 12}; i++) c += texture2D(map, clamp(p + d * ((float(i) + n) / ${LEVE ? '8.0' : '12.0'} - 0.5), 0.001, 0.999)).rgb; gl_FragColor = vec4(c / ${LEVE ? '8.0' : '12.0'}, 1.0); }` })); q.frustumCulled = false;
    const cena = new THREE.Scene(), olho = new THREE.Camera(), antes = new THREE.Vector3(), v = new THREE.Vector3(), Q0 = new THREE.Quaternion(); cena.add(q); let y0 = 0, p0 = 0, anda = 0, gx = 0, gy = 0;
    return { prepara: () => renderer.compile(cena, olho),
      mede(dt) { // devolve true enquanto ainda há borrão na tela
        v.copy(cam.position).sub(antes); antes.copy(cam.position); const gy1 = angle(y0, yaw), gp = pitch - p0; y0 = yaw; p0 = pitch; const on = rapido && !!walk && mode === 'dentro' && view === 'andar' && v.length() < 3, k = 1 - Math.exp(-dt * 11), t = 1 / Math.max(dt, 0.004), ky = 2 * Math.tan(cam.fov * Math.PI / 360);
        v.applyQuaternion(Q0.copy(cam.quaternion).invert()).multiplyScalar(t); const f = -v.z; anda += ((on ? clamp(f * 0.02, 0, 0.2) : 0) - anda) * k; gx += ((on ? clamp(gy1 * t * 0.022 / (ky * cam.aspect), -0.09, 0.09) : 0) - gx) * k; gy += ((on ? clamp(gp * t * 0.022 / ky, -0.05, 0.05) : 0) - gy) * k;
        if (on && f > 0.5) u.foco.value.set(clamp(0.5 + v.x / f / (ky * cam.aspect), 0, 1), clamp(0.5 + v.y / f / ky, 0, 1)); u.anda.value = anda; u.gira.value.set(gx, gy); return anda > 0.004 || Math.abs(gx) + Math.abs(gy) > 0.003; },
      aplica() { renderer.getDrawingBufferSize(tam); if (copia.image.width !== tam.x || copia.image.height !== tam.y) { copia.dispose(); copia.image.width = tam.x; copia.image.height = tam.y; copia.needsUpdate = true; } renderer.copyFramebufferToTexture(copia); renderer.autoClear = false; renderer.render(cena, olho); renderer.autoClear = true; } };
  })(); let borra = false;
  function placas() {
    const on = mode === 'dentro' && view === 'andar' && !walk && PLACAS.some(q => q.sala === room); if (!on && !placasOn) return; placasOn = on; cam.updateMatrixWorld();
    onPlacas(PLACAS.map(q => { let em = null; if (on && q.sala === room && (q.t !== 'Sala de espera' || B.lounge.visible) && q.p.distanceTo(cam.position) > 1.6) { v1.copy(q.p).project(cam); if (Math.abs(v1.x) < 0.98 && Math.abs(v1.y) < 0.95 && v1.z < 1) em = [(v1.x + 1) / 2, (1 - v1.y) / 2]; } return { t: q.t, go: q.go, em }; }));
  }
  function frame(now) {
    requestAnimationFrame(frame); if (!seen && mode === 'fora') { last = now; return; } if (mode === 'fora' && frames > 4 && !document.body.classList.contains('passeio')) { last = now; return; } // fora do passeio aparece a foto da fachada
    const raw = now - last, dt = Math.min(0.2, raw / 1000); last = now;
    centrar(dt); zoomTick(dt);
    if (mode === 'fora') rua.pose(cam);
    else if (fly) { // do quadro do vídeo até a recepção
      fly.t = Math.min(1, fly.t + Math.min(dt, 0.2) * passo / fly.d); voo = ease(fly.t); lens(); cam.position.copy(fly.c.getPoint(voo)); cam.quaternion.slerpQuaternions(fly.a, fly.b, ease(clamp(voo * 1.25, 0, 1))); const g = ease(clamp((voo - 0.72) / 0.28, 0, 1)); if (g) cam.quaternion.slerp(fly.e, g);
      rua.fade(clamp((voo - 0.3) / 0.35, 0, 1)); B.doors.forEach(d => { d.p.rotation.y = -d.s * ease(clamp((voo - 0.5) * 4, 0, 1)) * 1.45; }); if (fly.t === 1) { const cb = fly.done; fly = null; voo = 0; cb(); } }
    else if (view !== 'andar') viewTick(dt);
    else { tick(dt); visible(); }
    for (const r in anim) if (anim[r] < 1) { anim[r] = Math.min(1, anim[r] + dt / 1.15); step(r, anim[r]); }
    placas();
    if (dot.material.opacity > 0) dot.material.opacity = Math.max(0, dot.material.opacity - dt * 0.6);
    // parado, o quadro anterior serve: só desenha quando a câmera, os móveis ou os destaques mudam
    cam.updateMatrixWorld(); const E = cam.matrixWorld.elements, Pm = cam.projectionMatrix.elements; let mudou = need || desenha || shadowDirty > 0 || dot.material.opacity > 0 || !!fly || borra || now - feito > 1000; borra = borrao.mede(dt);
    for (let i = 0; i < 16; i++) { if (Math.abs(E[i] - visto[i]) > 1e-5 || Math.abs(Pm[i] - visto[i + 16]) > 1e-5) mudou = true; visto[i] = E[i]; visto[i + 16] = Pm[i]; }
    if (!mudou) { parada = true; return; }
    desenha = shadowDirty > 0; if (shadowDirty) { renderer.shadowMap.needsUpdate = true; shadowDirty--; }
    renderer.render(scene, cam); if (borra) borrao.aplica(); need = false; frames++; feito = now; if (parada) { parada = false; return; } // o 1º quadro depois da pausa não conta na medida de velocidade
    if (frames > 30 && raw < 200) { slow = slow * 0.93 + raw * 0.07; if (slow > 23 && ratio > MIN) { ratio = Math.max(MIN, ratio * 0.82); renderer.setPixelRatio(ratio); size(); slow = 14; } }
  }
  function enter(place = 'recepcao', done = () => {}) {
    const p = PLACES[place]; size(); const start = () => { mode = 'dentro'; lens(); goTo(place, true); room = null; visible(); done(); };
    if (reduced || place !== 'recepcao') { start(); return; }
    mode = 'voo'; voo = 0; const f = cam.aspect < 1 ? { ...PLACES.recepcao, ...TALL.recepcao } : PLACES.recepcao, fy = EYE + ERGUE.recepcao - f.zoom * 0.75; zoom = zoomTo = f.zoom; rua.pose(cam); lens(); visible(); light('recepcao'); const p0 = cam.position.clone();
    fly = { t: 0, d: 2, a: cam.quaternion.clone(), b: lookQ([24, 1.65, 1.5], [18, 1.6, 1.62]), e: lookQ([f.x, fy, f.z], [f.x + Math.sin(f.yaw), fy + Math.tan(f.pitch), f.z + Math.cos(f.yaw)]), done: start, c: new THREE.CatmullRomCurve3([p0, new THREE.Vector3(W0 + 11, 3.1, 3), new THREE.Vector3(W0 + 5, 2.0, 1.75), new THREE.Vector3(W0 + 1.2, 1.68, 1.5), new THREE.Vector3(f.x, fy, f.z)], false, 'centripetal') };
  }
  function leave() { view = 'andar'; zoom = zoomTo = 0; nomear(); onView(view); voo = 0; rua.fade(0); cut.normal.set(0, -1, 0); cut.constant = 1e4; tops[0].visible = tops[1].visible = sombra.visible = false; scene.userData.sky.visible = true; mode = 'fora'; walk = settle = fly = null; keys.clear(); room = null; B.doors.forEach(d => { d.p.rotation.y = 0; }); G.g0.visible = G.g1.visible = G.ext.visible = true; light('rua'); rua.pose(cam); size(); visible(); }

  setLayout('recepcao', 'estar', true); setLayout('auditorio', 'escolar', true); setLayout('plenaria', 'bancadas', true); rua.pose(cam); size(); visible();
  // texturas e programas sobem para a placa de vídeo aos poucos, antes do primeiro quadro
  { const T = new Set(); scene.traverse(o => { for (const m of [o.material].flat()) if (m) { if (m.map) T.add(m.map); for (const u of Object.values(m.uniforms || {})) if (u.value?.isTexture) T.add(u.value); } }); onPasso(0.6); for (const t of T) { renderer.initTexture(t); await folga(true); } }
  await folga(true); await (renderer.compileAsync ? renderer.compileAsync(scene, cam) : renderer.compile(scene, cam)); await folga(true);
  onPasso(0.85); { const L = []; scene.traverse(o => { if (o.isMesh && o.geometry) { L.push([o, o.visible]); o.visible = false; } }); const gs = [G.g0, G.g1, G.ext, G.stair, G.cap].map(g => [g, g.visible]); gs.forEach(([g]) => { g.visible = true; }); renderer.shadowMap.enabled = true;
    const at0 = L.map(([o]) => o.frustumCulled); for (let i = 0; i < L.length; i += 6) { const p = L.slice(i, i + 6); p.forEach(([o, v]) => { o.visible = v; o.frustumCulled = false; }); renderer.render(scene, cam); p.forEach(([o]) => { o.visible = false; }); await folga(); }
    L.forEach(([o, v], i) => { o.visible = v; o.frustumCulled = at0[i]; }); gs.forEach(([g, v]) => { g.visible = v; }); shadowDirty = 2; }
  requestAnimationFrame(t => { last = t; frame(t); onReady(); });
  return { quadro: t => { passo = 0; if (fly) fly.t = t; }, enter, leave, goTo, irDeCima, setView, zoomBy, nomear, turn, setLayout, stick, walls: B.walls, stair: STAIR, state: () => ({ x: me.x, z: me.z, lv: me.lv, yaw, pitch, mode, view, room, walking: !!walk, ratio }), rota: (x, z, lv) => !!fullRoute(x, z, lv), pose: (x, z, lv, y, p = 0) => { Object.assign(me, { x, z, lv }); yaw = y; pitch = p; walk = settle = null; camY = floor() + EYE; } };
}
