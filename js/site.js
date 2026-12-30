import { LAYOUTS, TETO, arrange, seatLabel } from './layouts.js';
import { EVENTS, CONTACT, PLACES } from './data.js';

const $ = id => document.getElementById(id), body = document.body;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const press = (box, key, val) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === val));

let chegou; const naFachada = new Promise(f => { chegou = f; if (!document.documentElement.classList.contains('intro')) f(); });

let pedir; const pedido = new Promise(f => { pedir = f; });
/* ---------- espaços ---------- */
const SPACES = [
  ['recepcao', 'Recepção', 'O primeiro abraço do evento: balcão, sala de espera, bar e telão de boas-vindas.', ['Credenciamento', 'Sala de espera', 'Muda de layout'], 'recepcao', 'Entrar na recepção'],
  ['auditorio', 'Auditório', 'Para o público grande. Palco de madeira e telão de LED de ponta a ponta.', ['Até 180 lugares', 'Camarim', `${LAYOUTS.auditorio.length} formatos`], 'auditorio', 'Entrar no auditório'],
  ['plenaria', 'Plenária', 'Para decidir de perto. Quatro níveis curvos, com todo mundo vendo e sendo visto.', ['Até 50 pessoas', 'Duas telas e totem', 'Banheiros ao lado'], 'plenaria', 'Entrar na plenária'],
  ['conselho', 'Sala de conselho', 'A diretoria senta em volta da mesa estilo poker do ALL IN HUB e sai com a decisão tomada.', ['Mesa estilo poker', 'Tela', 'Ambiente reservado']],
  ['estudio', 'Estúdio', 'Para gravar podcast e entrevista, ou transformar o seu evento em conteúdo.', ['Mesa de gravação', 'Luz de cena', 'Sofás para conversa']],
  ['cafe', 'Café', 'Bar e bancadas para o intervalo, onde muita conversa boa continua.', ['Bar', 'Mesa alta', 'Ao lado do auditório']],
];
// visita em 360°: nomes em cima, vista no meio, texto e planta por cima da vista
const PLANTAS = [['Térreo', [['auditorio', 3.2, 4.8, 21.5, 15], ['cafe', 0, 0, 10.6, 4.8], ['recepcao', 10.6, 0, 21.5, 4.8]]], ['Andar de cima', [['plenaria', 0, 0, 7.9, 10.6], ['estudio', 7.9, 3.2, 13, 7.1], ['conselho', 7.9, 7.1, 13, 10.6], [null, 13, 4.05, 21.5, 10.6]]]];
let visita, querSala = 'recepcao'; const irPara = id => { querSala = id; mostra(id); visita?.vai(id); };
const nomesV = Object.fromEntries(SPACES.map(a => [a[0], a[1]]));
function mostra(id) {
  $('v-nomes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
  $('v-planta').querySelectorAll('[data-id]').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  textoSala($('v-texto'), id);
}
function textoSala(t, id) {
  const [, name, text, tags, r, cta] = SPACES.find(a => a[0] === id); t.replaceChildren(el('h3', { textContent: name }), el('p', { textContent: text }), el('p', { className: 'v-tags', textContent: tags.map((x, k) => k ? x[0].toLowerCase() + x.slice(1) : x).join(', ') }));
  if (r) { const b = el('button', { type: 'button', className: 'go', textContent: cta }); b.onclick = () => open3D(r); t.append(b); }
}
SPACES.forEach(([id, name]) => { const b = el('button', { type: 'button', textContent: name }); b.dataset.id = id; b.onclick = () => irPara(id); $('v-nomes').append(b); });
$('v-planta').innerHTML = PLANTAS.map(([t, rs]) => { const h = Math.max(...rs.map(a => a[4])); return `<figure><svg viewBox="-.2 -.2 21.9 ${h + 0.4}">${rs.map(([id, a, b, c, d]) => `<rect x="${a}" y="${b}" width="${c - a}" height="${d - b}" rx=".3"${id ? ` data-id="${id}"` : ' class="fora"'}>${id ? `<title>${nomesV[id]}</title>` : ''}</rect>`).join('')}<g class="aqui"><path d="M0 0L-1.7 4L1.7 4Z"/><circle r=".75"/></g></svg><figcaption>${t}</figcaption></figure>`; }).join('');
$('v-planta').onclick = e => { const id = e.target.dataset?.id; if (id) irPara(id); }; mostra(querSala);
// imagens da página só começam a baixar depois da abertura, e quando a seção está chegando
const perto = (alvo, faz, margem = '700px') => naFachada.then(() => { const io = new IntersectionObserver(es => { const e = es.at(-1); if (e.isIntersecting) { io.disconnect(); faz(); } }, { rootMargin: margem }); io.observe(alvo); });
perto($('v-caixa'), () => import('./visita.js').then(({ criaVisita, SALAS }) => {
  const aqui = id => [...$('v-planta').querySelectorAll('.aqui')].map((g, i) => [g, i === (SALAS[id].p[1] > 3 ? 1 : 0)]);
  visita = criaVisita($('visita'), $('v-caixa'), { nomes: nomesV, quieto: reduced, onSala(id, yaw, so) { if (!so) { querSala = id; mostra(id); } const p = SALAS[id].p; for (const [g, on] of aqui(id)) { g.style.display = on ? '' : 'none'; if (on) g.setAttribute('transform', `translate(${p[0]} ${p[2]}) rotate(${(-yaw * 180 / Math.PI).toFixed(1)})`); } } });
  window.visita360 = visita; visita.vai(querSala);
}).catch(() => { $('v-caixa').classList.add('sem'); }), '400px');
// a mesma visita já na abertura: escolheu um ambiente, a fachada dá lugar à sala, na tela inteira
{ const caixa = $('dentro'), nomes = $('d-nomes'); let topo;
  const marca = id => { nomes.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); if (id) { textoSala($('vt-texto'), id); const b = nomes.querySelector(`[data-id=${id}]`); nomes.scrollTo({ left: b.offsetLeft - nomes.clientWidth / 2 + b.offsetWidth / 2, behavior: reduced ? 'auto' : 'smooth' }); } };
  const entra = async id => {
    marca(id); try { topo ??= import('./visita.js').then(m => m.criaVisita($('visita-topo'), caixa, { nomes: nomesV, quieto: reduced, onSala(q, y, so) { if (!so) marca(q); } })); const v = await topo; await v.vai(id); } catch { topo = undefined; return marca(null); }
    document.body.classList.add('por-dentro'); caixa.inert = false; $('d-volta').hidden = false; $('d-rotulo').hidden = true; document.querySelector('.hero-text').inert = true; scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };
  window.fechaDentro = () => { if (!document.body.classList.contains('por-dentro')) return; document.body.classList.remove('por-dentro'); caixa.inert = true; $('d-volta').hidden = true; $('d-rotulo').hidden = false; document.querySelector('.hero-text').inert = false; marca(null); };
  SPACES.forEach(([id, name]) => { const b = el('button', { type: 'button', textContent: name }); b.dataset.id = id; b.setAttribute('aria-pressed', false); b.onclick = () => entra(id); nomes.append(b); });
  $('d-volta').onclick = () => { fechaDentro(); $('entrar').focus({ preventScroll: true }); }; addEventListener('keydown', e => { if (e.key === 'Escape' && $('hud').hidden) fechaDentro(); }); }

