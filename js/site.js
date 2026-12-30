import { LAYOUTS, planSVG, seatLabel } from './layouts.js';
import { EVENTS, CONTACT, PLACES } from './data.js';

const $ = id => document.getElementById(id), body = document.body;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const press = (box, key, val) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === val));

/* ---------- espaços ---------- */
const SPACES = [
  ['auditorio', 'espaco-auditorio.jpg', 'Auditório', 'Um ambiente preparado para grandes apresentações, com palco de madeira e telão de LED de ponta a ponta.', 'Andar pelo auditório em 3D'],
  ['plenaria', 'espaco-plenaria.jpg', 'Plenária', 'Quatro níveis curvos voltados para as telas, com 40 lugares nas bancadas.', 'Andar pela plenária em 3D'],
  ['estudio', 'foto-estudio-2.jpg', 'Estúdio de podcast', 'Mesa de gravação, estar e iluminação prontos para o seu programa.', 'Andar pelo estúdio em 3D'],
  ['', 'espaco-recepcao.jpg', 'Recepção', 'Balcão, estar e parede de madeira logo na entrada, para credenciar e receber.'],
  ['', 'espaco-cafe.jpg', 'Café', 'Bar, mesa comunitária e bancadas para intervalo e networking.'],
  ['', 'espaco-coworking.jpg', 'Coworking', 'Mesas compartilhadas com vista para a rua e painéis acústicos.'],
  ['', 'espaco-sala.jpg', 'Escritórios', 'Salas privativas envidraçadas, com estante iluminada e mesa para receber clientes.'],
  ['', 'espaco-reuniao.jpg', 'Sala de reunião', 'Mesa oval, tela e divisória de vidro, ao lado do estúdio de podcast.'],
];
$('mosaico').append(...SPACES.map(([id, img, name, text, cta]) => {
  const box = el('div', {}, el('h3', { textContent: name }), el('p', { textContent: text }));
  if (id) { const b = el('button', { type: 'button', textContent: cta }); b.onclick = () => open3D(id); box.append(b); }
  return el('article', {}, el('img', { src: `assets/${img}`, alt: `${name} do ALL IN HUB`, width: 1280, height: 690, loading: 'lazy' }), box);
}));

/* ---------- layouts ---------- */
const chosen = { auditorio: 'escolar', plenaria: 'bancadas' }; let room = 'auditorio';
const layoutOf = (r = room) => LAYOUTS[r].find(l => l.id === chosen[r]);
function drawLayout() {
  const l = layoutOf(); $('planta').innerHTML = planSVG(room, l); $('lnome').textContent = l.name; $('lnum').textContent = seatLabel(l); $('luso').textContent = l.use;
  $('lops').replaceChildren(...LAYOUTS[room].map(o => { const b = el('button', { type: 'button', textContent: o.name }); b.setAttribute('aria-pressed', o.id === l.id); b.dataset.id = o.id; b.onclick = () => { chosen[room] = o.id; drawLayout(); $('lops').querySelector(`[data-id=${o.id}]`).focus(); }; return b; }));
  press(document.querySelector('.troca'), 'room', room);
}
document.querySelectorAll('.troca button').forEach(b => b.onclick = () => { room = b.dataset.room; drawLayout(); });
$('l3d').onclick = () => open3D(room, () => tour.setLayout(room, chosen[room]));
drawLayout();

/* ---------- eventos ---------- */
$('trilho').append(...EVENTS.map(e => {
  const art = el('div', { className: 'arte' + (e.photo ? '' : ` tom ${e.tone}`) }, el('img', { src: e.photo || 'assets/simbolo.png', alt: e.photo ? `${e.title}, ${e.date}` : '', loading: 'lazy' }));
  if (e.more) {
    const all = [e.photo, ...e.more], img = art.firstChild, n = el('span', { textContent: `1 de ${all.length}` }); let k = 0; n.setAttribute('aria-live', 'polite');
    const go = d => { k = (k + d + all.length) % all.length; img.src = all[k]; img.alt = `${e.title}, foto ${k + 1}`; n.textContent = `${k + 1} de ${all.length}`; };
    const b = (t, d, l) => { const x = el('button', { type: 'button', textContent: t }); x.setAttribute('aria-label', `${l} de ${e.title}`); x.onclick = () => go(d); return x; };
    art.append(el('div', { className: 'fotos' }, b('←', -1, 'Foto anterior'), n, b('→', 1, 'Próxima foto')));
  }
  return el('article', { className: e.wide ? 'wide' : '' }, art, el('span', { className: 'data', textContent: e.date }), el('h3', { textContent: e.title }), el('p', { textContent: e.text }));
}));
const slide = d => $('trilho').scrollBy({ left: d * 340, behavior: reduced ? 'auto' : 'smooth' });
$('ant').onclick = () => slide(-1); $('prox').onclick = () => slide(1);
$('trilho').onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); slide(e.key === 'ArrowRight' ? 1 : -1); } };
$('ev3d').onclick = () => open3D('eventos', () => { tab = 'eventos'; panel(); });

