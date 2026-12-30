import { LAYOUTS, seatLabel } from './layouts.js';
import { EVENTS, FILMS, CONTACT, PLACES } from './data.js';

const $ = id => document.getElementById(id), body = document.body;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const press = (box, key, val) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === val));

/* ---------- espaços ---------- */
const SPACES = [
  ['auditorio', 'evento-imersao-club-2.jpg', 'Auditório', 'Para o público grande. Palco de madeira, telão de LED de ponta a ponta e até 180 lugares.', 'Entrar no auditório'],
  ['plenaria', 'espaco-plenaria.jpg', 'Plenária', 'Para decidir de perto. Quatro níveis curvos, com todo mundo vendo e sendo visto.', 'Entrar na plenária'],
  ['', 'espaco-recepcao.jpg', 'Recepção', 'O primeiro abraço do evento: balcão, plantas, madeira e luz quente. Também muda de layout.'],
  ['', 'espaco-cafe.jpg', 'Café', 'Bar e bancadas para o intervalo, onde muita conversa boa continua.'],
];
$('mosaico').append(...SPACES.map(([id, img, name, text, cta]) => {
  const box = el('div', {}, el('h3', { textContent: name }), el('p', { textContent: text }));
  if (id) { const b = el('button', { type: 'button', className: 'go', textContent: cta }); b.onclick = () => open3D(id); box.append(b); }
  return el('article', { className: id ? 'sala' : '' }, el('img', { src: `assets/${img}`, alt: `${name} do ALL IN HUB`, width: 1280, height: 720, loading: 'lazy' }), box);
}));

/* ---------- simulador, dentro do 3D ---------- */
const SALAS = { auditorio: 'Auditório', plenaria: 'Plenária', recepcao: 'Recepção' };
const chosen = { auditorio: 'escolar', plenaria: 'bancadas', recepcao: 'estar' };
const layoutOf = r => LAYOUTS[r].find(l => l.id === chosen[r]);
const TIPOS = [['', 'Qualquer encontro'], ['palestra', 'Palestra ou convenção'], ['treino', 'Treinamento ou curso'], ['reuniao', 'Reunião ou conselho'], ['dinamica', 'Dinâmica em grupo'], ['lancamento', 'Lançamento'], ['jantar', 'Jantar ou premiação'], ['coquetel', 'Coquetel']];
const sim = { on: false, n: 80, tipo: '', auto: true }; // on: a pessoa já mexeu, então a lista mostra só o que serve; auto: a sala acompanha a régua até alguém escolher um formato
const standing = l => !l.seats && !l.label;
const matches = r => LAYOUTS[r].filter(l => (!sim.tipo || l.tags.includes(sim.tipo)) && (l.seats >= sim.n || (standing(l) && (sim.tipo === 'coquetel' || !sim.tipo)))).sort((a, b) => (standing(a) - standing(b)) || a.seats - b.seats);
const MAX = 180, limite = i => { if (+i.value > MAX) i.value = MAX; }; // público máximo do Hub
$('f-pessoas').addEventListener('input', e => limite(e.target), true);
const simBox = el('div', { className: 'sim' }), simN = el('input', { type: 'range', min: 10, max: MAX, step: 5, value: sim.n, id: 'sim-n' }), simQ = el('input', { type: 'number', min: 1, max: MAX, inputMode: 'numeric', placeholder: '80' }), simOut = el('label', {}, el('span', { textContent: 'Quantas pessoas?' }), simQ), simT = el('select', {}, ...TIPOS.map(([v, t]) => el('option', { value: v, textContent: t }))), simRes = el('div', { className: 'res' });
simT.setAttribute('aria-label', 'Tipo de encontro'); simBox.append(simOut, simT, simN);
let simD = 0;
function simShow() { if (document.activeElement !== simQ) simQ.value = sim.on ? sim.n : ''; const v = Math.min(MAX, Math.max(10, sim.n)); simN.value = v; simN.setAttribute('aria-valuetext', `${sim.n} pessoas`); simN.style.setProperty('--v', (v - 10) / (MAX - 10) * 100 + '%'); }
function simulate() {
  sim.on = true; sim.tipo = simT.value; simShow(); const r = here, list = matches(r);
  if (list.length && list[0].id !== chosen[r] && (sim.auto || !list.some(l => l.id === chosen[r]))) { sim.auto = true; chosen[r] = list[0].id; clearTimeout(simD); simD = setTimeout(() => { tour.setLayout(r, chosen[r]); shot = 0; photo(); }, 160); }
  simRes.replaceChildren(...results(r));
}
simN.setAttribute('aria-label', 'Régua do número de pessoas'); simN.oninput = () => { sim.n = +simN.value; simulate(); }; simT.onchange = simulate; simShow();
simQ.oninput = () => { limite(simQ); const n = Math.floor(+simQ.value); if (n > 0) { sim.n = n; simulate(); } }; simQ.onblur = simShow;
function toOrder(r) {
  close3D(); $('f-sala').value = r; fillLayouts(); $('f-layout').value = chosen[r]; if (sim.on) $('f-pessoas').value = sim.n; if (sim.tipo) $('f-tipo').value = simT.selectedOptions[0].textContent; brief();
  $('pedido').scrollIntoView({ behavior: 'instant' }); $('f-data').focus({ preventScroll: true });
}
const openSim = () => open3D('auditorio', () => { if (matchMedia('(pointer: fine)').matches) simQ.focus({ preventScroll: true }); });
$('s3d').onclick = $('sim-hero').onclick = openSim;