/* ---------- o que já vem incluso ---------- */
const INCLUSO = [ // item, detalhe, situação num espaço vazio
  ['Telão de LED', 'De ponta a ponta do palco', 'Alugar'], ['Som e iluminação', 'Instalados e prontos para o palco', 'Alugar'],
  ['Equipe técnica', 'Opera tudo durante o evento', 'Contratar'], ['Mesas e cadeiras', 'No formato que você escolher', 'Alugar e montar'], ['Recepção', 'Balcão e recepcionista para receber e credenciar', 'Improvisar'],
  ['Camarim', 'Ao lado do palco, para quem vai se apresentar', 'Improvisar'], ['Espaço de café', 'Bar, bancadas e concierge para o intervalo', 'Improvisar'], ['Banheiros', 'Nos dois andares, com um acessível', 'Conferir antes'],
];
$('itens').append(...INCLUSO.map(([a, b, c], i) => { const li = el('li', {}, el('b', { textContent: a }), el('small', { textContent: b }), el('span', { className: 'selo' }, el('i', { textContent: 'Já incluso' }), el('i', { textContent: c }))); li.style.setProperty('--i', i); return li; }));
const compara = v => { press($('troca'), 'v', v); $('incluso').classList.toggle('vazio', v === 'vazio'); $('placar').textContent = v === 'hub' ? 'Tudo no mesmo lugar, com um só contato.' : `${INCLUSO.length} coisas para resolver antes de começar.`; };
$('troca').onclick = e => { const v = e.target.dataset.v; if (v) compara(v); }; compara('hub');

