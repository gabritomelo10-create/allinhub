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
const MID = 5.45, R = 20.8;
export const arc = (xm, z) => xm + (z - MID) ** 2 / (2 * R);
export const face = (xm, z) => Math.atan2(R, MID - z);
export function tierHeight(x, z) {
  for (let i = 0; i < 3; i++) if (x < arc(TIER_X[i], z) + 0.36) return TIER_H[i];
  return 0;
}
// piso do andar de cima: os níveis da plenária e os degraus da porta dos fundos, que descem para o corredor dos banheiros
export const FUNDOS = [0.2, 1.15];
export function pisoAlto(x, z) {
  if (x < 7.8 && z < 10.6) return tierHeight(x, z);
  return x > 0 && x < FUNDOS[1] + 0.03 && z < 11.26 ? z < 10.7 ? 0.54 : z < 10.98 ? 0.36 : 0.18 : 0;
}

// Cada formato recebe quantas pessoas vêm (n) e se monta para esse número, da frente para o fundo e do centro para fora.
// Sem número, mostra a lotação máxima. As cadeiras entram em ordem de prioridade: o que passar de n sai do fim da lista.
export const TETO = { auditorio: 180, plenaria: 50 }; // público máximo de cada sala, informado pelo Hub
const empty = () => ({ chairs: [], rect: [], round: [], high: [], run: [], buffet: [], cafe: [], balcao: [], agua: [], desks: false });
const CX = 12.1, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// onde pode ter cadeira no auditório: longe das paredes, do palco, das portas e do ponto de controle
const livre = (x, z) => x > 3.55 && x < 20.65 && z > 5.3 && z < 12.85 && !(x > 10.05 && x < 14.05 && z < 6.9) && !(x > 8.6 && x < 15.5 && z < 6.15);
const seat = (o, x, z, a, dono) => o.chairs.push([x, z, a, dono]);
const centro = (n, p, c = CX) => Array.from({ length: n }, (_, i) => c + (i - (n - 1) / 2) * p).sort((a, b) => Math.abs(a - c) - Math.abs(b - c)); // n posições, do meio para fora

function around(o, x, z, r, angles) {
  const t = [x, z]; o.round.push(t); for (const a of angles) seat(o, x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI, t);
}
function table(o, x, z, rot, back = true, front = false) {
  const t = [x, z, rot], c = Math.cos(rot), s = Math.sin(rot); o.rect.push(t);
  for (const k of [0, -0.58, 0.58]) {
    if (back) seat(o, x + k * c - 0.55 * s, z - k * s - 0.55 * c, rot, t);
    if (front) seat(o, x + k * c + 0.55 * s, z - k * s + 0.55 * c, rot + Math.PI, t);
  }
}
const OITO = [0, 4, 2, 6, 1, 5, 3, 7].map(i => i * Q / 2);

// mesas redondas: 1 fila até 3, 2 filas até 12, e mais uma encaixada nos cantos do fundo
function rodas(t) {
  if (t <= 3) return centro(t, 3.4).map(x => [x, 10.6]);
  if (t <= 12) { const f = Math.ceil(t / 2), p = Math.min(3.5, 14.3 / (f - 1 || 1)); return [...centro(f, p).map(x => [x, 11.35]), ...centro(t - f, p).map(x => [x, 8.3])]; }
  return [...centro(6, 2.86).map(x => [x, 11.5]), ...centro(5, 2.86).map(x => [x, 8.98]), ...centro(6, 2.86).filter(x => Math.abs(x - CX) > 4).map(x => [x, 6.65])].slice(0, t);
}
// plateia: dois blocos com corredor no meio; acima de 112 lugares, três blocos
function plateia(o, n, maxR = 9) {
  for (let k = 4; k <= 8; k++) {
    const R = Math.ceil(n / (2 * k)); if (R > Math.min(maxR, 8, k * 0.75 + 1)) continue;
    const p = R > 1 ? clamp(5.6 / (R - 1), 0.8, 0.95) : 0;
    for (let r = 0; r < R; r++) for (let i = 0; i < k; i++) for (const s of [-1, 1]) seat(o, CX + s * (0.9 + i * 0.6), 12.7 - r * p, 0);
    return;
  }
  for (let R = 3; R <= maxR; R++) {
    const p = clamp(6.4 / (R - 1), 0.8, 0.95), L = [];
    for (let r = 0; r < R; r++) for (const x of [...centro(5, 0.6), ...centro(8, 0.6, 6), ...centro(8, 0.6, 18.2)].sort((a, b) => Math.abs(a - CX) - Math.abs(b - CX))) { const z = 12.7 - r * p; if (Math.abs(x - CX) > 3 || z > 7.05) L.push([x, z]); }
    if (L.length >= n || R === maxR) { for (const [x, z] of L) seat(o, x, z, 0); return; }
  }
}

