// Layouts de sala. A mesma conta alimenta o passeio 3D e o mapa 2D da página.
// Unidade: metro. Origem: canto dos fundos do prédio. x cresce para a frente, z para o palco do auditório.
// Cadeira = [x, z, ângulo]. Ângulo 0 olha para +z (palco do auditório); PI/2 olha para +x (telão da plenária).
const Q = Math.PI / 2;

export const ROOMS = {
  auditorio: { name: 'Auditório', x0: 3.25, x1: 21, z0: 4.8, z1: 14.7, y: 0 },
  plenaria: { name: 'Plenária', x0: 0, x1: 7.8, z0: 0, z1: 10.6, y: 3.8 },
};

// Plenária: quatro níveis curvos, do fundo (mais alto) até a frente
export const TIER_X = [1.45, 2.97, 4.5, 6.0];
export const TIER_H = [0.54, 0.36, 0.18, 0];
const MID = 5.9, R = 20.8;
export const arc = (xm, z) => xm + (z - MID) ** 2 / (2 * R);
export const face = (xm, z) => Math.atan2(R, MID - z);
export function tierHeight(x, z) {
  for (let i = 0; i < 3; i++) if (x < arc(TIER_X[i], z) + 0.36) return TIER_H[i];
  return 0;
}

const empty = () => ({ chairs: [], rect: [], round: [], high: [], desks: false });

function around(o, x, z, r, angles) {
  for (const a of angles) o.chairs.push([x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI]);
}
function table(o, x, z, rot, back = true, front = false) {
  o.rect.push([x, z, rot]);
  const c = Math.cos(rot), s = Math.sin(rot);
  for (const k of [-0.58, 0, 0.58]) {
    if (back) o.chairs.push([x + k * c - 0.55 * s, z - k * s - 0.55 * c, rot]);
    if (front) o.chairs.push([x + k * c + 0.55 * s, z - k * s + 0.55 * c, rot + Math.PI]);
  }
}
const ROUND_X = [4.9, 7.75, 10.6, 13.45, 16.3, 19.15];

const AUD = [
  { id: 'escolar', name: 'Escolar', use: 'Treinamento, curso e workshop com anotação.', make(o) {
    const L = [4.2, 6, 7.8], M = [11.2, 13], D = [16.3, 18.1, 19.9];
    [6.4, 7.4, 8.4, 9.4, 10.4, 11.4, 12.4].forEach((z, i) => { for (const x of i > 2 ? [...L, ...M, ...D] : [...L, ...D]) table(o, x, z, 0); }); // 50 mesas, 150 lugares
  } },
  { id: 'teatro', name: 'Teatro', use: 'Palestra, lançamento e convenção.', make(o) {
    // 8 fileiras de 21 e uma de 12 ao fundo, ao lado da cabine: 180 lugares
    for (let r = 0; r < 9; r++) for (const [c, n] of r ? [[6, 8], [12.1, 5], [18.2, 8]] : [[6, 6], [18.2, 6]])
      for (let i = 0; i < n; i++) o.chairs.push([c + (i - (n - 1) / 2) * 0.6, 6.3 + r * 0.8, 0]);
  } },
  { id: 'banquete', name: 'Banquete', use: 'Jantar, premiação e confraternização.', make(o) {
    for (const z of [8.2, 11.2]) for (const x of ROUND_X) { o.round.push([x, z]); around(o, x, z, 1.08, [0, 1, 2, 3, 4, 5, 6, 7].map(i => i * Q / 2)); }
  } },
  { id: 'meialua', name: 'Meia-lua', use: 'Dinâmica em grupo sem ninguém de costas para o palco.', make(o) {
    for (const z of [8.2, 11.2]) for (const x of ROUND_X) {
      o.round.push([x, z]);
      for (const a of [-1.25, -0.62, 0, 0.62, 1.25]) o.chairs.push([x + Math.sin(a) * 1.08, z - Math.cos(a) * 1.08, -a * 0.55]);
    }
  } },
  { id: 'u', name: 'Formato U', use: 'Mentoria e reunião em que todos se veem.', make(o) {
    for (const x of [9.4, 11.2, 13, 14.8]) table(o, x, 7.5, 0);
    for (const z of [8.65, 10.45, 12.25]) { table(o, 8.25, z, Q); table(o, 15.95, z, -Q); }
  } },
  { id: 'espinha', name: 'Espinha de peixe', use: 'Aula com mesa e melhor ângulo para o telão.', make(o) {
    const a = 0.27;
    for (const z of [7.3, 8.65, 10, 11.35]) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const d = 1.75 + k * 1.82; table(o, 12.1 + s * d * Math.cos(a), z + d * Math.sin(a), -s * a);
    }
  } },
  { id: 'conselho', name: 'Mesa única', use: 'Conselho, diretoria e rodada de negócios.', make(o) {
    for (let i = 0; i < 5; i++) { const x = 8.5 + i * 1.8; table(o, x, 9.6, 0, true, false); table(o, x, 10.06, 0, false, true); }
    o.chairs.push([7.2, 9.83, Q], [17, 9.83, -Q]);
  } },
  { id: 'coquetel', name: 'Coquetel', use: 'Recepção, networking e ativação de marca.', make(o) {
    for (const x of [5, 8.6, 12.2, 15.8, 19.4]) o.high.push([x, 7.8], [x, 12]);
    for (const x of [6.8, 10.4, 14, 17.6]) o.high.push([x, 9.9]);
  } },
];