// serviços opcionais que entram no texto do pedido
const extras = new Set(), alem = document.querySelector('.alem');
alem.onclick = e => { const b = e.target.closest('[data-extra]'); if (!b) return; const x = b.dataset.extra, on = !extras.has(x); on ? extras.add(x) : extras.delete(x); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Está no seu pedido' : 'Quero no meu pedido'; brief(); };

/* ---------- simulador, dentro do 3D ---------- */
const SALAS = { auditorio: 'Auditório', plenaria: 'Plenária', recepcao: 'Recepção' };
const chosen = { auditorio: 'escolar', plenaria: 'bancadas', recepcao: 'estar' };
const layoutOf = r => LAYOUTS[r].find(l => l.id === chosen[r]);
const sim = { on: false, n: 80, auto: true }; // on: a pessoa já mexeu, então a lista mostra só o que serve; auto: a sala acompanha a régua até alguém escolher um formato
const gente = () => sim.on ? sim.n : undefined, arruma = (r, instant) => tour?.setLayout(r, chosen[r], instant, gente()); // as cadeiras se arrumam para o número pedido
const standing = l => !l.seats && !l.label;
const cabe = (r, n) => n <= (TETO[r] || 180), matches = r => LAYOUTS[r].filter(l => cabe(r, sim.n) && (l.seats >= sim.n || standing(l))).sort((a, b) => (standing(a) - standing(b)) || a.seats - b.seats);
const MAX = TETO.auditorio, limite = i => { if (+i.value > MAX) i.value = MAX; }; // público máximo do Hub
$('f-pessoas').addEventListener('input', e => limite(e.target), true);
const simBox = el('div', { className: 'sim' }), simN = el('input', { type: 'range', min: 10, max: MAX, step: 5, value: sim.n, id: 'sim-n' }), simQ = el('input', { type: 'number', min: 1, max: MAX, inputMode: 'numeric', placeholder: '80' }), simOut = el('label', {}, el('span', { textContent: 'Quantas pessoas?' }), simQ), simRes = el('div', { className: 'res' });
simBox.append(simOut, simN);
let simD = 0;
function simShow() { if (document.activeElement !== simQ) simQ.value = sim.on ? sim.n : ''; const v = Math.min(MAX, Math.max(10, sim.n)); simN.value = v; simN.setAttribute('aria-valuetext', `${sim.n} pessoas`); simN.style.setProperty('--v', (v - 10) / (MAX - 10) * 100 + '%'); }
function simulate() {
  sim.on = true; simShow(); const r = FREE.includes(here) ? here : 'recepcao', list = matches(r);
  if (r !== 'recepcao' && list.length && list[0].id !== chosen[r] && (sim.auto || !list.some(l => l.id === chosen[r]))) { sim.auto = true; chosen[r] = list[0].id; shot = 0; photo(); }
  clearTimeout(simD); simD = setTimeout(() => { arruma(r); if (r === 'auditorio') arruma('recepcao'); }, 160);
  simRes.replaceChildren(...results(r)); if (r === 'auditorio') recepcaoJunto();
}
simN.setAttribute('aria-label', 'Régua do número de pessoas'); simN.oninput = () => { sim.n = +simN.value; simulate(); }; simShow();
simQ.oninput = () => { limite(simQ); const n = Math.floor(+simQ.value); if (n > 0) { sim.n = n; simulate(); } }; simQ.onblur = simShow;
function toOrder(r) {
  close3D(); $('f-sala').value = r; fillLayouts(); $('f-layout').value = chosen[r]; if (sim.on) $('f-pessoas').value = sim.n; brief();
  $('pedido').scrollIntoView({ behavior: 'instant' }); $('f-data').focus({ preventScroll: true });
}
const openSim = () => open3D('auditorio', () => abrir(true));
$('s3d').onclick = openSim; $('entrar').onclick = () => open3D();

/* ---------- eventos: mural que desliza sem parar, como uma exposição ---------- */
const TOQUE = matchMedia('(pointer: coarse)').matches; // celular e tablet: arquivos menores e 3D só quando a pessoa pede
let parado = reduced, vista = false, pos = 0, solta = 0, espera = 0, alvo = null, ultimo = 0, ativo = -1, V = 0, B = []; const mural = $('mural'), trilho = el('div', { className: 'trilho' });
const quadros = copia => EVENTS.flatMap((e, i) => {
  const placa = el('div', { className: 'placa-ev' }, el('p', { className: 'data', textContent: e.date }), el('h3', { textContent: e.title }), el('p', { textContent: e.text }));
  const L = [placa, ...e.fotos.map(([src, alt, r, p]) => { const f = el('img', { alt: copia ? '' : alt, decoding: 'async', draggable: false }); f.dataset.src = src; f.style.setProperty('--r', r); f.style.objectPosition = p; return f; })];
  L.forEach(x => { x.dataset.i = i; if (copia) x.setAttribute('aria-hidden', 'true'); }); return L;
});
trilho.append(...quadros(false), ...quadros(true)); mural.append(trilho); const pecas = [...trilho.children], N = pecas.length / 2;
const poe = () => { if (V) { while (pos >= V) { pos -= V; if (alvo !== null) alvo -= V; } while (pos < 0) { pos += V; if (alvo !== null) alvo += V; } } trilho.style.transform = `translate3d(${-pos}px,0,0)`; };
const mede = () => { const o = pecas[0].offsetLeft; B = pecas.map(x => x.offsetLeft - o); V = B[N]; poe(); }; new ResizeObserver(mede).observe(mural);
const segura = ms => { espera = performance.now() + ms; };
$('ev-op').append(...EVENTS.map((e, i) => { const b = el('button', { type: 'button', textContent: e.title }); b.dataset.i = i; b.onclick = () => vai(pecas.findIndex(x => +x.dataset.i === i)); return b; }));
function vai(k) { alvo = B[k]; solta = 0; segura(5000); if (reduced) { pos = alvo; alvo = null; poe(); } }
function passo(d) { let a = alvo ?? pos; if (d < 0 && a < 4) { a += V; pos += V; } const k = d > 0 ? B.findIndex(b => b > a + 4) : B.findLastIndex(b => b < a - 4); if (k >= 0) { const p = pos; vai(k); if (!reduced) pos = p; } }
$('ev-ant').onclick = () => passo(-1); $('ev-prox').onclick = () => passo(1);
let arrasta = null, rodando = false;
function anda(t) {
  if (!vista || document.hidden || body.classList.contains('passeio')) { rodando = false; return; } requestAnimationFrame(anda); const dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t; const antes = pos;
  if (arrasta) { /* segue o dedo */ }
  else if (alvo !== null) { pos += (alvo - pos) * (1 - Math.exp(-dt * 5)); if (Math.abs(alvo - pos) < 0.4) { pos = alvo; alvo = null; } }
  else if (Math.abs(solta) > 8) { pos += solta * dt; solta *= Math.exp(-dt * 3.2); }
  else if (!parado && t > espera) pos += dt * 46;
  if (pos !== antes) poe();
  const c = pos + mural.clientWidth * 0.42; let i = 0; for (let k = 0; k < B.length && B[k] <= c; k++) i = pecas[k].dataset.i; if (ativo !== i) { ativo = i; press($('ev-op'), 'i', String(i)); }
}
const acorda = () => { if (!rodando && vista) { rodando = true; ultimo = performance.now(); requestAnimationFrame(anda); } }; document.addEventListener('visibilitychange', acorda);
mural.addEventListener('pointerdown', e => { if (e.button) return; alvo = null; solta = 0; arrasta = { x: e.clientX, t: performance.now(), v: 0 }; if (e.pointerType === 'mouse') mural.setPointerCapture(e.pointerId); });
mural.addEventListener('pointermove', e => { if (!arrasta) return; const d = arrasta.x - e.clientX, t = performance.now(), dt = Math.max(1, t - arrasta.t) / 1000; pos += d; poe(); arrasta = { x: e.clientX, t, v: arrasta.v * 0.6 + d / dt * 0.4 }; });
for (const n of ['pointerup', 'pointercancel']) mural.addEventListener(n, () => { if (!arrasta) return; solta = !reduced && performance.now() - arrasta.t < 80 ? Math.max(-2600, Math.min(2600, arrasta.v)) : 0; arrasta = null; segura(2200); });
mural.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); alvo = null; solta = 0; pos += e.deltaX; poe(); segura(2000); }, { passive: false });
mural.addEventListener('keydown', e => { if (/^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); passo(e.key === 'ArrowRight' ? 1 : -1); } });
new IntersectionObserver(es => { const e = es.at(-1); vista = e.isIntersecting; acorda(); }).observe(mural); press($('ev-op'), 'i', '0');
// as fotos carregam quando a seção está perto; no celular, a versão menor
perto(mural, () => { for (const f of trilho.querySelectorAll('img')) { const s = f.dataset.src; if (TOQUE) { f.onerror = () => { f.onerror = null; f.src = s; }; f.src = s.replace('.jpg', '-p.jpg'); } else f.src = s; } }, '150px');
const pausa = () => { $('pausa').setAttribute('aria-pressed', parado); $('pausa').textContent = parado ? 'Passar imagens' : 'Pausar imagens'; };
$('pausa').onclick = () => { parado = !parado; espera = 0; pausa(); }; pausa();
// vídeo em tela cheia na segunda seção: um para tela deitada, outro para celular; toca só enquanto está à vista
{ const v = $('loop'), pe = matchMedia('(orientation: portrait)'), b = $('loop-pausa'); let quer = !reduced, perto2 = false, vendo = false, qual = '';
  const poe = () => { const n = `assets/evento-loop${pe.matches ? '-celular' : ''}`; if (qual === n || !perto2) return; qual = n; v.poster = `${n}.jpg`; if (quer) carrega(); else v.removeAttribute('src'); };
  const carrega = () => { if (!v.src.endsWith(`${qual}.mp4`)) v.src = `${qual}.mp4`; }, toca = () => { if (quer && vendo && qual) { carrega(); v.play().catch(() => {}); } else v.pause(); };
  const texto = () => { b.textContent = quer ? 'Pausar vídeo' : 'Tocar vídeo'; }; texto();
  b.onclick = () => { quer = !quer; texto(); toca(); }; pe.addEventListener('change', () => { poe(); toca(); });
  const chega2 = () => { if (perto2) return; perto2 = true; if (quer) v.preload = 'auto'; poe(); toca(); }; perto(v, chega2, '0px'); if (!TOQUE) naFachada.then(() => setTimeout(chega2, 4500));
  new IntersectionObserver(es => { vendo = es.at(-1).isIntersecting; toca(); }, { threshold: 0.15 }).observe(v);
  $('ver-completo').onclick = () => { document.querySelector('.filme-tela').scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }); $('ver-filme').click(); }; }