const AUD = [
  { id: 'escolar', tags: ['treino', 'palestra'], photos: [['galeria-summit-1.jpg', 'ALL IN Food Summit no auditório']], name: 'Escolar', use: 'Mesas de frente para o palco, para anotar. Com menos gente, as fileiras se afastam e chegam para o centro.', max: 150, make(o, n) {
    const m = Math.min(50, Math.ceil(n / 3)), xs = m <= 12 ? [1.5, 3.3] : m <= 30 ? [1.5, 3.3, 5.1] : null, cols = (xs ? xs.flatMap(d => [CX - d, CX + d]) : [11.2, 13, 7.8, 16.4, 6, 18.2, 4.2, 20]);
    for (let R = 1; R <= 7; R++) {
      const p = R > 1 ? clamp(5.88 / (R - 1), 0.98, 1.35) : 0, L = [];
      for (let r = 0; r < R; r++) for (const x of cols) { const z = 12 - r * p; if (Math.abs(x - CX) > 4 || z > 8) L.push([x, z]); }
      if (L.length >= m) { for (const [x, z] of L.slice(0, m)) table(o, x, z, 0); return; }
    }
  } },
  { id: 'teatro', tags: ['palestra', 'lancamento'], name: 'Teatro', use: 'Só cadeiras, com corredor. A plateia se junta perto do palco quando o grupo é menor.', max: 180, make(o, n) { plateia(o, n); } },
  { id: 'banquete', tags: ['jantar'], name: 'Banquete', use: 'Mesas redondas de oito, para jantar, premiação e confraternização.', make(o, n) {
    for (const [x, z] of rodas(Math.min(15, Math.ceil(n / 8)))) around(o, x, z, 1.08, OITO);
  } },
  { id: 'meialua', photos: [['galeria-club-6.jpg', 'Imersão ALL IN Club, com mesas redondas voltadas para o palco'], ['layout-meia-lua-1.jpg', 'Imersão ALL IN Club'], ['layout-meia-lua-2.jpg', 'Imersão ALL IN Club']], tags: ['treino', 'dinamica'], name: 'Meia-lua', use: 'Mesas redondas de cinco, sem ninguém de costas para o palco.', make(o, n) {
    for (const [x, z] of rodas(Math.min(15, Math.ceil(n / 5)))) { const t = [x, z]; o.round.push(t); for (const a of [0, -0.62, 0.62, -1.25, 1.25]) seat(o, x + Math.sin(a) * 1.08, z - Math.cos(a) * 1.08, -a * 0.55, t); }
  } },
  { id: 'u', tags: ['reuniao', 'treino'], name: 'Formato U', use: 'Todos se veem e veem o palco. O U cresce com o grupo e ganha um segundo e um terceiro U por dentro.', make(o, n) {
    let best; // r: quantos U; b: mesas no fundo; l: mesas em cada lado
    for (let r = 1; r <= 3; r++) for (let l = r; l <= 3; l++) for (let b = 2 * r; b <= 8; b++) {
      let cap = 0; for (let i = 0; i < r; i++) cap += 3 * (b - 2 * i) + 6 * (l - i);
      const nota = (cap < n ? 1e4 - cap * 10 : cap - n) + r * 15 + 3 * Math.abs(b - l * 1.6 - 1.5); if (!best || nota < best.nota) best = { nota, r, b, l };
    }
    const { r, b, l } = best, z0 = 7.5 + (3 - l) * 0.9;
    for (let i = 0; i < r; i++) { const z = z0 + i * 1.7, w = (b - 2 * i) * 0.9 + 0.25; for (const x of centro(b - 2 * i, 1.8)) table(o, x, z, 0); }
    for (let k = 0; k < l; k++) for (let i = 0; i < r; i++) if (k < l - i) { const z = z0 + i * 1.7 + 1.15 + k * 1.8, w = (b - 2 * i) * 0.9 + 0.25; table(o, CX - w, z, Q); table(o, CX + w, z, -Q); }
  } },
  { id: 'espinha', tags: ['treino', 'palestra'], name: 'Espinha de peixe', use: 'Mesas inclinadas para o centro, com melhor ângulo para o telão.', make(o, n) {
    const a = 0.24, m = Math.ceil(n / 3), cols = m <= 12 ? 2 : m <= 20 ? 3 : 4;
    for (let R = 1; R <= 6; R++) {
      const p = R > 1 ? clamp(5.4 / (R - 1), 1.12, 1.4) : 0, L = [];
      for (let r = 0; r < R; r++) for (let k = 0; k < cols; k++) for (const s of [-1, 1]) {
        const d = 1.55 + k * 1.82, x = CX + s * d * Math.cos(a), z = 11.75 - r * p + d * Math.sin(a);
        if (z < 12.35 && [-0.6, 0, 0.6].every(q => livre(x + q, z - 0.62))) L.push([x, z, -s * a]);
      }
      if (L.length >= m || R === 6) { for (const t of L) table(o, ...t); return; }
    }
  } },
  { id: 'conselho', tags: ['reuniao'], name: 'Mesa única', use: 'Uma mesa só, do tamanho do grupo, para conselho, diretoria e rodada de negócios.', make(o, n) {
    const m = clamp(Math.ceil((n - 2) / 6), 1, 8), xs = centro(m, 1.8), w = m * 0.9 + 0.4;
    for (const [i, s] of [[0, 1], [m - 1, -1]]) { const x = CX - s * w; seat(o, x, 9.83, s * Q); }
    for (const x of xs) { table(o, x, 9.6, 0, true, false); table(o, x, 10.06, 0, false, true); }
  } },
  { id: 'arco', tags: ['palestra'], name: 'Arco', use: 'A plateia abraça o palco, e todos ficam de frente para quem fala.', max: 180, make(o, n) {
    const monta = (R, T) => { const L = []; for (let i = 0; i < R; i++) { const r = 3.3 + i * 0.84, f = []; for (let k = -34; k <= 34; k++) {
      const t = k * 0.62 / r, x = CX + r * Math.sin(t), z = 15.6 - r * Math.cos(t); if (Math.abs(t) < T && Math.abs(x - CX) > 0.6 && z < 12.75 && livre(x, z - 0.2)) f.push([x, z, Math.atan2(CX - x, 15.6 - z), Math.abs(t)]);
    } L.push(...f.sort((a, b) => a[3] - b[3])); } return L; };
    let L; busca: for (let R = 3; R <= 12; R++) for (const T of [0.7, 0.95, 1.2, 1.45]) { L = monta(R, T); if (L.length >= n && R >= T * 3) break busca; }
    for (const [x, z, a] of L) seat(o, x, z, a);
  } },
  { id: 'arena', tags: ['palestra', 'dinamica'], name: 'Arena', use: 'Conversa no centro e público em volta. Uma roda para grupo pequeno, mais anéis para grupo grande.', max: 180, make(o, n) {
    let falta = n;
    for (let i = 0; i < 9 && falta > 0; i++) {
      const r = 1.9 + i * 0.85, k = Math.floor(2 * Math.PI * r / 0.64), f = [];
      for (let j = 0; j < k; j++) { const t = j / k * 2 * Math.PI, x = CX + r * Math.sin(t), z = 9.95 + r * Math.cos(t); if (livre(x, z) && z > 7.2 && z < 12.8 && Math.abs(Math.abs(x - CX) - Math.abs(z - 9.95)) > 0.62) f.push([x, z, t + Math.PI]); }
      const q = Math.min(falta, f.length); for (let j = 0; j < q; j++) seat(o, ...f[Math.floor(j * f.length / q)]); falta -= q;
    }
  } },
  { id: 'ilhas', tags: ['treino', 'dinamica'], name: 'Ilhas', use: 'Oficina em equipes de seis, cada uma na sua mesa.', make(o, n) {
    const t = Math.min(18, Math.ceil(n / 6)), R = t <= 3 ? 1 : t <= 8 ? 2 : 3, q = Math.ceil(t / R), p = Math.min(3.6, 14.7 / (q - 1 || 1));
    for (let r = 0; r < R; r++) for (const x of centro(Math.min(q, t - r * q), p)) { const z = R === 1 ? 10.6 : 11.95 - r * (R === 2 ? 2.8 : 2.1); table(o, x, z - 0.23, 0, true, false); table(o, x, z + 0.23, 0, false, true); }
  } },
  { id: 'quadrado', tags: ['reuniao'], name: 'Quadrado', use: 'Comitê e negociação, com todos de frente uns para os outros.', make(o, n) {
    const l = n <= 24 ? 1 : 2, b = clamp(Math.ceil((n - 6 * l) / 6), 2, 8), z0 = l === 1 ? 8.6 : 7.7, z1 = z0 + 0.7 + l * 1.8, w = b * 0.9 - 0.22;
    for (const x of centro(b, 1.8)) { table(o, x, z0, 0); table(o, x, z1, 0, false, true); }
    for (let k = 0; k < l; k++) { const z = z0 + 1.25 + k * 1.8; table(o, CX - w, z, Q); table(o, CX + w, z, -Q); }
  } },
  { id: 'longas', tags: ['jantar'], name: 'Mesas longas', use: 'Jantar em mesas compartilhadas, com clima de família.', make(o, n) {
    const c = clamp(Math.ceil(n / 18), 1, 6), xs = centro(c, Math.min(3.4, 14 / (c - 1 || 1))), m = Math.min(3, Math.ceil(n / 6 / c)), par = (x, z) => { table(o, x - 0.23, z, Q, true, false); table(o, x + 0.23, z, Q, false, true); };
    for (let k = 0; k < m; k++) for (const x of xs) par(x, 11.51 - k * 1.78);
    if (n > 108) for (const x of xs) if (Math.abs(x - CX) > 4) par(x, 6.17);
  } },
  { id: 'misto', tags: ['palestra', 'lancamento', 'coquetel'], name: 'Teatro com bistrôs', use: 'Plateia na frente e mesas altas atrás para o networking.', make(o, n) {
    plateia(o, n, 5); const t = n === Infinity ? 6 : clamp(Math.ceil(n / 14), 3, 6); o.high.push(...centro(t, t > 4 ? 2.9 : 2.5).map(x => [x, 7.9]));
  } },
];

