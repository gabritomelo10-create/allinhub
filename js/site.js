import { LAYOUTS, TETO, arrange, seatLabel } from './layouts.js';
import { EVENTS, CONTACT, PLACES } from './data.js';

const TOQUE = matchMedia('(pointer: coarse)').matches; // celular e tablet
const $ = id => document.getElementById(id), body = document.body;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const press = (box, key, val) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === val));

let chegou; const naFachada = new Promise(f => { chegou = f; if (!document.documentElement.classList.contains('intro')) f(); });

let pedir; const pedido = new Promise(f => { pedir = f; });
// imagens da página só começam a baixar depois da abertura, e quando a seção está chegando
const perto = (alvo, faz, margem = '700px') => naFachada.then(() => { const io = new IntersectionObserver(es => { const e = es.at(-1); if (e.isIntersecting) { io.disconnect(); faz(); } }, { rootMargin: margem }); io.observe(alvo); });

/* ---------- o que já vem incluso ---------- */
const INCLUSO = [ // item, detalhe, situação num espaço vazio
  ['Telão de LED', 'De ponta a ponta do palco', 'Alugar'], ['Som e iluminação', 'Instalados e prontos para o palco', 'Alugar'],
  ['Gerador', 'Entra em ação se faltar luz', 'Alugar'], ['Equipe técnica', 'Opera tudo durante o evento', 'Contratar'], ['Mesas e cadeiras', 'No formato que você escolher', 'Alugar e montar'], ['Recepção', 'Com balcão e recepcionista', 'Improvisar'],
  ['Camarim', 'Ao lado do palco, para quem vai se apresentar', 'Improvisar'], ['Espaço de café', 'Bar, bancadas e concierge para o intervalo', 'Improvisar'], ['Banheiros', 'Nos dois andares, com um acessível', 'Conferir antes'],
];
$('itens').append(...INCLUSO.map(([a, b, c]) => el('tr', {}, el('th', { scope: 'row', textContent: a }), el('td', { textContent: c }), el('td', {}, el('b', { textContent: 'Já incluso' }), el('span', { textContent: b })))));

// serviços opcionais que entram no texto do pedido
const extras = new Set(), alem = document.querySelector('.alem');
alem.onclick = e => { const b = e.target.closest('[data-extra]'); if (!b) return; const x = b.dataset.extra, on = !extras.has(x); on ? extras.add(x) : extras.delete(x); b.setAttribute('aria-pressed', on); b.textContent = on ? '✓ Adicionado' : 'Adicionar'; const k = extras.size; $('ir-pedido').hidden = !k; $('ir-pedido').textContent = `Ir para o meu pedido, com ${k} ${k > 1 ? 'extras' : 'extra'}`; brief(); };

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
  $('f-sala').value = r; fillLayouts(); $('f-layout').value = chosen[r]; if (sim.on) $('f-pessoas').value = sim.n; brief();
  $('aviso').textContent = `O formato ${layoutOf(r).name} já está no seu pedido.`; close3D(() => { $('pedido').scrollIntoView({ behavior: 'instant' }); if (!TOQUE) $('f-data').focus({ preventScroll: true }); });
}
const openSim = () => open3D('auditorio', () => { abrir(true); if (innerWidth < 641 && innerHeight > innerWidth) tour.setView('cima'); }); // no celular abre visto de cima, para ver as cadeiras mudando
$('s3d').onclick = openSim; $('entrar').onclick = $('porta').onclick = () => open3D(); if (TOQUE) $('porta-txt').textContent = 'Toque na porta para entrar'; const convite = $('porta-txt').textContent;