// filme da Imersão: baixa só quando a pessoa toca, e cada trecho leva a um uso do espaço
{ const v = $('imersao'), caixa = v.parentElement, trechos = [[8, 'Café de boas-vindas', 'Mesas e café servidos na área de recepção'], [14, 'Chegada ao auditório', 'Público recebido com o telão aceso'], [33, 'Palco e telão', 'Palestras com imagem de ponta a ponta'], [72, 'Almoço', 'Mesas postas sem sair do prédio'], [108, 'Trabalho em grupo', 'Mesas redondas com o palestrante no meio'], [154, 'Confraternização', 'Jantar, música ao vivo e drinques']];
  const toca = t => { if (!v.src) { v.src = 'assets/filme-imersao.mp4'; v.controls = true; caixa.classList.add('tocou'); } const vai = () => { if (t !== undefined) v.currentTime = t; }; v.readyState ? vai() : v.addEventListener('loadedmetadata', vai, { once: true }); v.play().catch(() => {}); };
  $('trechos').append(...trechos.map(([t, nome, d]) => { const b = el('button', { type: 'button' }, el('b', { textContent: nome }), el('small', { textContent: d }), el('time', { textContent: `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}` })); b.onclick = () => { toca(t); if (caixa.getBoundingClientRect().top < 0) caixa.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }); }; return el('li', {}, b); }));
  $('ver-filme').onclick = () => { toca(); v.focus(); };
  v.addEventListener('timeupdate', () => { let k = -1; trechos.forEach(([t], i) => { if (v.currentTime >= t) k = i; }); [...$('trechos').children].forEach((l, i) => l.firstChild.toggleAttribute('aria-current', i === k)); });
  new IntersectionObserver(es => { const e = es.at(-1); if (!e.isIntersecting && !v.paused) v.pause(); }).observe(v); perto(caixa, () => { v.poster = 'assets/filme-imersao.jpg'; }); }
$('ev3d').onclick = () => open3D('auditorio');

