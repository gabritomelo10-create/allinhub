// Layouts de sala. A mesma conta alimenta o passeio 3D e o mapa 2D da página.
// Unidade: metro. Origem: canto dos fundos do prédio. x cresce para a frente, z para o palco do auditório.
// Cadeira = [x, z, ângulo]. Ângulo 0 olha para +z (palco do auditório); PI/2 olha para +x (telão da plenária).
const Q = Math.PI / 2;

export const ROOMS = {
  recepcao: { name: 'Recepção', x0: 3.2, x1: 21.4, z0: 0, z1: 4.8, y: 0 },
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

const empty = () => ({ chairs: [], rect: [], round: [], high: [], run: [], desks: false });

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
  { id: 'escolar', tags: ['treino'], photos: [['evento-food-summit-2.jpg', 'ALL IN Food Summit no auditório']], name: 'Escolar', use: 'Treinamento, curso e workshop com anotação.', make(o) {
    const L = [4.2, 6, 7.8], M = [11.2, 13], D = [16.3, 18.1, 19.9];
    [6.4, 7.4, 8.4, 9.4, 10.4, 11.4, 12.4].forEach((z, i) => { for (const x of i > 2 ? [...L, ...M, ...D] : [...L, ...D]) table(o, x, z, 0); }); // 50 mesas, 150 lugares
  } },
  { id: 'teatro', tags: ['palestra', 'lancamento'], name: 'Teatro', use: 'Palestra, lançamento e convenção.', make(o) {
    // 8 fileiras de 21 e uma de 12 ao fundo, ao lado da cabine: 180 lugares
    for (let r = 0; r < 9; r++) for (const [c, n] of r ? [[6, 8], [12.1, 5], [18.2, 8]] : [[6, 6], [18.2, 6]])
      for (let i = 0; i < n; i++) o.chairs.push([c + (i - (n - 1) / 2) * 0.6, 6.3 + r * 0.8, 0]);
  } },
  { id: 'banquete', tags: ['jantar'], name: 'Banquete', use: 'Jantar, premiação e confraternização.', make(o) {
    for (const z of [8.2, 11.2]) for (const x of ROUND_X) { o.round.push([x, z]); around(o, x, z, 1.08, [0, 1, 2, 3, 4, 5, 6, 7].map(i => i * Q / 2)); }
  } },
  { id: 'meialua', photos: [['evento-imersao-club-3.jpg', 'Imersão ALL IN Club, com mesas redondas voltadas para o palco'], ['layout-meia-lua-1.jpg', 'Imersão ALL IN Club'], ['layout-meia-lua-2.jpg', 'Imersão ALL IN Club']], tags: ['treino', 'dinamica'], name: 'Meia-lua', use: 'Dinâmica em grupo sem ninguém de costas para o palco.', make(o) {
    for (const z of [8.2, 11.2]) for (const x of ROUND_X) {
      o.round.push([x, z]);
      for (const a of [-1.25, -0.62, 0, 0.62, 1.25]) o.chairs.push([x + Math.sin(a) * 1.08, z - Math.cos(a) * 1.08, -a * 0.55]);
    }
  } },
  { id: 'u', tags: ['reuniao', 'treino'], name: 'Formato U', use: 'Mentoria e reunião em que todos se veem.', make(o) {
    for (const x of [9.4, 11.2, 13, 14.8]) table(o, x, 7.5, 0);
    for (const z of [8.65, 10.45, 12.25]) { table(o, 8.25, z, Q); table(o, 15.95, z, -Q); }
  } },
  { id: 'espinha', tags: ['treino', 'palestra'], name: 'Espinha de peixe', use: 'Aula com mesa e melhor ângulo para o telão.', make(o) {
    const a = 0.27;
    for (const z of [7.3, 8.65, 10, 11.35]) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const d = 1.75 + k * 1.82; table(o, 12.1 + s * d * Math.cos(a), z + d * Math.sin(a), -s * a);
    }
  } },
  { id: 'conselho', tags: ['reuniao'], name: 'Mesa única', use: 'Conselho, diretoria e rodada de negócios.', make(o) {
    for (let i = 0; i < 5; i++) { const x = 8.5 + i * 1.8; table(o, x, 9.6, 0, true, false); table(o, x, 10.06, 0, false, true); }
    o.chairs.push([7.2, 9.83, Q], [17, 9.83, -Q]);
  } },
  { id: 'coquetel', tags: ['coquetel'], name: 'Coquetel', use: 'Recepção, networking e ativação de marca.', make(o) {
    for (const x of [5, 8.6, 12.2, 15.8, 19.4]) o.high.push([x, 7.8], [x, 12]);
    for (const x of [6.8, 10.4, 14, 17.6]) o.high.push([x, 9.9]);
  } },
  { id: 'arco', tags: ['palestra'], name: 'Arco', use: 'Palestra com a plateia abraçando o palco.', make(o) {
    const cx = 12.1, cz = 15.6;
    for (let r = 3.3; r < 9.2; r += 0.86) for (let k = -30; k <= 30; k++) {
      const t = k * 0.62 / r, x = cx + r * Math.sin(t), z = cz - r * Math.cos(t);
      if (Math.abs(t) > 1.35 || x < 4 || x > 20.3 || z > 12.7 || z < 6.4 || Math.abs(x - cx) < 0.6 || (z < 7.3 && x > 9.9 && x < 14.3)) continue;
      o.chairs.push([x, z, Math.atan2(cx - x, cz - z)]);
    }
  } },
  { id: 'arena', tags: ['palestra', 'dinamica'], name: 'Arena', use: 'Conversa no centro, com o público em volta dos quatro lados.', make(o) {
    const cx = 12.1, cz = 9.9;
    for (let r = 1.9; r < 5.2; r += 0.85) { const n = Math.floor(2 * Math.PI * r / 0.64); for (let i = 0; i < n; i++) {
      const t = i / n * 2 * Math.PI, x = cx + r * Math.sin(t), z = cz + r * Math.cos(t), d = Math.min(Math.abs(Math.abs(x - cx) - Math.abs(z - cz)));
      if (z < 7.2 || z > 12.7 || d < 0.62) continue; o.chairs.push([x, z, t + Math.PI]);
    } }
  } },
  { id: 'passarela', tags: ['lancamento'], name: 'Passarela', use: 'Desfile e lançamento, com o público dos dois lados.', make(o) {
    o.run.push([12.1, 10.4, 0]);
    for (let c = 0; c < 6; c++) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) o.chairs.push([12.1 + s * (1.55 + c * 0.85), 7.75 + i * 0.6, -s * Q]);
  } },
  { id: 'ilhas', tags: ['treino', 'dinamica'], name: 'Ilhas', use: 'Oficina em equipes de seis, cada uma na sua mesa.', make(o) {
    for (const x of [5.2, 8.5, 12.1, 15.7, 19]) for (const z of [7.9, 10, 12.1]) { table(o, x, z - 0.23, 0, true, false); table(o, x, z + 0.23, 0, false, true); }
  } },
  { id: 'quadrado', tags: ['reuniao'], name: 'Quadrado', use: 'Comitê e negociação, com todos de frente uns para os outros.', make(o) {
    for (let i = 0; i < 5; i++) { const x = 8.5 + i * 1.8; table(o, x, 7.7, 0); table(o, x, 12, 0, false, true); }
    for (const z of [8.95, 10.75]) { table(o, 7.82, z, Q); table(o, 16.38, z, -Q); }
  } },
  { id: 'longas', tags: ['jantar'], name: 'Mesas longas', use: 'Jantar em mesas compartilhadas, com clima de família.', make(o) {
    for (const x of [5.1, 7.9, 10.7, 13.5, 16.3, 19.1]) for (const z of [7.95, 9.73, 11.51]) { table(o, x - 0.23, z, Q, true, false); table(o, x + 0.23, z, Q, false, true); }
  } },
  { id: 'misto', tags: ['palestra', 'lancamento', 'coquetel'], name: 'Teatro com bistrôs', use: 'Plateia na frente e mesas altas atrás para o networking.', make(o) {
    for (let r = 0; r < 5; r++) for (const [c, n] of [[6, 8], [12.1, 5], [18.2, 8]]) for (let i = 0; i < n; i++) o.chairs.push([c + (i - (n - 1) / 2) * 0.6, 9.3 + r * 0.8, 0]);
    for (const x of [4.8, 7, 9.2, 15, 17.2, 19.4]) o.high.push([x, 7.4]);
  } },
];