/* ---------- eventos: mural que desliza sem parar, como uma exposição ---------- */
let parado = reduced, vista = false, pos = 0, solta = 0, espera = 0, alvo = null, ultimo = 0, V = 0, B = []; const mural = $('mural'), trilho = el('div', { className: 'trilho' });
const quadros = copia => EVENTS.flatMap((e, i) => {
  const L = e.fotos.map(([src, alt, r, p]) => { const f = el('img', { alt: copia ? '' : alt, decoding: 'async', draggable: false }); f.dataset.src = src; f.style.setProperty('--r', r); f.style.objectPosition = p; return f; });
  L.forEach(x => { x.dataset.i = i; if (copia) x.setAttribute('aria-hidden', 'true'); }); return L;
});
trilho.append(...quadros(false), ...quadros(true)); mural.append(trilho); const pecas = [...trilho.children], N = pecas.length / 2;
const poe = () => { if (V) { while (pos >= V) { pos -= V; if (alvo !== null) alvo -= V; } while (pos < 0) { pos += V; if (alvo !== null) alvo += V; } } trilho.style.transform = `translate3d(${-pos}px,0,0)`; };
const mede = () => { const o = pecas[0].offsetLeft; B = pecas.map(x => x.offsetLeft - o); V = B[N]; poe(); }; new ResizeObserver(mede).observe(mural);
const segura = ms => { espera = performance.now() + ms; };
function vai(k) { alvo = B[k]; solta = 0; segura(5000); if (reduced) { pos = alvo; alvo = null; poe(); } }
function passo(d) { let a = alvo ?? pos; if (d < 0 && a < 4) { a += V; pos += V; } const k = d > 0 ? B.findIndex(b => b > a + 4) : B.findLastIndex(b => b < a - 4); if (k >= 0) { const p = pos; vai(k); if (!reduced) pos = p; } }
let arrasta = null, rodando = false;
function anda(t) {
  if (!vista || document.hidden || body.classList.contains('passeio')) { rodando = false; return; } requestAnimationFrame(anda); const dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t; const antes = pos;
  if (arrasta) { /* segue o dedo */ }
  else if (alvo !== null) { pos += (alvo - pos) * (1 - Math.exp(-dt * 5)); if (Math.abs(alvo - pos) < 0.4) { pos = alvo; alvo = null; } }
  else if (Math.abs(solta) > 8) { pos += solta * dt; solta *= Math.exp(-dt * 3.2); }
  else if (!parado && t > espera) pos += dt * 46;
  if (pos !== antes) poe();
}
const acorda = () => { if (!rodando && vista) { rodando = true; ultimo = performance.now(); requestAnimationFrame(anda); } }; document.addEventListener('visibilitychange', acorda);
mural.addEventListener('pointerdown', e => { if (e.button) return; alvo = null; solta = 0; arrasta = { x: e.clientX, t: performance.now(), v: 0 }; if (e.pointerType === 'mouse') mural.setPointerCapture(e.pointerId); });
mural.addEventListener('pointermove', e => { if (!arrasta) return; const d = arrasta.x - e.clientX, t = performance.now(), dt = Math.max(1, t - arrasta.t) / 1000; pos += d; poe(); arrasta = { x: e.clientX, t, v: arrasta.v * 0.6 + d / dt * 0.4 }; });
for (const n of ['pointerup', 'pointercancel']) mural.addEventListener(n, () => { if (!arrasta) return; solta = !reduced && performance.now() - arrasta.t < 80 ? Math.max(-2600, Math.min(2600, arrasta.v)) : 0; arrasta = null; segura(2200); });
mural.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); alvo = null; solta = 0; pos += e.deltaX; poe(); segura(2000); }, { passive: false });
mural.addEventListener('keydown', e => { if (/^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); passo(e.key === 'ArrowRight' ? 1 : -1); } });
new IntersectionObserver(es => { const e = es.at(-1); vista = e.isIntersecting; acorda(); }).observe(mural);
// as fotos carregam quando a seção está perto; no celular, a versão menor
perto(mural, () => { for (const f of trilho.querySelectorAll('img')) { const s = f.dataset.src; f.onerror = () => { f.onerror = null; f.src = s; }; f.src = s.replace('.jpg', TOQUE ? '-p.webp' : '.webp'); } }, '150px');
// vídeo em tela cheia na segunda seção: um para tela deitada, outro para celular; toca só enquanto está à vista
let liberaLoop = () => {};
{ const v = $('loop'), pe = matchMedia('(orientation: portrait)'); let quer = true, perto2 = false, vendo = false, qual = '';
  const poe = () => { const n = `assets/evento-loop${pe.matches ? '-celular' : ''}`; if (qual === n || !perto2) return; qual = n; v.poster = `${n}.jpg`; if (quer) carrega(); else v.removeAttribute('src'); };
  const bt = $('loop-play'), carrega = () => { if (!v.src.endsWith(`${qual}.mp4?v=2`)) v.src = `${qual}.mp4?v=2`; };
  const toca = () => { if (quer && vendo && qual) { carrega(); v.play().catch(e => { if (e.name === 'NotAllowedError') bt.hidden = false; }); } else v.pause(); };
  v.onclick = () => { quer = !quer; toca(); bt.hidden = quer; }; // tocar no vídeo pausa e volta
  bt.onclick = () => { quer = true; toca(); }; v.addEventListener('playing', () => { bt.hidden = true; }); // botão só para quem o aparelho não deixa tocar sozinho
  addEventListener('click', e => { if (e.target !== v && quer && vendo && v.paused) toca(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) toca(); }); // com economia de bateria, qualquer toque na página já solta o vídeo; ao voltar para a aba ele continua
  liberaLoop = () => { perto2 = true; poe(); carrega(); v.play().then(() => { if (!vendo) v.pause(); }).catch(() => {}); }; // o toque da abertura vale para este vídeo também
  pe.addEventListener('change', () => { poe(); toca(); });
  const chega2 = () => { if (perto2) return; perto2 = true; if (quer) v.preload = 'auto'; poe(); toca(); }; perto(v, chega2, '0px'); if (!TOQUE) naFachada.then(() => setTimeout(chega2, 4500));
  new IntersectionObserver(es => { vendo = es.at(-1).isIntersecting; toca(); }, { threshold: 0.15 }).observe(v); }