/* ---------- pedido ---------- */
function fillLayouts() { const s = $('f-layout'), keep = s.value; s.replaceChildren(...LAYOUTS[$('f-sala').value].map(l => el('option', { value: l.id, textContent: `${l.name}, ${seatLabel(l)}` }))); if ([...s.options].some(o => o.value === keep)) s.value = keep; }
function brief() {
  const r = $('f-sala').value, n = +$('f-pessoas').value || 0, l = LAYOUTS[r].find(v => v.id === $('f-layout').value) || LAYOUTS[r][0], fits = LAYOUTS[r].filter(v => v.seats >= n), rn = $('f-sala').selectedOptions[0].textContent;
  $('cabe').textContent = !n ? 'Informe quantas pessoas vão participar.' : !cabe(r, n) ? `A plenária recebe até ${TETO.plenaria} pessoas. Para ${n}, escolha o auditório.` : l.label ? `O formato ${l.name} apoia a chegada. O Hub ajuda a combinar com a sala do evento.` : !l.seats ? `No formato ${l.name} o público fica em pé. O Hub confirma se ${n} pessoas cabem.` : l.seats >= n ? `${n} pessoas cabem no layout ${l.name}, que tem ${l.seats} lugares.` : fits.length ? `O layout ${l.name} tem ${l.seats} lugares. Para ${n} pessoas, use ${fits.map(v => v.name).join(', ')}.` : `Nenhum layout com cadeiras desta sala chega a ${n} lugares.${r === 'auditorio' ? ' Consulte o Hub.' : ' Veja o auditório.'}`;
  const d = $('f-data').value.split('-'), lines = ['Olá, quero fazer um evento no ALL IN HUB.', `Evento: ${$('f-tipo').value}`, `Sala: ${rn}, layout ${l.name}`, `Pessoas: ${n || 'a definir'}`, `Data: ${d.length === 3 ? `${d[2]}/${d[1]}/${d[0]}` : 'a definir'}`];
  if (r !== 'recepcao' && chosen.recepcao !== 'estar') lines.splice(3, 0, `Recepção: ${layoutOf('recepcao').name}`);
  if (extras.size) lines.push(`Quero o valor de: ${[...extras].join(' e ')}`);
  if ($('f-nome').value.trim()) lines.push(`Contato: ${$('f-nome').value.trim()}`); if ($('f-obs').value.trim()) lines.push(`Observações: ${$('f-obs').value.trim()}`);
  $('texto').textContent = lines.join('\n'); const w = $('wa'); if (w) w.href = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
}
if (CONTACT.whatsapp) $('links').append(el('a', { id: 'wa', className: 'alt', textContent: 'Enviar no WhatsApp', target: '_blank', rel: 'noopener' }));
if (CONTACT.whatsapp) $('onde').after(el('a', { href: `https://wa.me/${CONTACT.whatsapp}`, textContent: `WhatsApp ${CONTACT.whatsapp.replace(/^55(\d\d)(\d{5})(\d{4})$/, '($1) $2-$3')}`, target: '_blank', rel: 'noopener', style: 'color:#fff' }));
if (CONTACT.instagram) $('onde').after(el('a', { href: `https://www.instagram.com/${CONTACT.instagram}/`, textContent: `@${CONTACT.instagram} no Instagram`, target: '_blank', rel: 'noopener', style: 'color:#fff' }));
if (CONTACT.instagram && !CONTACT.whatsapp) $('links').append(el('a', { className: 'alt', href: `https://www.instagram.com/${CONTACT.instagram}/`, textContent: `Abrir Instagram do ${CONTACT.instagramNome}`, target: '_blank', rel: 'noopener' }));
if (CONTACT.email) $('onde').after(el('a', { href: `mailto:${CONTACT.email}`, textContent: CONTACT.email, style: 'color:#fff' }));
if (CONTACT.endereco) $('onde').replaceChildren(el('a', { href: CONTACT.mapa, textContent: `${CONTACT.endereco}, Manaus, Amazonas`, target: '_blank', rel: 'noopener', style: 'color:#fff' }));
// distâncias em linha reta a partir do Arena Mall
$('pontos').append(...PLACES.map(([name, note, d]) => { const b = el('button', { type: 'button' }, el('span', {}, el('b', { textContent: name }), el('small', { textContent: note })), el('span', { className: 'dist', textContent: d })); b.dataset.p = name; b.onclick = () => mapa(b.getAttribute('aria-pressed') === 'true' ? '' : name); return el('li', {}, b); }));
// Google Maps incorporado, sem chave: o Hub no satélite ou no mapa, ou o caminho a partir de um ponto de referência
let tipo = 'sat';
const mapa = de => {
  press($('pontos'), 'p', de); press($('mapa-op'), 'm', de ? '' : tipo);
  $('gmaps').src = de ? `https://www.google.com/maps?${new URLSearchParams({ saddr: `${de}, Manaus`, daddr: CONTACT.endereco + ', Manaus', hl: 'pt-BR', output: 'embed' })}`
    : `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1100!2d${CONTACT.lng}!3d${CONTACT.lat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s${encodeURIComponent(CONTACT.lugar)}!2sArena%20Mall!5e${tipo === 'sat' ? 1 : 0}!3m2!1spt-BR!2sbr`;
};
$('mapa-op').onclick = e => { const m = e.target.dataset.m; if (m) { tipo = m; mapa(''); } };
document.addEventListener('securitypolicyviolation', e => { if (/frame/.test(e.effectiveDirective)) { $('gmaps').hidden = $('mapa-op').hidden = true; $('sem-mapa').hidden = false; } }); mapa('');
$('ir-maps').href = `https://www.google.com/maps/dir/?api=1&destination=${CONTACT.lat},${CONTACT.lng}`; $('ir-waze').href = `https://waze.com/ul?ll=${CONTACT.lat},${CONTACT.lng}&navigate=yes`; $('ver-maps').href = CONTACT.mapa;
fillLayouts(); brief();
$('form').addEventListener('input', e => { if (e.target.id === 'f-sala') fillLayouts(); brief(); }); $('form').addEventListener('submit', e => e.preventDefault());
$('copiar').onclick = async () => { try { await navigator.clipboard.writeText($('texto').textContent); $('aviso').textContent = 'Pedido copiado. Agora é só colar na conversa com o Hub.'; } catch { getSelection().selectAllChildren($('texto')); $('aviso').textContent = 'Não deu para copiar sozinho. O texto está selecionado: copie pelo menu do aparelho.'; } };

const topo = () => $('topo').classList.toggle('solid', scrollY > innerHeight * 0.7); addEventListener('scroll', topo, { passive: true }); topo();