/* ---------- pedido ---------- */
function fillLayouts() { const s = $('f-layout'), keep = s.value; s.replaceChildren(...LAYOUTS[$('f-sala').value].map(l => el('option', { value: l.id, textContent: `${l.name}, ${seatLabel(l)}` }))); if ([...s.options].some(o => o.value === keep)) s.value = keep; }
function brief() {
  const r = $('f-sala').value, n = +$('f-pessoas').value || 0, l = LAYOUTS[r].find(v => v.id === $('f-layout').value) || LAYOUTS[r][0], fits = LAYOUTS[r].filter(v => v.seats >= n), rn = $('f-sala').selectedOptions[0].textContent;
  $('cabe').textContent = !n ? 'Informe quantas pessoas vão participar.' : !l.seats ? `No coquetel o público fica em pé. O Hub confirma se ${n} pessoas cabem.` : l.seats >= n ? `${n} pessoas cabem no layout ${l.name}, que tem ${l.seats} lugares.` : fits.length ? `O layout ${l.name} tem ${l.seats} lugares. Para ${n} pessoas, use ${fits.map(v => v.name).join(', ')}.` : `Nenhum layout com cadeiras da ${rn === 'Auditório' ? 'sala' : 'plenária'} chega a ${n} lugares.${r === 'plenaria' ? ' Veja o auditório.' : ' Consulte o Hub.'}`;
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
$('pontos').append(...PLACES.map(([name, note, d, x, y], i) => { const m = el('span', { className: 'pt', textContent: i + 1 }); m.setAttribute('aria-hidden', 'true'); if (x !== null) { m.style.left = x + '%'; m.style.top = y + '%'; $('mapa-rua').append(m); }
  const li = el('li', {}, el('span', { className: 'n', textContent: x === null ? '' : i + 1 }), el('span', {}, el('b', { textContent: name }), el('small', { textContent: note })), el('span', { className: 'dist', textContent: d })); li.onpointerenter = () => m.classList.add('on'); li.onpointerleave = () => m.classList.remove('on'); return li; }));
$('ir-maps').href = `https://www.google.com/maps/dir/?api=1&destination=${CONTACT.lat},${CONTACT.lng}`; $('ir-waze').href = `https://waze.com/ul?ll=${CONTACT.lat},${CONTACT.lng}&navigate=yes`; $('ver-maps').href = CONTACT.mapa;
fillLayouts(); brief();
$('form').addEventListener('input', e => { if (e.target.id === 'f-sala') fillLayouts(); brief(); }); $('form').addEventListener('submit', e => e.preventDefault());
$('copiar').onclick = async () => { try { await navigator.clipboard.writeText($('texto').textContent); $('aviso').textContent = 'Pedido copiado. Agora é só colar na conversa com o Hub.'; } catch { getSelection().selectAllChildren($('texto')); $('aviso').textContent = 'Não deu para copiar sozinho. O texto está selecionado: copie pelo menu do aparelho.'; } };

const topo = () => $('topo').classList.toggle('solid', scrollY > innerHeight * 0.7); addEventListener('scroll', topo, { passive: true }); topo();

/* ---------- passeio 3D ---------- */
let tour = null, tab = 'eventos', here = 'recepcao', ev = 0, pending = null, raf = 0, back = null;
const NAV = [['recepcao', 'Recepção'], ['auditorio', 'Auditório'], ['plenaria', 'Plenária'], ['estudio', 'Estúdio']];
const FREE = ['auditorio', 'plenaria', 'estudio'];
const PHOTOS = {
  recepcao: ['foto-recepcao-1.jpg', 'foto-recepcao-2.jpg', 'espaco-recepcao.jpg'], cafe: ['espaco-cafe.jpg'],
  auditorio: ['evento-imersao-club-4.jpg', 'evento-imersao-club-3.jpg', 'foto-auditorio-palco.jpg', 'evento-food-summit-2.jpg', 'espaco-auditorio.jpg'], plenaria: ['foto-plenaria.jpg', 'espaco-plenaria.jpg'], estudio: ['foto-estudio-1.jpg', 'foto-estudio-2.jpg'],
  hall: ['espaco-coworking.jpg'], coworking: ['espaco-coworking.jpg'], reuniao: ['espaco-reuniao.jpg'], escritorios: ['espaco-sala.jpg'],
};
const WALK = matchMedia('(pointer: coarse)').matches ? 'Arraste para olhar. Toque no chão ou use o controle para andar.' : 'Arraste para olhar. Clique no chão ou use W A S D para andar.';
const PASS = 'Aqui é só passagem. Escolha auditório, plenária ou estúdio para andar livre.';
const TITLES = { recepcao: 'Recepção', cafe: 'Café', auditorio: 'Auditório', plenaria: 'Plenária', hall: 'Hall da plenária', estudio: 'Estúdio de podcast', reuniao: 'Sala de reunião', coworking: 'Coworking', escritorios: 'Escritórios' };
$('ir').append(...NAV.map(([id, name]) => { const b = el('button', { type: 'button', textContent: name }); b.dataset.id = id; b.onclick = () => { tour.goTo(id); hint(); }; return b; }));
const btn = (text, on, pressed, label) => { const b = el('button', { type: 'button', textContent: text }); b.onclick = on; if (pressed !== undefined) b.setAttribute('aria-pressed', pressed); if (label) b.setAttribute('aria-label', label); return b; };
function layoutPanel(r) {
  const l = layoutOf(r), list = el('div', { className: 'lista' });
  list.append(...LAYOUTS[r].map(o => btn(o.name, () => { chosen[r] = o.id; tour.setLayout(r, o.id); panel(); if (r === room) drawLayout(); $('painel').querySelector('.lista [aria-pressed=true]').focus(); }, o.id === l.id)));
  return [el('h3', { textContent: `${l.name}, ${seatLabel(l)}` }), el('p', { textContent: l.use }), list];
}
function panel() {
  const p = $('painel');
  if (here === 'recepcao') p.replaceChildren(el('p', { textContent: 'O auditório fica à esquerda. A plenária e o estúdio ficam no andar de cima.' }), el('div', { className: 'lista' }, btn('Entrar no auditório', () => tour.goTo('auditorio')), btn('Subir à plenária', () => tour.goTo('plenaria')), btn('Ir ao estúdio', () => tour.goTo('estudio'))));
  else if (here === 'auditorio') p.replaceChildren(...layoutPanel('auditorio'));
  else if (here === 'plenaria') {
    const tabs = el('div', { className: 'abas' }, btn('Eventos', () => { tab = 'eventos'; panel(); tour.goTo('eventos'); }, tab === 'eventos'), btn('Layouts', () => { tab = 'layouts'; panel(); tour.goTo('plenaria'); }, tab === 'layouts'));
    const e = EVENTS[ev]; p.replaceChildren(tabs, ...(tab === 'layouts' ? layoutPanel('plenaria') : [el('p', { className: 'data', textContent: e.date }), el('h3', { textContent: e.title }), el('p', { textContent: e.text }), el('div', { className: 'pn' }, btn('←', () => tour.setEvent(ev - 1), undefined, 'Evento anterior'), btn('→', () => tour.setEvent(ev + 1), undefined, 'Próximo evento'))]));
  } else p.replaceChildren();
}
function onRoom(r) { if (r === 'rua') return; if (FREE.includes(r) && !FREE.includes(here)) hint(WALK); here = r; $('hud').classList.toggle('livre', FREE.includes(r)); shot = 0; photo(); $('sala').textContent = TITLES[r]; $('ir').querySelectorAll('button').forEach(b => { b.setAttribute('aria-current', b.dataset.id === r); if (b.dataset.id === r) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }); panel(); }
// foto do ambiente, sempre ao lado do 3D
let shot = 0;
function photo() {
  const list = PHOTOS[here] || PHOTOS.recepcao, n = list.length, name = TITLES[here]; shot = (shot + n) % n;
  $('foto-img').src = `assets/${list[shot]}`; $('foto-img').alt = `${name} do ALL IN HUB`; $('foto-nome').textContent = n > 1 ? `Foto ${shot + 1} de ${n}` : 'Foto do ambiente';
  $('foto-ant').hidden = $('foto-prox').hidden = n < 2;
}
$('foto-ant').onclick = () => { shot--; photo(); }; $('foto-prox').onclick = () => { shot++; photo(); };
function zoom(on) { $('foto').classList.toggle('grande', on); $('foto-abrir').setAttribute('aria-label', on ? 'Reduzir foto' : 'Ampliar foto'); $('foto-fechar').hidden = !on; }
$('foto-abrir').onclick = () => zoom(!$('foto').classList.contains('grande')); $('foto-fechar').onclick = () => { zoom(false); $('foto-abrir').focus(); };
// visões da sala
const VHINT = { andar: WALK, cima: matchMedia('(pointer: coarse)').matches ? 'Arraste para girar. Toque na sala para descer.' : 'Arraste ou use os botões para girar. Clique na sala para descer.', pano: 'Arraste para olhar em volta.' };
$('visao').querySelectorAll('button').forEach(b => b.onclick = () => { const v = b.dataset.v; if (v === tour.state().view) return; $('veu').classList.add('on'); setTimeout(() => { tour.setView(v); hint(VHINT[v]); setTimeout(() => $('veu').classList.remove('on'), 90); }, reduced ? 0 : 260); });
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
  if (!tour) { pending = [place, then]; scrollTo({ top: 0 }); $('cargatxt').textContent = failed ? 'Este navegador não abriu o 3D. As fotos e plantas continuam abaixo.' : 'Quase lá. Você entra assim que o prédio terminar de montar.'; return; }
  back = document.activeElement; const y = scrollY; body.dataset.y = y; const show = () => { $('hud').hidden = false; hint(FREE.includes(here) ? WALK : PASS); zoom(false); $('sair').focus({ preventScroll: true }); cancelAnimationFrame(raf); map(); then?.(); };
  if (place === 'recepcao' && !reduced && scrollY < 80) { body.classList.add('passeio'); tour.enter(place, show); }
  else { $('veu').classList.add('on'); body.classList.add('passeio'); tour.enter(place, () => { show(); setTimeout(() => $('veu').classList.remove('on'), 250); }); }
}
function close3D() { $('hud').hidden = true; body.classList.remove('passeio'); cancelAnimationFrame(raf); tour.leave(); scrollTo({ top: +body.dataset.y || 0, behavior: 'instant' }); back?.focus?.({ preventScroll: true }); }
$('entrar').onclick = () => open3D(); $('sair').onclick = close3D; addEventListener('keydown', e => { if (e.key === 'Escape' && !$('hud').hidden) $('foto').classList.contains('grande') ? zoom(false) : close3D(); });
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