/* ---------- pedido ---------- */
function fillLayouts() { const s = $('f-layout'), keep = s.value; s.replaceChildren(...LAYOUTS[$('f-sala').value].map(l => el('option', { value: l.id, textContent: `${l.name}, ${seatLabel(l)}` }))); if ([...s.options].some(o => o.value === keep)) s.value = keep; }
// de onde a pessoa veio: um link com ?utm_source=instagram aparece na mensagem, e o comercial sabe qual canal trouxe o contato
const origem = (new URLSearchParams(location.search).get('utm_source') || '').replace(/[^\p{L}\d ._-]/gu, '').slice(0, 30), vim = `Olá, vim pelo site${origem ? ` (${origem})` : ''} e quero`, zap = t => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(t)}`;
const hoje = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10); $('f-data').min = hoje;
function brief() {
  const r = $('f-sala').value, n = +$('f-pessoas').value || 0, l = LAYOUTS[r].find(v => v.id === $('f-layout').value) || LAYOUTS[r][0], fits = LAYOUTS[r].filter(v => v.seats >= n), rn = $('f-sala').selectedOptions[0].textContent;
  const passou = $('f-data').value && $('f-data').value < hoje; $('cabe').textContent = passou ? 'Essa data já passou. Escolha outra.' : !n ? 'Informe quantas pessoas vão participar.' : !cabe(r, n) ? `A plenária recebe até ${TETO.plenaria} pessoas. Para ${n}, escolha o auditório.` : l.label ? `O formato ${l.name} apoia a chegada. O Hub ajuda a combinar com a sala do evento.` : !l.seats ? `No formato ${l.name} o público fica em pé. O Hub confirma se ${n} pessoas cabem.` : l.seats >= n ? `${n} pessoas cabem no formato ${l.name}, que tem ${l.seats} lugares.` : fits.length ? `O formato ${l.name} tem ${l.seats} lugares. Para ${n} pessoas, use ${new Intl.ListFormat('pt-BR', { type: 'disjunction' }).format(fits.map(v => v.name))}.` : `Nenhum formato com cadeiras desta sala chega a ${n} lugares.${r === 'auditorio' ? ' Consulte o Hub.' : ' Veja o auditório.'}`;
  const d = $('f-data').value.split('-'), lines = [`${vim} fazer um evento no ALL IN HUB.`, `Evento: ${$('f-tipo').value}`, `Sala: ${rn}, formato ${l.name}`, `Pessoas: ${n || 'a definir'}`, `Data: ${d.length === 3 && !passou ? `${d[2]}/${d[1]}/${d[0]}` : 'a definir'}${$('f-periodo').value ? `, ${$('f-periodo').value.toLowerCase()}` : ''}`];
  if (r !== 'recepcao' && chosen.recepcao !== 'estar') lines.splice(3, 0, `Recepção: ${layoutOf('recepcao').name}`);
  if (extras.size) lines.push(`Quero o valor de: ${new Intl.ListFormat('pt-BR').format(extras)}`); $('mais').hidden = !extras.size; $('mais').textContent = `Com ${new Intl.ListFormat('pt-BR').format([...extras].map(x => x.toLowerCase()))}`;
  if ($('f-nome').value.trim()) lines.push(`Contato: ${$('f-nome').value.trim()}`); if ($('f-obs').value.trim()) lines.push(`Observações: ${$('f-obs').value.trim()}`);
  $('texto').textContent = lines.join('\n'); const w = $('wa'); if (w) w.href = zap(lines.join('\n'));
}
if (CONTACT.whatsapp) $('links').append(el('a', { id: 'wa', className: 'go', textContent: 'Enviar no WhatsApp', target: '_blank', rel: 'noopener' }));
if (CONTACT.whatsapp) $('wa').onclick = () => { $('aviso').textContent = 'O WhatsApp não abriu? Copie o pedido e cole na conversa.'; $('copiar').hidden = false; }; // só aparece para quem precisa
if (CONTACT.whatsapp) document.querySelector('.pedido aside .acts').after(el('a', { className: 'visita', href: zap(`${vim} agendar uma visita ao ALL IN HUB.`), textContent: 'Prefiro visitar o Hub antes', target: '_blank', rel: 'noopener' }));
if (CONTACT.whatsapp) { $('fale').href = zap(`${vim} falar sobre um evento no ALL IN HUB.`); $('fale').hidden = false; const cobre = new Set(), io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? cobre.add(e.target) : cobre.delete(e.target); $('fale').classList.toggle('longe', cobre.size > 0); }, { rootMargin: '-72% 0px 0px 0px' }); document.querySelectorAll('.cartas, .ir-pedido, .pedido .in, .lado-a-lado, .c-cta, .onde').forEach(x => io.observe(x)); } // quando há botões, campos ou tabela no canto, ele encolhe ou sai da frente
// rodapé: cada contato é uma linha fácil de tocar
const contato = (rotulo, texto, href) => el('a', { href, target: '_blank', rel: 'noopener' }, el('small', { textContent: rotulo }), el('span', { textContent: texto }));
$('onde').replaceChildren(contato('Endereço', `${CONTACT.endereco}, Manaus, Amazonas`, CONTACT.mapa), ...(CONTACT.whatsapp ? [contato('WhatsApp', CONTACT.whatsapp.replace(/^55(\d\d)(\d{5})(\d{4})$/, '($1) $2-$3'), zap(`${vim} falar sobre um evento no ALL IN HUB.`))] : []), ...(CONTACT.instagram ? [contato('Instagram', `@${CONTACT.instagram}`, `https://www.instagram.com/${CONTACT.instagram}/`)] : []), ...(CONTACT.email ? [contato('E-mail', CONTACT.email, `mailto:${CONTACT.email}`)] : []));
if (CONTACT.instagram && !CONTACT.whatsapp) $('links').append(el('a', { className: 'alt', href: `https://www.instagram.com/${CONTACT.instagram}/`, textContent: `Abrir Instagram do ${CONTACT.instagramNome}`, target: '_blank', rel: 'noopener' }));
// distâncias em linha reta a partir do Arena Mall
$('pontos').append(...PLACES.map(([name, , d]) => el('li', {}, el('span', { textContent: name }), el('b', { textContent: d }))));
// Google Maps incorporado, sem chave, com o Hub no satélite
const mapa = () => { $('gmaps').src = `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1100!2d${CONTACT.lng}!3d${CONTACT.lat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s${encodeURIComponent(CONTACT.lugar)}!2sArena%20Mall!5e1!3m2!1spt-BR!2sbr`; };
document.addEventListener('securitypolicyviolation', e => { if (/frame/.test(e.effectiveDirective)) { $('gmaps').hidden = true; $('sem-mapa').hidden = false; $('mapa').classList.add('foto'); } }); perto($('mapa'), mapa, '250px'); // o mapa do Google é pesado: só carrega quando a pessoa chega perto
$('ir-maps').href = `https://www.google.com/maps/dir/?api=1&destination=${CONTACT.lat},${CONTACT.lng}`; $('ir-waze').href = `https://waze.com/ul?ll=${CONTACT.lat},${CONTACT.lng}&navigate=yes`;
fillLayouts(); brief();
$('form').addEventListener('input', e => { if (e.target.id === 'f-sala') fillLayouts(); brief(); }); $('form').addEventListener('submit', e => e.preventDefault());
$('copiar').onclick = async () => { try { await navigator.clipboard.writeText($('texto').textContent); $('aviso').textContent = 'Pedido copiado. Agora é só colar na conversa com o Hub.'; } catch { $('texto').hidden = false; getSelection().selectAllChildren($('texto')); $('aviso').textContent = 'Não deu para copiar sozinho. O texto está selecionado: copie pelo menu do aparelho.'; } };