const row = (o, i, n, dx = 0, z0 = 1.95, z1 = 9.85) => {
  for (let k = 0; k < n; k++) { const z = z0 + (z1 - z0) * k / (n - 1); o.chairs.push([arc(TIER_X[i], z) + dx, z, face(TIER_X[i], z)]); }
};
const PLE = [
  { id: 'bancadas', tags: ['reuniao', 'treino'], photos: [['foto-plenaria.jpg', 'Imagem do projeto']], name: 'Bancadas', use: 'Aula, conselho ampliado e votação.', make(o) { o.desks = true; for (let i = 0; i < 4; i++) row(o, i, 10, -0.55); } },
  { id: 'teatro', tags: ['palestra', 'lancamento'], name: 'Teatro', use: 'Palestra e apresentação de resultados.', make(o) { for (let i = 0; i < 4; i++) row(o, i, 14, -0.35); } },
  { id: 'meialua', tags: ['treino', 'dinamica'], name: 'Meia-lua', use: 'Trabalho em grupos pequenos, de frente para o telão.', make(o) {
    for (let i = 0; i < 4; i++) for (const z of [2.6, 4.8, 7, 9.2]) {
      const x = arc(TIER_X[i], z) - 0.12; o.round.push([x, z]);
      o.chairs.push([x - 0.02, z - 0.68, 0.55], [x - 0.68, z, Q], [x - 0.02, z + 0.68, Math.PI - 0.55]);
    }
  } },
  { id: 'debate', tags: ['palestra'], name: 'Painel', use: 'Debate e entrevista com convidados à frente.', make(o) {
    for (let i = 0; i < 3; i++) row(o, i, 14, -0.35);
    for (const z of [4.4, 5.4, 6.4, 7.4]) o.chairs.push([6.6, z, -Q]);
  } },
  { id: 'coquetel', tags: ['coquetel'], name: 'Coquetel', use: 'Encontro em pé depois da sessão.', make(o) {
    for (let i = 0; i < 4; i++) for (const z of i % 2 ? [3, 6, 9] : [2, 4.6, 7.2, 9.6]) o.high.push([arc(TIER_X[i], z) - 0.35, z]);
  } },
  { id: 'mesa', tags: ['reuniao', 'palestra'], name: 'Mesa diretora', use: 'Assembleia: bancadas para o público e quatro convidados à frente.', make(o) {
    o.desks = true; for (let i = 0; i < 4; i++) row(o, i, 10, -0.55); for (const z of [4.4, 5.4, 6.4, 7.4]) o.chairs.push([7.05, z, -Q]);
  } },
  { id: 'intimo', tags: ['palestra', 'reuniao', 'dinamica'], name: 'Roda próxima', use: 'Encontro pequeno, só com as duas fileiras da frente.', make(o) { for (const i of [2, 3]) row(o, i, 12, -0.35, 2.4, 9.4); } },
];