// plenária: enche os níveis da frente primeiro e reparte o grupo por igual entre eles
const fila = (o, n, per, dx, niveis = [3, 2, 1, 0]) => {
  const R = clamp(Math.ceil(n / per), 1, niveis.length); let falta = Math.min(n, per * R);
  for (let r = 0; r < R; r++) { const k = Math.ceil(falta / (R - r)); falta -= k; for (const z of centro(k, Math.min(7.9 / (per - 1), 0.95), MID)) { const i = niveis[r]; seat(o, arc(TIER_X[i], z) + dx, z, face(TIER_X[i], z)); } }
};
const mesaFrente = (o, x) => { for (const z of [4.4, 5.4, 6.4, 7.4]) seat(o, x, z, -Q); };
// as quatro bancadas curvas são fixas: em todo formato da plenária o que muda é quem senta e onde
const PLE = [
  { id: 'bancadas', tags: ['reuniao', 'treino', 'palestra'], photos: [['espaco-plenaria.jpg', 'Plenária, imagem do projeto']], name: 'Bancadas', use: 'Todos de frente para as telas, para aula, palestra e apresentação.', max: TETO.plenaria, make(o, n) { fila(o, n, n > 40 ? 13 : 10, -0.55); } },
  { id: 'debate', tags: ['reuniao', 'dinamica'], name: 'Dois lados', use: 'Dois grupos virados um para o outro, com um corredor no meio, para debate e votação.', make(o, n) {
    const R = clamp(Math.ceil(n / 8), 1, 4); // de fora a fora, cada lado fica nas pontas das bancadas e olha para o centro
    for (const i of [3, 2, 1, 0].slice(0, R)) for (let k = 0; k < 4; k++) for (const l of [-1, 1]) { const z = MID + l * (1.45 + k * 0.82); seat(o, arc(TIER_X[i], z) - 0.6, z, Q + l * 0.75); }
  } },
  { id: 'mesa', tags: ['reuniao', 'palestra'], name: 'Painel', use: 'Quatro convidados à frente, de cara para o público. A primeira bancada fica livre para eles.', make(o, n) { mesaFrente(o, 7.05); if (n > 4) fila(o, n - 4, 10, -0.55, [2, 1, 0]); } },
  { id: 'conselho', tags: ['reuniao'], name: 'Conselho', use: 'A bancada da frente vira uma mesa de reunião, com gente dos dois lados.', make(o, n) {
    const m = Math.min(16, n), L = centro(Math.ceil(m / 2), 0.98, MID); for (const z of L) for (const l of [-1, 1]) seat(o, arc(TIER_X[3], z) + (l < 0 ? -0.55 : 0.62), z, face(TIER_X[3], z) + (l < 0 ? 0 : Math.PI));
  } },
  { id: 'coquetel', tags: ['coquetel'], name: 'Coquetel', use: 'Sem cadeiras: as bancadas viram apoio para pratos e copos.', make() {} },
].map(l => ({ ...l, make(o, n) { o.desks = true; l.make(o, n); } }));