// marca no menu a seção que está na tela
{ const links = document.querySelectorAll('#menu a, #base a'), io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.toggleAttribute('data-on', a.hash === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50%' }); document.querySelectorAll('main > section').forEach(x => io.observe(x)); }

/* ---------- passeio 3D ---------- */
let tour = null, aberto = false, todos = false, here = 'recepcao', pending = null, back = null; // aberto: simulador no lugar das fotos
const NAV = [['recepcao', 'Recepção'], ['auditorio', 'Auditório'], ['plenaria', 'Plenária']];
const FREE = ['auditorio', 'plenaria'], VISTAS = ['recepcao', ...FREE];
// fotos de cada ambiente, com a legenda que aparece sobre elas
const PHOTOS = {
  recepcao: ['foto-recepcao-1.jpg', 'foto-recepcao-2.jpg', 'espaco-recepcao.jpg', 'espaco-cafe.jpg'].map((p, i) => [p, `${i < 3 ? 'Recepção' : 'Café'}, imagem do projeto`]),
  // primeiro as fotos abertas, que mostram a sala e o telão
  auditorio: [['club-4'], ['club-5'], ['summit-1', 1], ['club-6'], ['imersao-food-1', 1], ['summit-2', 1], ['summit-3', 1]].map(([f, e = 0]) => [`galeria-${f}.jpg`, EVENTS[e].title]).concat([1, 2].map(n => [`layout-meia-lua-${n}.jpg`, EVENTS[0].title])),
  plenaria: [['espaco-plenaria.jpg', 'Plenária, imagem do projeto']],
}; PHOTOS.cafe = PHOTOS.recepcao.slice(3);
const WALK = matchMedia('(pointer: coarse)').matches ? 'Arraste para olhar. Toque no chão ou use o controle para andar.' : 'Arraste para olhar. Clique no chão ou use W A S D para andar.';
const PASS = 'Para andar livre, escolha Auditório ou Plenária.';
const TITLES = { recepcao: 'Recepção', cafe: 'Café', auditorio: 'Auditório', plenaria: 'Plenária' }; // o resto do andar de cima é só passagem
$('ir').append(...NAV.map(([id, name]) => { const b = el('button', { type: 'button', textContent: name }); b.dataset.id = id; b.onclick = () => { tour.goTo(id); hint(); }; return b; }));
const btn = (text, on, pressed, label) => { const b = el('button', { type: 'button', textContent: text }); b.onclick = on; if (pressed !== undefined) b.setAttribute('aria-pressed', pressed); if (label) b.setAttribute('aria-label', label); return b; };
// o que a recepção monta para o público do evento
const naRecepcao = l => { const a = sim.on && arrange(l, sim.n); return a && a.nota ? (a.label ? `${a.label}. ` : '') + a.nota : l.use; };
function results(r) {
  const on = sim.on && r !== 'recepcao'; // a recepção recebe o público de qualquer evento: todas as arrumações ficam à mão, na quantidade certa
  const l = layoutOf(r), fit = on ? matches(r) : LAYOUTS[r], curta = todos || fit.length < 7 ? fit : [...new Set([l, ...fit])].slice(0, 4), out = [], fim = el('div', { className: 'fim' });
  if (fit.length) {
    const list = el('div', { className: 'lista' }); list.append(...curta.map(o => btn(o.name, () => { sim.auto = false; chosen[r] = o.id; arruma(r); if (r === 'recepcao' && tour.state().view === 'andar') tour.goTo('salao'); panel(); shot = 0; photo(); $('painel').querySelector('.lista [aria-pressed=true]').focus(); }, o.id === l.id)));
    out.push(el('h3', { textContent: on && l.seats ? `${l.name} para ${sim.n} pessoas` : r === 'recepcao' && sim.on ? `${l.name} para ${sim.n} pessoas` : `${l.name}, ${seatLabel(l)}` }), el('p', { textContent: r === 'recepcao' ? naRecepcao(l) : l.use + (on && l.seats ? ` Cabem até ${l.seats}.` : '') })); if (on && standing(l)) out.push(el('p', { className: 'nao', textContent: 'Público em pé. O Hub confirma a lotação.' })); out.push(fim, list); if (curta.length < fit.length) out.push(Object.assign(btn(`Mais ${fit.length - curta.length} formatos`, () => { todos = true; panel(); $('painel').querySelector('.lista button:nth-child(5)').focus(); }), { className: 'mais' }));
  } else {
    const other = FREE.find(o => o !== r && matches(o).length);
    out.push(el('p', { className: 'nao', textContent: other ? `${cabe(r, sim.n) ? '' : `A plenária recebe até ${TETO.plenaria} pessoas. `}Esse grupo fica melhor ${other === 'auditorio' ? 'no auditório' : 'na plenária'}.` : sim.n > 180 ? 'Sentadas, cabem até 180 pessoas no auditório. Fale com o Hub para pensar em outra solução.' : 'Nenhum formato desse tipo chega a esse número. Tente outro tipo de encontro.' }));
    if (other) out.push(btn(`Ver ${other === 'auditorio' ? 'no auditório' : 'na plenária'}`, () => { chosen[other] = matches(other)[0].id; arruma(other, true); tour.goTo(other); }));
    out.push(fim);
  }
  if (fit.length && FREE.includes(r)) fim.append(Object.assign(btn('Usar no meu pedido', () => toOrder(r)), { className: 'madeira' }));
  return out;
}
function layoutPanel(r) { simRes.replaceChildren(...results(r)); return [simBox, simRes]; }
// arrumação da recepção sem sair do auditório: a vista de cima mostra as duas juntas
const junto = el('div', { className: 'junto' });
function recepcaoJunto() {
  const l = layoutOf('recepcao'), list = el('div', { className: 'lista' });
  list.append(...LAYOUTS.recepcao.map(o => btn(o.name, () => { chosen.recepcao = o.id; arruma('recepcao'); if (tour.state().view !== 'cima') $('cima').click(); panel(); brief(); $('painel').querySelector('.junto [aria-pressed=true]').focus(); }, o.id === l.id)));
  junto.replaceChildren(el('h3', { textContent: 'E na recepção?' }), el('p', { textContent: naRecepcao(l) }), list); return junto;
}
function panel() {
  const p = $('painel'); $('hud').classList.toggle('simulando', aberto); $('simular').setAttribute('aria-expanded', aberto); $('simular').textContent = aberto ? 'Ver fotos' : 'Simular evento';
  if (!aberto) return p.replaceChildren();
  if (FREE.includes(here)) p.replaceChildren(...layoutPanel(here), ...(here === 'auditorio' ? [recepcaoJunto()] : []));
  else p.replaceChildren(el('h3', { textContent: 'Onde vai ser o evento?' }), el('div', { className: 'lista onde3d' }, btn('Auditório', () => tour.goTo('auditorio')), btn('Plenária', () => tour.goTo('plenaria'))), el('p', { className: 'data', textContent: 'Ou arrume a recepção para receber o público' }), ...layoutPanel('recepcao'));
}
function abrir(on) { aberto = on; todos = false; panel(); shot = 0; photo(); if (on && matchMedia('(pointer: fine)').matches && FREE.includes(here)) simQ.focus({ preventScroll: true }); }
$('simular').onclick = () => abrir(!aberto);
function onRoom(r) {
  if (r === 'rua') return; const chegou = r !== here; here = r; if (chegou && sim.on && LAYOUTS[r]) arruma(r); if (chegou && FREE.includes(r)) hint(WALK); $('hud').classList.toggle('livre', VISTAS.includes(r)); $('hud').classList.toggle('passagem', !FREE.includes(r));
  $('sala').textContent = TITLES[r] || 'Andar de cima'; $('ir').querySelectorAll('button').forEach(b => b.setAttribute('aria-current', b.dataset.id === r)); todos = false; if (chegou) shot = 0; panel(); photo();
}
// fotos do ambiente, em destaque ao lado do 3D
const menor = f => TOQUE && f.startsWith('galeria-') ? f.replace('.jpg', '-p.jpg') : f;
let shot = 0, minis = '';
const lista = () => aberto && LAYOUTS[here] ? layoutOf(here).photos : PHOTOS[here] || PHOTOS.recepcao;
function photo() {
  if ($('hud').hidden) return; // só baixa fotos com o passeio aberto
  const list = lista(), n = list.length, caixa = $('minis'); caixa.hidden = n < 2; $('foto').hidden = !n; if (!n) return; shot = (shot + n) % n; const [src, nome] = list[shot];
  $('foto-img').src = `assets/${menor(src)}`; $('foto-img').alt = $('foto-nome').textContent = nome || TITLES[here] || 'ALL IN HUB'; $('foto-n').textContent = n > 1 ? `${shot + 1} de ${n}` : ''; $('foto-ant').hidden = $('foto-prox').hidden = n < 2;
  if (minis !== (minis = list.map(p => p[0]).join())) caixa.replaceChildren(...list.map(([p, t], i) => { const b = btn('', () => { shot = i; photo(); }, false, `Foto ${i + 1}, ${t}`); b.append(el('img', { src: `assets/${menor(p)}`, alt: '', loading: 'lazy', decoding: 'async' })); return b; }));
  caixa.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === shot)); const a = caixa.children[shot]; if (a) caixa.scrollTo({ left: a.offsetLeft - caixa.clientWidth / 2 + a.offsetWidth / 2, behavior: reduced ? 'auto' : 'smooth' });
}
$('foto-ant').onclick = () => { shot--; photo(); }; $('foto-prox').onclick = () => { shot++; photo(); };
{ let x0 = null; const f = $('foto'); f.addEventListener('pointerdown', e => { x0 = e.clientX; }); f.addEventListener('pointerup', e => { const d = e.clientX - x0; if (x0 !== null && Math.abs(d) > 40 && lista().length > 1) { shot -= Math.sign(d); photo(); f.dataset.arrastou = 1; setTimeout(() => delete f.dataset.arrastou, 50); } x0 = null; }); }
// as fotos passam sozinhas até a pessoa mexer nelas
let mexeu = reduced; for (const t of ['pointerdown', 'focusin', 'keydown']) $('lado').addEventListener(t, () => { mexeu = true; });
setInterval(() => { if (!mexeu && !aberto && !document.hidden && !$('hud').hidden && !$('lado').matches(':hover')) { shot++; photo(); } }, 4500);
function zoom(on) { $('foto').classList.toggle('grande', on); $('foto-abrir').setAttribute('aria-label', on ? 'Reduzir foto' : 'Ampliar foto'); $('foto-fechar').hidden = !on; }
$('foto-abrir').onclick = () => { if (!$('foto').dataset.arrastou) zoom(!$('foto').classList.contains('grande')); }; $('foto-fechar').onclick = () => { zoom(false); $('foto-abrir').focus(); };
// visões da sala
const setas = [['auditorio', '← Auditório'], ['plenaria', 'Plenária ↑']].map(([id, t]) => { const b = el('button', { type: 'button', className: 'nome placa', textContent: t, hidden: true }); b.onclick = () => { tour.goTo(id); hint(); }; return b; }); $('hud').prepend(...setas);
function onPlacas(ps) { const w = $('cena').clientWidth, h = $('cena').clientHeight; ps.forEach((p, i) => { setas[i].hidden = !p; if (p) setas[i].style.translate = `${p[0] * w}px ${p[1] * h}px`; }); }
let nomeT; function onNome(n, e) { // etiqueta que segue o ponteiro; no toque, some sozinha
  const q = $('nome'), r = $('hud').getBoundingClientRect(); clearTimeout(nomeT); q.hidden = !n; if (!n) return;
  q.textContent = n; const w = q.offsetWidth / 2 + 8; q.style.left = Math.min(r.width - w, Math.max(w, e.clientX - r.left)) + 'px'; q.style.top = Math.max(48, e.clientY - r.top) + 'px'; if (e.pointerType === 'touch') nomeT = setTimeout(() => tour.nomear(), 2500);
}
const VHINT = { cima: matchMedia('(pointer: coarse)').matches ? 'Arraste para girar. Toque para ver o nome. Toque de novo para entrar.' : 'Passe o mouse para ver os nomes. Clique em uma sala para descer.' };
$('cima').onclick = () => { const v = tour.state().view === 'cima' ? 'andar' : 'cima'; $('veu').classList.add('on'); setTimeout(() => { tour.setView(v); hint(VHINT[v] || (FREE.includes(here) ? WALK : '')); setTimeout(() => $('veu').classList.remove('on'), 90); }, reduced ? 0 : 260); };
$('zoom').querySelectorAll('button').forEach(b => b.onclick = () => tour.zoomBy(+b.dataset.z));
$('giro').querySelectorAll('button').forEach(b => b.onclick = () => tour.turn(b.dataset.g * Math.PI / 6));
// parte da tela sem painéis, em frações: esquerda, topo, direita, base
function area() {
  const s = $('stage').getBoundingClientRect(), p = $('lado').getBoundingClientRect(), g = $('giro').getBoundingClientRect(), b = $('barra-3d').getBoundingClientRect(), side = s.width > s.height;
  const top = Math.max(side ? 0 : p.bottom, 64) + 12, low = (g.height ? g.top : b.top) - 12, right = side && p.width ? p.left - 16 : s.width - 14;
  return [14 / s.width, top / s.height, right / s.width, Math.max(low, top + 120) / s.height];
}
function onView(v) { const c = v === 'cima'; $('cima').setAttribute('aria-pressed', c); $('cima').textContent = c ? 'Voltar a andar' : 'Vista de cima'; $('hud').classList.toggle('vista', c); }
let hintT; function hint(text) { const d = $('dica'); clearTimeout(hintT); if (!text) { d.classList.add('off'); return; } d.textContent = text; d.classList.remove('off'); hintT = setTimeout(() => d.classList.add('off'), 4500); }
function open3D(place = 'recepcao', then) {
  if (!tour) { pending = [place, then]; pedir(); if (!failed) progress(3); scrollTo({ top: 0 }); $('cargatxt').textContent = failed ? 'Este navegador não abriu o 3D. As fotos e o pedido de evento continuam abaixo.' : 'Quase lá. Você entra assim que o prédio terminar de montar.'; return; }
  fechaDentro(); for (const r in chosen) arruma(r, true); // o 3D abre com os layouts escolhidos na página
  back = document.activeElement; const y = scrollY; body.dataset.y = y; const show = () => { $('hud').hidden = false; hint(FREE.includes(here) ? WALK : ''); zoom(false); abrir(false); $('cena').focus({ preventScroll: true }); then?.(); };
  if (place === 'recepcao' && !reduced) { scrollTo({ top: 0, behavior: 'instant' }); body.classList.add('passeio'); tour.enter(place, show); }
  else { $('veu').classList.add('on'); body.classList.add('passeio'); tour.enter(place, () => { show(); setTimeout(() => $('veu').classList.remove('on'), 250); }); }
}
function close3D() { $('hud').hidden = true; body.classList.remove('passeio'); acorda(); tour.leave(); scrollTo({ top: +body.dataset.y || 0, behavior: 'instant' }); back?.focus?.({ preventScroll: true }); }
$('tour-topo').onclick = () => open3D(); if (!TOQUE) for (const b of ['entrar', 'tour-topo', 's3d', 'ev3d', 'p3d']) $(b)?.addEventListener('pointerenter', () => pedir(), { once: true }); $('p3d').onclick = () => $('s3d').click(); $('sair').onclick = close3D; addEventListener('keydown', e => { if (e.key === 'Escape' && !$('hud').hidden) $('foto').classList.contains('grande') ? zoom(false) : close3D(); });
addEventListener('focusin', e => { if (!$('hud').hidden && !$('stage').contains(e.target)) $('sair').focus(); });