// Recepção: balcão, bar e sofá são fixos. O resto da mobília muda.
const REC = [
  { id: 'estar', tags: [], name: 'Lounge', use: 'Poltronas, mesa orgânica e mesa comunitária para receber com calma.', base: true, places: 28, make() {} },
  { id: 'cred', tags: ['apoio'], name: 'Credenciamento', use: 'Três balcões ao lado das portas do auditório e mesas altas para esperar.', label: '3 balcões de atendimento', make(o) {
    for (const x of [11.1, 12.95, 16.5]) { o.rect.push([x, 3.75, 0]); for (const d of [-0.4, 0.4]) o.chairs.push([x + d, 4.3, Math.PI]); }
    o.high.push([7.3, 2.6], [8.2, 3.9], [11.6, 2.35]);
  } },
  { id: 'coffee', tags: ['coquetel', 'apoio'], name: 'Welcome coffee', use: 'Mesa de quitutes entre as portas e bistrôs para conversar em pé.', make(o) {
    o.rect.push([11.1, 4.35, 0], [12.95, 4.35, 0]); o.high.push([7.2, 2.5], [7.4, 3.9], [8.6, 3.1], [11.2, 2.6], [12.9, 2.6], [16.4, 2.7], [16.9, 4]);
  } },
  { id: 'almoco', tags: ['jantar'], photos: [['layout-banquete.jpg', 'Mesas postas para o almoço da Imersão ALL IN Club']], name: 'Almoço', use: 'Mesas redondas postas ao lado do bar, perto do auditório.', make(o) {
    for (const x of [7.75, 12.05, 16.6]) { o.round.push([x, 3.25]); around(o, x, 3.25, 1.08, [0, 1, 2, 3, 4, 5, 6, 7].map(i => i * Q / 2)); }
  } },
  { id: 'expo', tags: ['lancamento', 'apoio'], name: 'Expositores', use: 'Estandes de parceiros no caminho de quem entra.', label: '5 estandes', make(o) {
    for (const x of [7.6, 11.1, 12.95, 16.6]) o.rect.push([x, 4.3, 0]); o.rect.push([12.05, 2.55, 0]); o.high.push([7.6, 2.5], [16.5, 2.6]);
  } },
  { id: 'papo', tags: ['palestra', 'dinamica'], name: 'Conversa rápida', use: 'Bate-papo de abertura ou lançamento pequeno, sem ocupar o auditório.', make(o) {
    for (const x of [7.2, 8, 10.8, 11.6, 12.4, 13.2]) for (let i = 0; i < 5; i++) o.chairs.push([x, 2 + i * 0.58, Q]);
  } },
];