// Recepção: balcão, bar e sofá são fixos. O resto da mobília muda, na quantidade que o público do evento pede.
const porGente = (n, cada, min, max) => n === Infinity ? max : clamp(Math.ceil(n / cada), min, max), conta = (k, um, varios) => `${k} ${k === 1 ? um : varios}`;
const REC = [
  { id: 'estar', tags: [], name: 'Sala de espera', use: 'Dois sofás, poltronas, mesas altas com banquetas e bar, com a passagem livre para as portas do auditório.', base: true, places: 25, make(o, n) {
    if (n === Infinity || n <= 25) return; const k = clamp(Math.ceil((n - 25) / 40), 1, 3); o.high.push(...[[16.2, 1.95], [15.6, 3.5], [12.1, 1.9]].slice(0, k)); o.nota = `Lugar para 25 sentados e ${conta(k, 'mesa alta', 'mesas altas')} para quem espera em pé.`;
  } },
  { id: 'cred', tags: ['apoio'], name: 'Credenciamento', use: 'Balcões ao lado das portas do auditório e mesas altas para esperar.', label: '3 balcões de atendimento', make(o, n) {
    const k = porGente(n, 60, 1, 3); for (const x of [12.95, 11.1, 16.5].slice(0, k)) { o.rect.push([x, 3.75, 0]); for (const d of [-0.4, 0.4]) o.chairs.push([x + d, 4.3, Math.PI]); }
    o.high.push(...[[8.2, 3.9], [7.3, 2.6], [11.6, 2.35]].slice(0, k)); o.label = conta(k, 'balcão', 'balcões') + ' de atendimento'; o.nota = 'Um balcão para cada 60 pessoas, para a fila andar.';
  } },
  { id: 'coffee', tags: ['coquetel', 'apoio'], name: 'Welcome coffee', use: 'Café, sucos e salgados na parede de madeira e no balcão do bar, com bistrôs para conversar em pé.', make(o, n) {
    const m = porGente(n, 60, 1, 2), k = porGente(n, 12, 3, 10); o.cafe.push(...[[7.45, 4.3, Math.PI], [12.05, 4.3, Math.PI]].slice(0, m)); o.balcao.push([5.47, 3.22, Q]);
    o.high.push(...[[11.2, 2.6], [12.9, 2.6], [9.6, 1.5], [16.4, 2.7], [7.2, 2.5], [16.9, 4], [6.8, 1.6], [15.2, 2.1], [11.2, 1], [8.3, 1.3]].slice(0, k)); o.nota = `${conta(m, 'mesa de buffet', 'mesas de buffet')} e ${conta(k, 'bistrô', 'bistrôs')}.`;
  } },
  { id: 'almoco', tags: ['jantar'], photos: [['layout-banquete.jpg', 'Mesas postas para o almoço da Imersão ALL IN Club']], name: 'Almoço', use: 'Buffet na parede de madeira e no balcão do bar. As mesas redondas se intercalam e aumentam com o número de pessoas.', places: 41, make(o, n) {
    // posições alternadas entre as duas paredes, uma embaixo da parte alta da escada, e nenhuma na frente dos telões: sobra corredor até as portas e a fila do buffet
    const lugar = [[9.65, 1.45, 8], [11.85, 3.42, 8], [14, 1.36, 8], [7.25, 1.8, 8]], m = Math.min(n, 32); let t = 0, cabe = 0; while (cabe < m) cabe += lugar[t++][2];
    let falta = m; o.buffet.push([7.45, 4.3, Math.PI]); o.balcao.push([5.47, 3.22, Q]);
    for (let i = 0; i < t; i++) { const [x, z, max] = lugar[i], resto = lugar.slice(i + 1, t).reduce((s, l) => s + l[2], 0), k = Math.min(max, Math.max(falta - resto, Math.ceil(falta * max / (max + resto)))); falta -= k;
      // gira o conjunto até as cadeiras se encaixarem entre as da mesa vizinha
      let melhor = [-1]; const p = 2 * Math.PI / k; for (let g = 0; g < 16; g++) {
        const as = Array.from({ length: k }, (_, j) => (j + g / 16) * p), d = Math.min(9, ...as.flatMap(a => { const cx = x + Math.sin(a) * 1.08, cz = z + Math.cos(a) * 1.08; return [(cz - 0.05) * 1.6, (4.85 - cz) * 1.6, ...o.chairs.map(c => Math.hypot(c[0] - cx, c[1] - cz))]; }));
        if (d > melhor[0] + 0.001) melhor = [d, as]; }
      around(o, x, z, 1.08, melhor[1]); }
    if (n < Infinity) o.nota = n <= 32 ? `${conta(t, 'mesa', 'mesas')} para ${n} pessoas.` : n <= 41 ? `4 mesas com 32 lugares e mais ${n - 32} na bancada da parede.` : `Cabem 41 por vez: 32 nas mesas e 9 na bancada. Para ${n}, sirva em ${Math.ceil(n / 41)} turnos${n <= 120 ? ' ou use o Banquete no auditório' : ''}.`;
  } },
];