/* ---------- eventos ---------- */
let parado = reduced, film = 0; const cine = $('cine');
function showFilm(i) { film = i; const f = FILMS[i]; cine.poster = f.poster; cine.src = f.src; cine.setAttribute('aria-label', `Cenas do evento ${f.name}`); press($('cine-op'), 'i', String(i)); if (!parado && cine.dataset.on) cine.play().catch(() => {}); }
$('cine-op').append(...FILMS.map((f, i) => { const b = el('button', { type: 'button', textContent: f.name }); b.dataset.i = i; b.onclick = () => { cine.dataset.on = 1; showFilm(i); }; return b; })); showFilm(0);
new IntersectionObserver(([e]) => { if (e.isIntersecting) { cine.dataset.on = 1; if (!parado) cine.play().catch(() => {}); } else { delete cine.dataset.on; cine.pause(); } }, { threshold: 0.25 }).observe(cine);
const decks = [];
$('cartoes').append(...EVENTS.map(e => {
  const all = [e.photo, ...(e.more || [])], imgs = all.map((src, i) => el('img', { src, alt: i ? '' : `${e.title}, ${e.date}`, loading: 'lazy', className: i ? '' : 'on' })), n = el('span', { textContent: `1 de ${all.length}` }), art = el('div', { className: 'arte' }, ...imgs); let k = 0;
  const go = d => { imgs[k].classList.remove('on'); imgs[k].alt = ''; k = (k + d + all.length) % all.length; imgs[k].classList.add('on'); imgs[k].alt = `${e.title}, foto ${k + 1}`; n.textContent = `${k + 1} de ${all.length}`; }, deck = { go, hold: false };
  const b = (t, d, l) => { const x = el('button', { type: 'button', textContent: t }); x.setAttribute('aria-label', `${l} de ${e.title}`); x.onclick = () => { deck.hold = true; go(d); }; return x; };
  art.append(el('div', { className: 'fotos' }, b('←', -1, 'Foto anterior'), n, b('→', 1, 'Próxima foto'))); new IntersectionObserver(([v]) => { deck.seen = v.isIntersecting; }).observe(art); decks.push(deck);
  return el('article', {}, art, el('span', { className: 'data', textContent: e.date }), el('h3', { textContent: e.title }), el('p', { textContent: e.text }));
}));
let turnD = 0; setInterval(() => { if (parado || document.hidden || body.classList.contains('passeio')) return; const d = decks[turnD++ % decks.length]; if (d.seen && !d.hold) d.go(1); }, 1700);
const pausa = () => { $('pausa').setAttribute('aria-pressed', parado); $('pausa').textContent = parado ? 'Passar imagens' : 'Pausar imagens'; };
$('pausa').onclick = () => { parado = !parado; decks.forEach(d => d.hold = false); pausa(); if (parado) cine.pause(); else cine.play().catch(() => {}); }; pausa();
$('ev3d').onclick = () => open3D('eventos', () => { tab = 'eventos'; panel(); photo(); });