const build = list => list.map(l => { const o = { ...empty(), id: l.id, name: l.name, use: l.use, tags: l.tags, photos: l.photos || [], label: l.label, base: !!l.base }; l.make(o); o.seats = l.label ? 0 : l.places || o.chairs.length; return o; });
export const LAYOUTS = { auditorio: build(AUD), plenaria: build(PLE), recepcao: build(REC) };
export const seatLabel = l => l.label ? l.label : l.seats ? `${l.seats} lugares` : `${l.high.length} mesas bistrô`;

// Mapa 2D em SVG, com o palco ou telão sempre no topo
export function planSVG(room, l) {
  const r = ROOMS[room], aud = room !== 'plenaria', rec = room === 'recepcao';
  const W = aud ? r.x1 - r.x0 : r.z1 - r.z0, H = aud ? r.z1 - r.z0 : r.x1 - r.x0;
  const P = (x, z) => aud ? [r.x1 - x, r.z1 - z] : [z - r.z0, r.x1 - x];
  const turn = a => (aud ? 180 - a * 180 / Math.PI : a * 180 / Math.PI - 90);
  const f = n => n.toFixed(2);
  let s = `<rect class="room" width="${f(W)}" height="${f(H)}"/>`;
  if (rec) {
    const R = (c, a, b, d, e, x = '') => { const p = P(d, e); s += `<rect class="${c}" x="${f(p[0])}" y="${f(p[1])}" width="${f(d - a)}" height="${f(e - b)}" ${x}/>`; };
    R('fix', 13.4, 0, 17.4, 1.25); R('fix', 3.2, 1.95, 3.85, 4.74); R('fix', 5.1, 1.88, 5.9, 4.74); R('fix', 18.95, 2.75, 20.75, 3.4); R('fix', 9.3, 0.02, 12.2, 0.62); R('fix', 18.37, 1.64, 18.45, 4.75);
    for (const a of [8.95, 13.75]) R('led', a, 4.7, a + 1.4, 4.8);
    if (l.base) { R('tb', 6.8, 2.1, 9.4, 3.4, 'rx=".6"'); R('tb', 10.75, 2.6, 15.65, 3.4); for (const x of [10, 11.5]) R('tb', x - 0.4, 0.75, x + 0.4, 1.35, 'rx=".3"'); for (let i = 0; i < 7; i++) for (const z of [2.25, 3.5]) R('ch', 10.9 + i * 0.7, z, 11.3 + i * 0.7, z + 0.36, 'rx=".12"'); for (const [x, z] of [[7.1, 1.65], [7.9, 1.65], [8.7, 1.7], [6.3, 2.6], [7.3, 3.5], [8.1, 3.6], [8.9, 3.6], [9.5, 2.8], [17.4, 2.4], [17.4, 3.45]]) R('ch', x, z, x + 0.42, z + 0.42, 'rx=".12"'); }
  } else if (aud) s += `<rect class="stage" width="${f(W)}" height="1.3"/><rect class="led" x="2.5" y=".12" width="12.9" height=".22"/><rect class="wall" x="7.315" y="8.3" width="3.27" height="1.6"/>`;
  else {
    s += `<rect class="led" x="3.4" y=".12" width="4.9" height=".2"/>`;
    for (let i = 0; i < 3; i++) { let d = ''; for (let z = 0; z <= 10.6; z += 0.53) { const p = P(arc(TIER_X[i], z) + 0.36, z); d += (d ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1]); } s += `<path class="tier" d="${d}"/>`; }
    if (l.desks) for (const xm of TIER_X) { let d = ''; for (let z = 1.6; z <= 10.2; z += 0.43) { const p = P(arc(xm, z), z); d += (d ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1]); } s += `<path class="desk" d="${d}"/>`; }
  }
  for (const [x, z, a] of l.rect) { const p = P(x, z); s += `<rect class="tb" x="-.88" y="-.22" width="1.76" height=".44" transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(turn(a))})"/>`; }
  for (const [x, z] of l.run) { const p = P(x, z); s += `<rect class="stage" x="${f(p[0] - 0.8)}" y="${f(p[1] - 3)}" width="1.6" height="6"/>`; }
  for (const [x, z] of l.round) { const p = P(x, z); s += `<circle class="tb" cx="${f(p[0])}" cy="${f(p[1])}" r="${aud ? 0.75 : 0.38}"/>`; }
  for (const [x, z] of l.high) { const p = P(x, z); s += `<circle class="tb" cx="${f(p[0])}" cy="${f(p[1])}" r=".34"/>`; }
  for (const [x, z, a] of l.chairs) { const p = P(x, z); s += `<rect class="ch" x="-.23" y="-.23" width=".46" height=".46" rx=".12" transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(turn(a))})"/>`; }
  return `<svg viewBox="-.15 -.15 ${f(W + 0.3)} ${f(H + 0.3)}" role="img" aria-label="${r.name} no layout ${l.name}, ${seatLabel(l)}">${s}</svg>`;
}