const topo = () => $('topo').classList.toggle('solid', scrollY > innerHeight * 0.7); addEventListener('scroll', topo, { passive: true }); topo();

// marca no menu a seção que está na tela
{ const links = document.querySelectorAll('#menu a, #base a'), io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.toggleAttribute('data-on', a.hash === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50%' }); document.querySelectorAll('main > section').forEach(x => io.observe(x)); }

/* ---------- passeio 3D ---------- */
let tour = null, aberto = false, todos = false, here = 'recepcao', pending = null, back = null; // aberto: simulador no lugar das fotos
const NAV = [['recepcao', 'Recepção'], ['auditorio', 'Auditório'], ['plenaria', 'Plenária']];
const FREE = ['auditorio', 'plenaria'], VISTAS = ['recepcao', ...FREE];
// fotos de cada ambiente, com a legenda que aparece sobre elas
const PHOTOS = {
  recepcao: ['foto-recepcao-1.jpg', 'espaco-recepcao.jpg', 'espaco-cafe.jpg'].map((p, i) => [p, `${i < 2 ? 'Recepção' : 'Café'}, imagem do projeto`]),
  // primeiro as fotos abertas, que mostram a sala e o telão
  auditorio: [['club-4'], ['club-5'], ['summit-1', 1], ['club-6'], ['imersao-food-1', 1], ['summit-2', 1], ['summit-3', 1]].map(([f, e = 0]) => [`galeria-${f}.jpg`, EVENTS[e].title]).concat([1, 2].map(n => [`layout-meia-lua-${n}.jpg`, EVENTS[0].title])),
  plenaria: [['espaco-plenaria.jpg', 'Plenária, imagem do projeto']],
}; PHOTOS.cafe = PHOTOS.recepcao.slice(3);
const WALK = matchMedia('(pointer: coarse)').matches ? 'Use o controle para andar. Arraste a tela para olhar.' : 'Arraste para olhar. Clique no chão ou use W A S D para andar.';
const PASS = 'Para andar livre, escolha Auditório ou Plenária.';
const TITLES = { recepcao: 'Recepção', cafe: 'Café', auditorio: 'Auditório', plenaria: 'Plenária' }; // o resto do andar de cima é só passagem
// quem está na vista de cima continua nela ao trocar de sala; quem está andando vai a pé
function vaiPara(id) {
  if (tour.state().view !== 'cima') { tour.goTo(id); hint(); return; }
  const muda = (id === 'plenaria') !== (here === 'plenaria'), troca = () => { tour.irDeCima(id); hint(VHINT.cima); }; if (!muda || reduced) return troca();
  $('veu').classList.add('on'); setTimeout(() => { troca(); setTimeout(() => $('veu').classList.remove('on'), 90); }, 260);
}
$('ir').append(...NAV.map(([id, name]) => { const b = el('button', { type: 'button', textContent: name }); b.dataset.id = id; b.onclick = () => vaiPara(id); return b; }));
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
    if (other) out.push(btn(`Ver ${other === 'auditorio' ? 'no auditório' : 'na plenária'}`, () => { chosen[other] = matches(other)[0].id; arruma(other, true); vaiPara(other); }));
    out.push(fim);
  }
  if (fit.length && FREE.includes(r)) fim.append(Object.assign(btn('Usar no meu pedido', () => toOrder(r)), { className: 'madeira' }));
  return out;
}
function layoutPanel(r) { simRes.replaceChildren(...results(r)); return [simBox, simRes]; }
// arrumação da recepção sem sair do auditório: a vista de cima mostra as duas juntas
const junto = el('details', { className: 'junto' });
function recepcaoJunto() {
  const l = layoutOf('recepcao'), list = el('div', { className: 'lista' });
  list.append(...LAYOUTS.recepcao.map(o => btn(o.name, () => { chosen.recepcao = o.id; arruma('recepcao'); if (tour.state().view !== 'cima') $('cima').click(); panel(); brief(); $('painel').querySelector('.junto [aria-pressed=true]').focus(); }, o.id === l.id)));
  junto.replaceChildren(el('summary', { textContent: `Recepção: ${l.name}` }), el('p', { textContent: naRecepcao(l) }), list); return junto;
}
function panel() {
  const p = $('painel'); $('hud').classList.toggle('simulando', aberto); $('simular').setAttribute('aria-expanded', aberto); $('simular').textContent = aberto ? 'Ver fotos' : 'Simular evento';
  if (!aberto) return p.replaceChildren();
  if (FREE.includes(here)) p.replaceChildren(...layoutPanel(here), ...(here === 'auditorio' ? [recepcaoJunto()] : []));
  else p.replaceChildren(el('h3', { textContent: 'Onde vai ser o evento?' }), el('div', { className: 'lista onde3d' }, btn('Auditório', () => vaiPara('auditorio')), btn('Plenária', () => vaiPara('plenaria'))), el('p', { className: 'data', textContent: 'Ou arrume a recepção para receber o público' }), ...layoutPanel('recepcao'));
}
function abrir(on) { aberto = on; todos = false; panel(); shot = 0; photo(); if (on && matchMedia('(pointer: fine)').matches && FREE.includes(here)) simQ.focus({ preventScroll: true }); }
$('simular').onclick = () => abrir(!aberto);
function onRoom(r) {
  if (r === 'rua') return; const chegou = r !== here; here = r; if (chegou && sim.on && LAYOUTS[r]) arruma(r); if (chegou && FREE.includes(r)) hint(WALK); $('hud').classList.toggle('livre', VISTAS.includes(r)); $('hud').classList.toggle('passagem', !FREE.includes(r));
  $('sala').textContent = TITLES[r] || 'Andar de cima'; $('ir').querySelectorAll('button').forEach(b => b.setAttribute('aria-current', b.dataset.id === r)); todos = false; if (chegou) shot = 0; panel(); photo();
}
// fotos do ambiente, em destaque ao lado do 3D
const menor = f => f.startsWith('galeria-') ? f.replace('.jpg', TOQUE ? '-p.webp' : '.webp') : f;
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
// identificações dentro do 3D: verdes levam até a sala, escuras dizem o que é cada coisa
let marcas = [];
function onPlacas(ps) {
  const w = $('cena').clientWidth, h = $('cena').clientHeight;
  while (marcas.length < ps.length) { const { t, go } = ps[marcas.length], b = go ? el('button', { type: 'button', className: 'nome placa', textContent: t }) : el('p', { className: 'nome pino', textContent: t }); if (go) b.onclick = () => { tour.goTo(go); hint(); }; b.hidden = true; $('hud').prepend(b); marcas.push({ b, l: 0 }); }
  if (!ps.some(p => p.em)) { for (const m of marcas) m.b.hidden = true; return; }
  const [x0, y0, x1, y1] = area(), usados = [];
  ps.forEach(({ em }, i) => {
    const m = marcas[i]; let on = !!em; if (on) { m.b.hidden = false; m.l ||= m.b.offsetWidth; let x = em[0] * w; const y = em[1] * h; if (!ps[i].go && x > x0 * w && x < x1 * w) x = Math.max(x0 * w + m.l / 2, Math.min(x1 * w - m.l / 2, x)); const c = [x - m.l / 2, y - 62, x + m.l / 2, y]; on = c[0] > x0 * w - 8 && c[2] < x1 * w + 8 && c[1] > y0 * h - 10 && y < y1 * h && !usados.some(u => c[0] < u[2] + 6 && c[2] > u[0] - 6 && c[1] < u[3] && c[3] > u[1]); if (on) { usados.push(c); m.b.style.translate = `${x}px ${y}px`; } }
    m.b.hidden = !on;
  });
}
let nomeT; function onNome(n, e) { // etiqueta que segue o ponteiro; no toque, some sozinha
  const q = $('nome'), r = $('hud').getBoundingClientRect(); clearTimeout(nomeT); q.hidden = !n; if (!n) return;
  q.textContent = n; const w = q.offsetWidth / 2 + 8; q.style.left = Math.min(r.width - w, Math.max(w, e.clientX - r.left)) + 'px'; q.style.top = Math.max(48, e.clientY - r.top) + 'px'; if (e.pointerType === 'touch') nomeT = setTimeout(() => tour.nomear(), 2500);
}
const VHINT = { cima: matchMedia('(pointer: coarse)').matches ? 'Arraste para girar. Toque para ver o nome. Toque de novo para entrar.' : 'Passe o mouse para ver os nomes. Clique na sala em que você está para descer.' };
$('cima').onclick = () => { const v = tour.state().view === 'cima' ? 'andar' : 'cima'; $('veu').classList.add('on'); setTimeout(() => { tour.setView(v); hint(VHINT[v] || (FREE.includes(here) ? WALK : '')); setTimeout(() => $('veu').classList.remove('on'), 90); }, reduced ? 0 : 260); };
$('zoom').querySelectorAll('button').forEach(b => b.onclick = () => tour.zoomBy(+b.dataset.z));
// parte da tela sem painéis, em frações: esquerda, topo, direita, base
function area() {
  const s = $('stage').getBoundingClientRect(), p = $('lado').getBoundingClientRect(), b = $('barra-3d').getBoundingClientRect(), side = s.width > s.height || p.width < s.width * 0.62; // no tablet em pé o painel também fica ao lado
  const top = Math.max(side ? 0 : p.bottom, 64) + 12, low = b.top - 12, right = side && p.width ? p.left - 16 : s.width - 14;
  return [14 / s.width, top / s.height, right / s.width, Math.max(low, top + 120) / s.height];
}
function onView(v) { const c = v === 'cima'; $('cima').setAttribute('aria-pressed', c); $('cima').textContent = c ? 'Voltar a andar' : 'Vista de cima'; $('hud').classList.toggle('vista', c); }
// no celular, avisa uma vez por visita que o computador é melhor
let avisou = false; function avisoPC() { if (!TOQUE || avisou) return false; avisou = true; const a = $('no-pc'), fim = () => { if (a.hidden) return; a.hidden = true; if (tour.state().view === 'cima') hint(VHINT.cima); else if (FREE.includes(here)) hint(WALK); }; a.hidden = false; $('no-pc-x').onclick = fim; setTimeout(fim, 7000); return true; }
let hintT; function hint(text) { const d = $('dica'); clearTimeout(hintT); if (!text) { d.classList.add('off'); return; } d.textContent = text; d.classList.remove('off'); hintT = setTimeout(() => d.classList.add('off'), 4500); }
let deOnde = null; // onde a pessoa estava na página quando pediu o 3D
function open3D(place = 'recepcao', then) {
  if (!tour) { deOnde ??= scrollY; pending = [place, then]; pedir(); if (!failed) progress(3); scrollTo({ top: 0 }); $('cargatxt').textContent = failed ? 'Este navegador não abriu o 3D. As fotos e o pedido de evento continuam abaixo.' : 'Quase lá. Você entra assim que o prédio terminar de montar.'; return; }
  for (const r in chosen) arruma(r, true); // o 3D abre com os layouts escolhidos na página
  if (!history.state?.hub) history.pushState({ hub: 1 }, ''); // o botão voltar do celular sai do 3D, e não do site
  back = document.activeElement; const y = deOnde ?? scrollY; deOnde = null; body.dataset.y = y; const show = () => { $('hud').hidden = false; if (!avisoPC()) hint(FREE.includes(here) ? WALK : ''); zoom(false); abrir(false); $('cena').focus({ preventScroll: true }); then?.(); };
  if (place === 'recepcao' && !reduced) { scrollTo({ top: 0, behavior: 'instant' }); body.classList.add('passeio'); tour.enter(place, show); }
  else { $('veu').classList.add('on'); body.classList.add('passeio'); tour.enter(place, () => { show(); setTimeout(() => $('veu').classList.remove('on'), 250); }); }
}
let depois = null; // o que fazer quando o histórico terminar de voltar
function fecha() { $('hud').hidden = true; body.classList.remove('passeio'); acorda(); tour.leave(); const y = +body.dataset.y || 0; scrollTo({ top: y, behavior: 'instant' }); back?.focus?.({ preventScroll: true }); return y; }
function close3D(faz) { const y = fecha(); depois = typeof faz === 'function' ? faz : () => scrollTo({ top: y, behavior: 'instant' }); if (history.state?.hub) history.back(); else { depois(); depois = null; } }
addEventListener('popstate', () => { if (body.classList.contains('passeio') && !history.state?.hub) { const y = fecha(); depois = () => scrollTo({ top: y, behavior: 'instant' }); } if (depois) { const f = depois; depois = null; f(); setTimeout(f, 60); } else if (history.state?.hub && !body.classList.contains('passeio')) history.replaceState(null, ''); });
if (history.state?.hub) history.replaceState(null, ''); // recarregou a página com o 3D aberto
$('tour-topo').onclick = () => open3D(); if (!TOQUE) for (const b of ['entrar', 'porta', 'tour-topo', 's3d']) $(b)?.addEventListener('pointerenter', () => pedir(), { once: true }); $('sair').onclick = () => close3D(); addEventListener('keydown', e => { if (e.key === 'Escape' && !$('hud').hidden) $('foto').classList.contains('grande') ? zoom(false) : close3D(); });
addEventListener('focusin', e => { if (!$('hud').hidden && !$('stage').contains(e.target)) $('sair').focus(); });