// controle de toque
{ const st = $('stick'), kn = st.firstElementChild; let id = null; const set = (x, y) => { tour.stick.x = x; tour.stick.y = y; kn.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
  const mv = e => { if (e.pointerId !== id) return; const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 45, y = (e.clientY - r.top - r.height / 2) / 45; const n = Math.max(1, Math.hypot(x, y)); set(x / n, y / n); };
  st.addEventListener('pointerdown', e => { id = e.pointerId; st.setPointerCapture(id); mv(e); hint(); }); st.addEventListener('pointermove', mv); for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, e => { if (e.pointerId === id) { id = null; set(0, 0); } }); }

let failed = false; const root = document.documentElement, progress = p => { if (pending) $('entrar').textContent = p < 100 ? `Abrindo o Hub, ${Math.round(p)}%` : 'Entrar no Hub'; $('barra').style.setProperty('--p', p + '%'); if (p >= 100) setTimeout(() => $('anel').classList.add('fim-c'), 500); };
if (root.classList.contains('intro')) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
// o voo para em cima do Hub, as boas-vindas aparecem e a página fica na fachada; no 3D só entra quem clicar
function chegar() { if (!root.classList.contains('intro')) return; setTimeout(chegou, 900); root.classList.add('chegou'); root.classList.remove('intro'); $('filme').pause(); setTimeout(() => root.classList.remove('chegou'), 1500); }
$('pular').onclick = chegar;
if (root.classList.contains('intro')) {
  const v = $('filme'); v.onended = () => { const q = v.getVideoPlaybackQuality?.(); try { if (q && q.totalVideoFrames > 60 && q.droppedVideoFrames / q.totalVideoFrames > 0.15) localStorage.setItem('filme-leve', 1); } catch {} chegar(); }; // perdeu muitos quadros: na próxima visita vem a versão leve
  const toca = () => { if (v.dataset.toca) return; v.dataset.toca = 1; root.classList.add('tocando'); v.play().catch(() => { v.dataset.parado = 1; }); }; v.readyState > 3 ? toca() : v.addEventListener('canplaythrough', () => { toca(); setTimeout(() => { for (const f of ['vendor/three.module.min.js', ...['perto', 'longe'].map(n => `assets/fachada-${n}${TOQUE ? '-p' : ''}.webp?v=1`), 'assets/fachada-ceu.webp?v=2', 'assets/fachada-dentro.webp?v=1', 'assets/fachada.bin?v=1']) fetch(f).catch(() => {}); }, 1000); }, { once: true });
  setTimeout(() => { if (!v.dataset.toca) chegar(); }, 6000); // rede muito lenta: abre a página sem o vídeo
  // sem vídeo, ou com ele travado, a página abre do mesmo jeito
  let t = -1; const vigia = setInterval(() => { if (!root.classList.contains('intro')) return clearInterval(vigia); if (v.dataset.parado || v.ended || v.error || (v.dataset.toca && v.currentTime === t && !document.hidden)) chegar(); if (v.dataset.toca) t = v.currentTime; }, 2500);
}
async function load() {
  try {
    await naFachada; // o vídeo tem a máquina só para ele; o prédio é montado depois
    if (!reduced && !navigator.connection?.saveData) await import('./fundo.js').then(m => m.criaFundo($('fundo'), $('stage'))).then(f => { window.fundo = f; }).catch(() => { root.classList.add('parada'); }); else root.classList.add('parada'); // sem o 3D, fica a foto
    $('carga').hidden = true; if (!TOQUE) setTimeout(() => { for (const m of ['tour', 'building']) document.head.append(el('link', { rel: 'modulepreload', href: import.meta.resolve(`./${m}.js`) })); }, 2500); await pedido; body.classList.add('montando'); // o telão da fachada espera enquanto o prédio é montado // o prédio inteiro só é montado quando a pessoa vai entrar: a página fica leve
    const r = await fetch('vendor/three.module.min.js'), total = 692000; let got = 0; const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; progress(Math.min(70, 4 + got / total * 66)); }
    const { createTour } = await import('./tour.js'); progress(82); await new Promise(f => setTimeout(f, 30));
    tour = await createTour($('cena'), { reduced, onPasso: k => progress(82 + k * 17), onRoom, onView, onNome, onPlacas, area, onBlocked: () => hint(PASS), onReady: () => { progress(100); body.classList.remove('montando'); body.classList.add('pronto'); $('cargatxt').textContent = ''; } });
    window.hub = tour;
    if (pending) { const [p, t] = pending; pending = null; open3D(p, t); }
  } catch (err) { failed = true; body.classList.remove('montando'); $('carga').hidden = false; $('entrar').textContent = 'Entrar no Hub'; $('anel').classList.add('fim-c'); console.error(err); $('barra').hidden = true; $('cargatxt').textContent = 'Este navegador não abriu o 3D. As fotos e o pedido de evento continuam abaixo.'; }
}
load();