/* ---------- pedido ---------- */
function fillLayouts() { const s = $('f-layout'), keep = s.value; s.replaceChildren(...LAYOUTS[$('f-sala').value].map(l => el('option', { value: l.id, textContent: `${l.name}, ${seatLabel(l)}` }))); if ([...s.options].some(o => o.value === keep)) s.value = keep; }
function brief() {
  const r = $('f-sala').value, n = +$('f-pessoas').value || 0, l = LAYOUTS[r].find(v => v.id === $('f-layout').value) || LAYOUTS[r][0], fits = LAYOUTS[r].filter(v => v.seats >= n), rn = $('f-sala').selectedOptions[0].textContent;
  $('cabe').textContent = !n ? 'Informe quantas pessoas vão participar.' : l.label ? `O formato ${l.name} apoia a chegada. O Hub ajuda a combinar com a sala do evento.` : !l.seats ? `No formato ${l.name} o público fica em pé. O Hub confirma se ${n} pessoas cabem.` : l.seats >= n ? `${n} pessoas cabem no layout ${l.name}, que tem ${l.seats} lugares.` : fits.length ? `O layout ${l.name} tem ${l.seats} lugares. Para ${n} pessoas, use ${fits.map(v => v.name).join(', ')}.` : `Nenhum layout com cadeiras desta sala chega a ${n} lugares.${r === 'auditorio' ? ' Consulte o Hub.' : ' Veja o auditório.'}`;
  const d = $('f-data').value.split('-'), lines = ['Olá, quero fazer um evento no ALL IN HUB.', `Evento: ${$('f-tipo').value}`, `Sala: ${rn}, layout ${l.name}`, `Pessoas: ${n || 'a definir'}`, `Data: ${d.length === 3 ? `${d[2]}/${d[1]}/${d[0]}` : 'a definir'}`];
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
$('pontos').append(...PLACES.map(([name, note, d]) => el('li', {}, el('span', {}, el('b', { textContent: name }), el('small', { textContent: note })), el('span', { className: 'dist', textContent: d }))));
$('ir-maps').href = `https://www.google.com/maps/dir/?api=1&destination=${CONTACT.lat},${CONTACT.lng}`; $('ir-waze').href = `https://waze.com/ul?ll=${CONTACT.lat},${CONTACT.lng}&navigate=yes`; $('ver-maps').href = CONTACT.mapa;
fillLayouts(); brief();
$('form').addEventListener('input', e => { if (e.target.id === 'f-sala') fillLayouts(); brief(); }); $('form').addEventListener('submit', e => e.preventDefault());
$('copiar').onclick = async () => { try { await navigator.clipboard.writeText($('texto').textContent); $('aviso').textContent = 'Pedido copiado. Agora é só colar na conversa com o Hub.'; } catch { getSelection().selectAllChildren($('texto')); $('aviso').textContent = 'Não deu para copiar sozinho. O texto está selecionado: copie pelo menu do aparelho.'; } };

const topo = () => $('topo').classList.toggle('solid', scrollY > innerHeight * 0.7); addEventListener('scroll', topo, { passive: true }); topo();

// marca no menu a seção que está na tela
{ const links = document.querySelectorAll('#menu a, #base a'), io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.toggleAttribute('data-on', a.hash === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50%' }); document.querySelectorAll('main > section').forEach(x => io.observe(x)); }

/* ---------- passeio 3D ---------- */
let tour = null, tab = 'eventos', here = 'recepcao', ev = 0, pending = null, raf = 0, back = null;
const NAV = [['recepcao', 'Recepção'], ['auditorio', 'Auditório'], ['plenaria', 'Plenária']];
const FREE = ['auditorio', 'plenaria'], VISTAS = ['recepcao', ...FREE];
const PHOTOS = {
  recepcao: ['foto-recepcao-1.jpg', 'foto-recepcao-2.jpg', 'espaco-recepcao.jpg'], cafe: ['espaco-cafe.jpg'],
  auditorio: ['evento-imersao-club-4.jpg', 'evento-imersao-club-3.jpg', 'evento-imersao-club-2.jpg', 'evento-food-summit-2.jpg'], plenaria: ['foto-plenaria.jpg', 'espaco-plenaria.jpg'],
};
const WALK = matchMedia('(pointer: coarse)').matches ? 'Arraste para olhar. Toque no chão ou use o controle para andar.' : 'Arraste para olhar. Clique no chão ou use W A S D para andar.';
const PASS = 'Aqui é só passagem. Escolha auditório ou plenária para andar livre.';
const TITLES = { recepcao: 'Recepção', cafe: 'Café', auditorio: 'Auditório', plenaria: 'Plenária' }; // o resto do andar de cima é só passagem
$('ir').append(...NAV.map(([id, name]) => { const b = el('button', { type: 'button', textContent: name }); b.dataset.id = id; b.onclick = () => { tour.goTo(id); hint(); }; return b; }));
const btn = (text, on, pressed, label) => { const b = el('button', { type: 'button', textContent: text }); b.onclick = on; if (pressed !== undefined) b.setAttribute('aria-pressed', pressed); if (label) b.setAttribute('aria-label', label); return b; };
function results(r) {
  const l = layoutOf(r), fit = sim.on ? matches(r) : LAYOUTS[r], out = [], fim = el('div', { className: 'fim' });
  if (fit.length) {
    const list = el('div', { className: 'lista' }); list.append(...fit.map(o => btn(o.name, () => { sim.auto = false; chosen[r] = o.id; tour.setLayout(r, o.id); if (r === 'recepcao' && tour.state().view === 'andar') tour.goTo('salao'); panel(); shot = 0; photo(); $('painel').querySelector('.lista [aria-pressed=true]').focus(); }, o.id === l.id)));
    out.push(el('h3', { textContent: `${l.name}, ${seatLabel(l)}` }), el('p', { textContent: l.use })); if (sim.on && standing(l)) out.push(el('p', { className: 'nao', textContent: 'Público em pé. O Hub confirma a lotação.' })); out.push(fim, list);
  } else {
    const other = FREE.find(o => o !== r && matches(o).length);
    out.push(el('p', { className: 'nao', textContent: other ? `Esse grupo fica melhor ${other === 'auditorio' ? 'no auditório' : 'na plenária'}.` : sim.n > 180 ? 'Sentadas, cabem até 180 pessoas no auditório. Fale com o Hub para pensar em outra solução.' : 'Nenhum formato desse tipo chega a esse número. Tente outro tipo de encontro.' }));
    if (other) out.push(btn(`Ver ${other === 'auditorio' ? 'no auditório' : 'na plenária'}`, () => { chosen[other] = matches(other)[0].id; tour.setLayout(other, chosen[other], true); tab = 'layouts'; tour.goTo(other); }));
    out.push(fim);
  }
  if (fit.length && FREE.includes(r)) fim.append(Object.assign(btn('Usar no meu pedido', () => toOrder(r)), { className: 'madeira' })); if (sim.on) fim.append(btn('Ver todos', () => { sim.on = false; sim.tipo = simT.value = ''; simShow(); panel(); }, undefined, 'Ver todos os formatos'));
  return out;
}
function layoutPanel(r) { simRes.replaceChildren(...results(r)); return FREE.includes(r) ? [simBox, simRes] : [simRes]; }
function panel() {
  const p = $('painel');
  if (here === 'recepcao') p.replaceChildren(el('h3', { textContent: 'Bem-vindos ao Hub' }), el('p', { textContent: 'O auditório fica à esquerda e a plenária no andar de cima.' }), el('div', { className: 'lista ir2' }, btn('Entrar no auditório', () => tour.goTo('auditorio')), btn('Subir à plenária', () => tour.goTo('plenaria'))), Object.assign(btn('Simular meu evento', () => tour.goTo('auditorio')), { className: 'madeira' }), ...layoutPanel('recepcao'));
  else if (here === 'auditorio') p.replaceChildren(...layoutPanel('auditorio'));
  else if (here === 'plenaria') {
    const tabs = el('div', { className: 'abas' }, btn('Eventos', () => { tab = 'eventos'; panel(); photo(); tour.goTo('eventos'); }, tab === 'eventos'), btn('Layouts', () => { tab = 'layouts'; panel(); photo(); tour.goTo('plenaria'); }, tab === 'layouts'));
    const e = EVENTS[ev]; p.replaceChildren(tabs, ...(tab === 'layouts' ? layoutPanel('plenaria') : [el('p', { className: 'data', textContent: e.date }), el('h3', { textContent: e.title }), el('p', { textContent: e.text }), el('div', { className: 'pn' }, btn('←', () => tour.setEvent(ev - 1), undefined, 'Evento anterior'), btn('→', () => tour.setEvent(ev + 1), undefined, 'Próximo evento'))]));
  } else p.replaceChildren();
}
function onRoom(r) { if (r === 'rua') return; if (FREE.includes(r) && !FREE.includes(here)) hint(WALK); here = r; $('hud').classList.toggle('livre', VISTAS.includes(r)); $('hud').classList.toggle('passagem', !FREE.includes(r)); shot = 0; photo(); $('sala').textContent = TITLES[r] || 'Andar de cima'; $('ir').querySelectorAll('button').forEach(b => { b.setAttribute('aria-current', b.dataset.id === r); if (b.dataset.id === r) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }); panel(); }
// foto do ambiente, sempre ao lado do 3D
let shot = 0;
function photo() {
  const own = LAYOUTS[here] ? layoutOf(here).photos : [], list = [...own, ...(PHOTOS[here] || PHOTOS.recepcao).filter(p => !own.some(o => o[0] === p)).map(p => [p, ''])], n = list.length, name = TITLES[here] || 'Recepção'; shot = (shot + n) % n;
  $('foto').hidden = here === 'plenaria' && tab === 'eventos'; // as fotos já estão nas telas
  $('foto-img').src = `assets/${list[shot][0]}`; $('foto-img').alt = list[shot][1] || `${name} do ALL IN HUB`; $('foto-nome').textContent = n > 1 ? `Foto ${shot + 1} de ${n}` : 'Foto do ambiente';
  $('foto-ant').hidden = $('foto-prox').hidden = n < 2;
}
$('foto-ant').onclick = () => { shot--; photo(); }; $('foto-prox').onclick = () => { shot++; photo(); };
function zoom(on) { $('foto').classList.toggle('grande', on); $('foto-abrir').setAttribute('aria-label', on ? 'Reduzir foto' : 'Ampliar foto'); $('foto-fechar').hidden = !on; }
$('foto-abrir').onclick = () => zoom(!$('foto').classList.contains('grande')); $('foto-fechar').onclick = () => { zoom(false); $('foto-abrir').focus(); };
// visões da sala
let nomeT; function onNome(n, e) { // etiqueta que segue o ponteiro; no toque, some sozinha
  const q = $('nome'), r = $('hud').getBoundingClientRect(); clearTimeout(nomeT); q.hidden = !n; if (!n) return;
  q.textContent = n; const w = q.offsetWidth / 2 + 8; q.style.left = Math.min(r.width - w, Math.max(w, e.clientX - r.left)) + 'px'; q.style.top = Math.max(48, e.clientY - r.top) + 'px'; if (e.pointerType === 'touch') nomeT = setTimeout(() => tour.nomear(), 2500);
}
const VHINT = { cima: matchMedia('(pointer: coarse)').matches ? 'Arraste para girar. Toque para ver o nome. Toque de novo para entrar.' : 'Passe o mouse para ver os nomes. Clique em uma sala para descer.' };
$('visao').querySelectorAll('button').forEach(b => b.onclick = () => { const v = b.dataset.v; if (v === tour.state().view) return; $('veu').classList.add('on'); setTimeout(() => { tour.setView(v); hint(VHINT[v] || (FREE.includes(here) ? WALK : PASS)); setTimeout(() => $('veu').classList.remove('on'), 90); }, reduced ? 0 : 260); });
$('giro').querySelectorAll('button').forEach(b => b.onclick = () => tour.turn(b.dataset.g * Math.PI / 6));
// parte da tela sem painéis, em frações: esquerda, topo, direita, base
function area() {
  const s = $('stage').getBoundingClientRect(), p = $('painel').getBoundingClientRect(), v = $('visao').getBoundingClientRect(), g = $('giro').getBoundingClientRect(), f = $('foto').getBoundingClientRect(), tall = s.height > s.width, side = !tall && p.width && p.left > s.width * 0.5;
  const top = Math.max(side || !p.width ? 0 : p.bottom, tall && f.top < s.height / 2 ? f.bottom : 0, v.top < s.height / 2 ? v.bottom : 0, 64) + 12, low = Math.min(g.top, side || f.top < s.height / 2 ? 1e5 : f.top) - 12, right = side ? p.left - 16 : s.width - 14;
  return [14 / s.width, top / s.height, right / s.width, Math.max(low, top + 120) / s.height];
}
function onView(v) { press($('visao'), 'v', v); $('hud').classList.toggle('vista', v !== 'andar'); }
let hintT; function hint(text) { const d = $('dica'); clearTimeout(hintT); if (!text) { d.classList.add('off'); return; } d.textContent = text; d.classList.remove('off'); hintT = setTimeout(() => d.classList.add('off'), 7000); }
function open3D(place = 'recepcao', then) {
  if (!tour) { pending = [place, then]; scrollTo({ top: 0 }); $('cargatxt').textContent = failed ? 'Este navegador não abriu o 3D. As fotos e o pedido de evento continuam abaixo.' : 'Quase lá. Você entra assim que o prédio terminar de montar.'; return; }
  for (const r in chosen) tour.setLayout(r, chosen[r], true); // o 3D abre com os layouts escolhidos na página
  back = document.activeElement; const y = scrollY; body.dataset.y = y; const show = () => { $('hud').hidden = false; hint(FREE.includes(here) ? WALK : PASS); zoom(false); $('sair').focus({ preventScroll: true }); cancelAnimationFrame(raf); map(); then?.(); };
  if (place === 'recepcao' && !reduced) { scrollTo({ top: 0, behavior: 'instant' }); body.classList.add('passeio'); tour.enter(place, show); }
  else { $('veu').classList.add('on'); body.classList.add('passeio'); tour.enter(place, () => { show(); setTimeout(() => $('veu').classList.remove('on'), 250); }); }
}
function close3D() { $('hud').hidden = true; body.classList.remove('passeio'); cancelAnimationFrame(raf); tour.leave(); scrollTo({ top: +body.dataset.y || 0, behavior: 'instant' }); back?.focus?.({ preventScroll: true }); }
$('tour-topo').onclick = () => open3D(); $('sair').onclick = close3D; addEventListener('keydown', e => { if (e.key === 'Escape' && !$('hud').hidden) $('foto').classList.contains('grande') ? zoom(false) : close3D(); });
addEventListener('focusin', e => { if (!$('hud').hidden && !$('stage').contains(e.target)) $('sair').focus(); });

// mapa do andar
function map() {
  raf = requestAnimationFrame(map); const c = $('mapa'); if (!c.offsetWidth) return; const g = c.getContext('2d'), s = tour.state(), k = 18.6, ox = 15, oy = 12, lv = s.lv === 's' ? (s.x > 14.8 ? 0 : 1) : s.lv; g.clearRect(0, 0, 430, 300);
  // a rua fica à direita do mapa
  g.fillStyle = 'rgba(103,196,101,.35)'; const st = tour.stair; g.fillRect(ox + st.x0 * k, oy + st.z0 * k, (st.x1 - st.x0) * k, (st.z1 - st.z0) * k); g.fillStyle = 'rgba(255,255,255,.85)';
  for (const [a, b, d, e, stair] of tour.walls[lv]) if (!stair) g.fillRect(ox + a * k, oy + b * k, Math.max(3, (d - a) * k), Math.max(3, (e - b) * k));
  g.save(); g.translate(ox + s.x * k, oy + s.z * k); g.rotate(Math.PI / 2 - s.yaw); g.fillStyle = '#67c465'; g.beginPath(); g.moveTo(17, 0); g.lineTo(-10, 10); g.lineTo(-5, 0); g.lineTo(-10, -10); g.fill(); g.restore();
}
// controle de toque
{ const st = $('stick'), kn = st.firstElementChild; let id = null; const set = (x, y) => { tour.stick.x = x; tour.stick.y = y; kn.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
  const mv = e => { if (e.pointerId !== id) return; const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 45, y = (e.clientY - r.top - r.height / 2) / 45; const n = Math.max(1, Math.hypot(x, y)); set(x / n, y / n); };
  st.addEventListener('pointerdown', e => { id = e.pointerId; st.setPointerCapture(id); mv(e); hint(); }); st.addEventListener('pointermove', mv); for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, e => { if (e.pointerId === id) { id = null; set(0, 0); } }); }

let failed = false; const root = document.documentElement, progress = p => { $('barra').style.setProperty('--p', p + '%'); $('ab-anel').style.strokeDasharray = `${p} 100`; if (p >= 100) setTimeout(() => $('anel').classList.add('fim-c'), 500); };
if (root.classList.contains('intro')) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
// o voo para em cima do Hub, as boas-vindas aparecem e o mesmo quadro vira 3D e entra pela porta
let boas = 0;
function chegar() { if (!root.classList.contains('intro')) return; root.classList.add('chegou', 'entrando'); root.classList.remove('intro'); $('filme').pause(); boas = performance.now() + (reduced ? 1200 : 1100); entrar(); }
function entrar() {
  if (!root.classList.contains('entrando')) return; if (failed) return ficar(); const falta = boas - performance.now(); if (!tour || falta > 0) return void setTimeout(entrar, Math.max(120, tour ? falta : 0));
  open3D('recepcao', () => root.classList.remove('entrando', 'chegou'));
}
function ficar() { root.classList.remove('entrando', 'chegou'); }
$('pular').onclick = () => { if (body.classList.contains('passeio')) close3D(); else { $('filme').pause(); root.classList.remove('intro'); } ficar(); };
if (root.classList.contains('intro')) {
  const v = $('filme'); v.onended = chegar; v.onerror = chegar;
  // sem vídeo, ou com ele travado, a página abre do mesmo jeito
  let t = -1; const vigia = setInterval(() => { if (!root.classList.contains('intro')) return clearInterval(vigia); if (v.dataset.parado || v.ended || v.error || (v.currentTime === t && !document.hidden)) chegar(); t = v.currentTime; }, 1500);
}
async function load() {
  try {
    const r = await fetch('vendor/three.module.min.js'), total = 692000; let got = 0; const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; progress(Math.min(70, 4 + got / total * 66)); }
    const { createTour } = await import('./tour.js'); progress(82); await new Promise(f => setTimeout(f, 30));
    tour = await createTour($('cena'), { events: EVENTS, reduced, onRoom, onView, onNome, area, onBlocked: () => hint(PASS), onEvent: i => { ev = i; if (here === 'plenaria') panel(); }, onReady: () => { progress(100); body.classList.add('pronto'); $('cargatxt').textContent = ''; } });
    window.hub = tour;
    if (pending) { const [p, t] = pending; pending = null; open3D(p, t); }
  } catch (err) { failed = true; $('anel').classList.add('fim-c'); console.error(err); $('barra').hidden = true; $('cargatxt').textContent = 'Este navegador não abriu o 3D. As fotos e o pedido de evento continuam abaixo.'; }
}
load();