// controle de toque
{ const st = $('stick'), kn = st.firstElementChild; let id = null, volta = 0; const anda = on => { clearTimeout(volta); if (on) $('hud').classList.add('andando'); else volta = setTimeout(() => $('hud').classList.remove('andando'), 2500); }; // enquanto anda, a foto sai da frente
  const set = (x, y) => { tour.stick.x = x; tour.stick.y = y; kn.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
  const mv = e => { if (e.pointerId !== id) return; const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 45, y = (e.clientY - r.top - r.height / 2) / 45; const n = Math.max(1, Math.hypot(x, y)); set(x / n, y / n); };
  st.addEventListener('pointerdown', e => { id = e.pointerId; st.setPointerCapture(id); mv(e); hint(); anda(true); }); st.addEventListener('pointermove', mv); for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, e => { if (e.pointerId === id) { id = null; set(0, 0); anda(false); } }); }

let failed = false; const root = document.documentElement, progress = p => { if (pending) { $('entrar').textContent = p < 100 ? `Abrindo o Hub, ${Math.round(p)}%` : 'Entrar no Hub'; $('porta-txt').textContent = p < 100 ? `Abrindo a porta, ${Math.round(p)}%` : convite; } $('barra').style.setProperty('--p', p + '%'); if (p >= 100) setTimeout(() => $('anel').classList.add('fim-c'), 500); };
if (root.classList.contains('intro')) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
// o voo para em cima do Hub, as boas-vindas aparecem e a página fica na fachada; no 3D só entra quem clicar
// o último quadro do vídeo fica na tela até a fachada em 3D estar desenhada por baixo; aí o vídeo some direto sobre ela, sem foto no meio
let montaFachada; const fimDoVideo = new Promise(f => { montaFachada = f; if (!root.classList.contains('intro')) f(); });
function abre() { if (!root.classList.contains('intro')) return; setTimeout(chegou, 900); root.classList.add('chegou'); root.classList.remove('intro', 'segura'); history.scrollRestoration = 'auto'; setTimeout(() => root.classList.remove('chegou'), 1900); }
function chegar() { if (!root.classList.contains('intro') || root.classList.contains('segura')) return; root.classList.add('segura'); $('filme').pause(); montaFachada(); setTimeout(abre, 5000); }
$('pular').onclick = chegar;
if (root.classList.contains('intro')) {
  const v = $('filme'); v.onended = () => { const q = v.getVideoPlaybackQuality?.(); try { if (q && q.totalVideoFrames > 60 && q.droppedVideoFrames / q.totalVideoFrames > 0.15) localStorage.setItem('filme-leve', 1); } catch {} chegar(); }; // perdeu muitos quadros: na próxima visita vem a versão leve
  const tocando = () => { if (v.dataset.toca) return; v.dataset.toca = 1; root.classList.remove('pede-toque'); root.classList.add('tocando'); setTimeout(() => { for (const f of ['vendor/three.module.min.js', ...['perto', 'longe'].map(n => `assets/fachada-${n}${TOQUE ? '-p' : ''}.webp?v=1`), 'assets/fachada-ceu.webp?v=2', 'assets/fachada-dentro.webp?v=1', 'assets/fachada.bin?v=1', 'assets/ceu-tarde.webp?v=1', 'assets/horizonte.webp?v=1']) fetch(f).catch(() => {}); }, 1000); };
  v.addEventListener('playing', tocando); if (!v.paused && v.currentTime > 0) tocando(); if (v.ended) chegar();
  $('tocar').onclick = () => { liberaLoop(); v.play().then(tocando, chegar); };
  setTimeout(() => { if (!v.dataset.toca) chegar(); }, 9000); // rede muito lenta: abre a página sem o vídeo
  // sem vídeo, ou com ele travado, a página abre do mesmo jeito
  let t = -1; const vigia = setInterval(() => { if (!root.classList.contains('intro') || root.classList.contains('segura')) return clearInterval(vigia); if (v.dataset.parado || v.ended || v.error || (v.dataset.toca && v.currentTime === t && !document.hidden)) chegar(); if (v.dataset.toca) t = v.currentTime; }, 2500);
}
async function load() {
  try {
    await fimDoVideo; // o vídeo tem a máquina só para ele; o prédio é montado depois
    if (!reduced && !navigator.connection?.saveData) await import('./fundo.js').then(m => m.criaFundo($('fundo'), $('stage'), $('porta'))).then(f => { window.fundo = f; }).catch(() => { root.classList.add('parada'); }); else root.classList.add('parada'); // sem o 3D, fica a foto
    abre();
    $('carga').hidden = true; if (!TOQUE) setTimeout(() => { for (const m of ['tour', 'building']) document.head.append(el('link', { rel: 'modulepreload', href: import.meta.resolve(`./${m}.js`) })); }, 2500); await pedido; body.classList.add('montando'); // o telão da fachada espera enquanto o prédio é montado // o prédio inteiro só é montado quando a pessoa vai entrar: a página fica leve
    const r = await fetch('vendor/three.module.min.js'), total = 692000; let got = 0; const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; progress(Math.min(70, 4 + got / total * 66)); }
    const { createTour } = await import('./tour.js'); progress(82); await new Promise(f => setTimeout(f, 30));
    tour = await createTour($('cena'), { reduced, onPasso: k => progress(82 + k * 17), onRoom, onView, onNome, onPlacas, area, onBlocked: () => hint(PASS), onReady: () => { progress(100); body.classList.remove('montando'); body.classList.add('pronto'); $('cargatxt').textContent = ''; } });
    window.hub = tour;
    if (pending) { const [p, t] = pending; pending = null; open3D(p, t); }
  } catch (err) { abre(); failed = true; $('porta').remove(); body.classList.remove('montando'); $('carga').hidden = false; $('entrar').textContent = 'Entrar no Hub'; $('anel').classList.add('fim-c'); console.error(err); $('barra').hidden = true; $('cargatxt').textContent = 'Este navegador não abriu o 3D. As fotos e o pedido de evento continuam abaixo.'; }
}
load();