// monta o formato para n pessoas: tira as cadeiras que sobram e as mesas que ficaram sem ninguém
// café e água para o público se servir: uma mesa estreita de cada lado do auditório, na parede do fundo ou na lateral,
// onde sobrar espaço para a pessoa parar na frente sem encostar em nenhuma cadeira
const LUGARES = s => [...Array.from({ length: 21 }, (_, i) => [s < 0 ? 7.6 - i * 0.17 : 16.7 + i * 0.17, 5.11, 0]), ...Array.from({ length: 34 }, (_, i) => [s < 0 ? 3.5 : 21.08, 6 + i * 0.18, s < 0 ? Q : -Q])].filter(p => p[0] > 3.4 && p[0] < 21.1 && (p[2] || (p[0] > 4.15 && p[0] < 20.35)) && p[1] < 11.9);
function servir(o) {
  const cabe = ([x, z, a], folga) => { const c = Math.cos(a), s = Math.sin(a), perto = (px, pz, r) => { const u = (px - x) * c - (pz - z) * s, v = (px - x) * s + (pz - z) * c; return Math.abs(u) < 0.9 + r && v < 0.22 + folga + r; };
    return !o.chairs.some(k => perto(k[0], k[1], 0.25)) && !o.round.some(k => perto(k[0], k[1], 0.75)) && !o.high.some(k => perto(k[0], k[1], 0.3)) && !o.rect.some(k => [-0.7, 0, 0.7].some(q => perto(k[0] + q * Math.cos(k[2]), k[1] - q * Math.sin(k[2]), 0.2))); };
  for (const s of [-1, 1]) { const L = LUGARES(s), p = L.find(q => cabe(q, 0.75)) || L.find(q => cabe(q, 0.55)); if (p) o.agua.push(p); }
}
export function arrange(l, n = Infinity) {
  const o = { ...l, ...empty() }, lim = Math.min(n, l.max || Infinity); l.make(o, lim); if (l.label || l.base) return o;
  if (o.chairs.length) { o.chairs.length = Math.min(o.chairs.length, lim); const usadas = new Set(o.chairs.map(c => c[3])); for (const k of ['rect', 'round']) o[k] = o[k].filter(t => usadas.has(t)); }
  if (l.servir) servir(o);
  return o;
}
const build = list => list.map(l => { const o = { photos: [], base: false, ...l }, a = arrange(o); return Object.assign(o, { seats: l.label ? 0 : l.places || a.chairs.length, high: a.high }); });
export const LAYOUTS = { auditorio: build(AUD.map(l => ({ ...l, servir: true }))), plenaria: build(PLE), recepcao: build(REC) };
export const seatLabel = l => l.label ? l.label : l.seats ? `até ${l.seats} lugares` : 'público em pé';