const row = (o, i, n, dx = 0, z0 = 1.95, z1 = 9.85) => {
  for (let k = 0; k < n; k++) { const z = z0 + (z1 - z0) * k / (n - 1); o.chairs.push([arc(TIER_X[i], z) + dx, z, face(TIER_X[i], z)]); }
};
const PLE = [
  { id: 'bancadas', name: 'Bancadas', use: 'Aula, conselho ampliado e votação.', make(o) { o.desks = true; for (let i = 0; i < 4; i++) row(o, i, 10, -0.55); } },
  { id: 'teatro', name: 'Teatro', use: 'Palestra e apresentação de resultados.', make(o) { for (let i = 0; i < 4; i++) row(o, i, 14, -0.35); } },
  { id: 'meialua', name: 'Meia-lua', use: 'Trabalho em grupos pequenos, de frente para o telão.', make(o) {
    for (let i = 0; i < 4; i++) for (const z of [2.6, 4.8, 7, 9.2]) {
      const x = arc(TIER_X[i], z) - 0.12; o.round.push([x, z]);
      o.chairs.push([x - 0.02, z - 0.68, 0.55], [x - 0.68, z, Q], [x - 0.02, z + 0.68, Math.PI - 0.55]);
    }
  } },
  { id: 'debate', name: 'Painel', use: 'Debate e entrevista com convidados à frente.', make(o) {
    for (let i = 0; i < 3; i++) row(o, i, 14, -0.35);
    for (const z of [4.4, 5.4, 6.4, 7.4]) o.chairs.push([6.6, z, -Q]);
  } },
  { id: 'coquetel', name: 'Coquetel', use: 'Encontro em pé depois da sessão.', make(o) {
    for (let i = 0; i < 4; i++) for (const z of i % 2 ? [3, 6, 9] : [2, 4.6, 7.2, 9.6]) o.high.push([arc(TIER_X[i], z) - 0.35, z]);
  } },
];

const build = list => list.map(l => { const o = { ...empty(), id: l.id, name: l.name, use: l.use }; l.make(o); o.seats = o.chairs.length; return o; });
export const LAYOUTS = { auditorio: build(AUD), plenaria: build(PLE) };
export const seatLabel = l => l.seats ? `${l.seats} lugares` : `${l.high.length} mesas bistrô`;

// Mapa 2D em SVG, com o palco ou telão sempre no topo
export function planSVG(room, l) {
  const r = ROOMS[room], aud = room === 'auditorio';
  const W = aud ? r.x1 - r.x0 : r.z1 - r.z0, H = aud ? r.z1 - r.z0 : r.x1 - r.x0;
  const P = (x, z) => aud ? [r.x1 - x, r.z1 - z] : [z - r.z0, r.x1 - x];
  const turn = a => (aud ? 180 - a * 180 / Math.PI : a * 180 / Math.PI - 90);
  const f = n => n.toFixed(2);
  let s = `<rect class="room" width="${f(W)}" height="${f(H)}"/>`;
  if (aud) s += `<rect class="stage" width="${f(W)}" height="1.3"/><rect class="led" x="2.5" y=".12" width="12.9" height=".22"/><rect class="wall" x="7.315" y="8.3" width="3.27" height="1.6"/>`;
  else {
    s += `<rect class="led" x="3.4" y=".12" width="4.9" height=".2"/>`;
    for (let i = 0; i < 3; i++) { let d = ''; for (let z = 0; z <= 10.6; z += 0.53) { const p = P(arc(TIER_X[i], z) + 0.36, z); d += (d ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1]); } s += `<path class="tier" d="${d}"/>`; }
    if (l.desks) for (const xm of TIER_X) { let d = ''; for (let z = 1.6; z <= 10.2; z += 0.43) { const p = P(arc(xm, z), z); d += (d ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1]); } s += `<path class="desk" d="${d}"/>`; }
  }
  for (const [x, z, a] of l.rect) { const p = P(x, z); s += `<rect class="tb" x="-.88" y="-.22" width="1.76" height=".44" transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(turn(a))})"/>`; }
  for (const [x, z] of l.round) { const p = P(x, z); s += `<circle class="tb" cx="${f(p[0])}" cy="${f(p[1])}" r="${aud ? 0.75 : 0.38}"/>`; }
  for (const [x, z] of l.high) { const p = P(x, z); s += `<circle class="tb" cx="${f(p[0])}" cy="${f(p[1])}" r=".34"/>`; }
  for (const [x, z, a] of l.chairs) { const p = P(x, z); s += `<rect class="ch" x="-.23" y="-.23" width=".46" height=".46" rx=".12" transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(turn(a))})"/>`; }
  return `<svg viewBox="-.15 -.15 ${f(W + 0.3)} ${f(H + 0.3)}" role="img" aria-label="${r.name} no layout ${l.name}, ${seatLabel(l)}">${s}</svg>`;
}