let failed = false; const root = document.documentElement, progress = p => { $('barra').style.setProperty('--p', p + '%'); $('ab-barra').style.transform = `scaleX(${p / 100})`; };
if (root.classList.contains('intro')) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
// espera o voo da abertura terminar, sem prender quem quiser entrar antes
function filme() {
  return new Promise(ok => {
    const v = $('filme'); if (v.dataset.parado || v.ended || v.error || !v.src) { setTimeout(ok, 700); return; }
    $('ja').hidden = false; $('ja').onclick = ok; v.onended = () => setTimeout(ok, 500); v.onerror = ok;
    let t = v.currentTime; const vigia = setInterval(() => { if (!root.classList.contains('intro') || v.currentTime === t) { clearInterval(vigia); ok(); } t = v.currentTime; }, 2500);
  }).then(() => $('filme').pause());
}
async function load() {
  try {
    const r = await fetch('vendor/three.module.min.js'), total = 692000; let got = 0; const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; progress(Math.min(70, 4 + got / total * 66)); }
    const { createTour } = await import('./tour.js'); progress(82); await new Promise(f => setTimeout(f, 30));
    tour = await createTour($('cena'), { events: EVENTS, reduced, onRoom, onView, area, onBlocked: () => hint(PASS), onEvent: i => { ev = i; if (here === 'plenaria') panel(); }, onReady: () => { progress(100); body.classList.add('pronto'); $('entrar').disabled = false; $('cargatxt').textContent = ''; } });
    window.hub = tour; if (root.classList.contains('intro')) { $('ab-txt').textContent = 'Tudo pronto'; await filme(); if (root.classList.contains('intro')) { open3D(); root.classList.remove('intro'); } }
    if (pending) { const [p, t] = pending; pending = null; open3D(p, t); }
  } catch (err) { failed = true; root.classList.remove('intro'); console.error(err); $('barra').hidden = true; $('cargatxt').textContent = 'Este navegador não abriu o 3D. As fotos e plantas continuam abaixo.'; $('entrar').hidden = true; }
}
load();
