// Visita em 360° da seção Espaços: arrastar para olhar, portas para trocar de sala, planta para saber onde está.
// Só desenha quando a vista muda.
import { THREE, LEVE } from './kit.js';

const UP = 3.8, G = Math.PI / 180;
// p: posição da câmera; olha: ponto para onde a vista abre; portas: [x, y, z, sala]; pinos: [x, y, z, texto]
export const SALAS = {
  recepcao: { p: [17.6, 1.62, 2], olha: [14.4, 1.4, 4.2], portas: [[14.6, 1.7, 4.8, 'auditorio'], [6.5, 1.7, 2.3, 'cafe'], [15.7, 2.3, 0.5, 'plenaria']], pinos: [[16.75, 2.3, 4.8, 'Telão de boas-vindas'], [15.6, 0.75, 3.6, 'Sala de espera']] },
  cafe: { p: [6.45, 1.62, 2.2], olha: [4.6, 1.3, 3.6], portas: [[9.4, 1.7, 4.8, 'auditorio'], [16, 1.7, 2, 'recepcao']], pinos: [[4.9, 1.05, 3.1, 'Bar']] },
  auditorio: { p: [9.75, 1.62, 8.8], olha: [9.3, 1.5, 14.8], portas: [[9.9, 1.7, 4.8, 'recepcao']], pinos: [[9, 2.3, 14.8, 'Telão de LED e palco de madeira']] },
  plenaria: { p: [6.75, UP + 1.65, 5.3], olha: [2, UP + 1.2, 5.3], portas: [[6.75, UP + 1.6, 0.3, 'recepcao'], [7.9, UP + 1.6, 1.6, 'conselho']], pinos: [[7.85, UP + 2.3, 5.5, 'Duas telas e um totem'], [3.6, UP + 1.1, 5.3, 'Quatro níveis curvos']] },
  estudio: { p: [12.35, UP + 1.6, 6.35], olha: [9.5, UP + 1.2, 4.8], portas: [[13, UP + 1.6, 6.9, 'conselho']], pinos: [[10.6, UP + 0.9, 5.2, 'Mesa de gravação']] },
  conselho: { p: [12.35, UP + 1.65, 7.7], olha: [9.6, UP + 1.1, 9], portas: [[13, UP + 1.6, 7.5, 'estudio']], pinos: [[10.4, UP + 0.95, 8.85, 'Mesa estilo poker']] },
};

export function criaVisita(tela, caixa, { nomes, onSala, quieto }) {
  const r = new THREE.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'low-power' }); r.setPixelRatio(Math.min(devicePixelRatio || 1, LEVE ? 1.5 : 1.75));
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(75, 1, 0.05, 50), vazio = new THREE.DataTexture(new Uint8Array([27, 20, 14, 255]), 1, 1); vazio.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, uniforms: { a: { value: vazio }, b: { value: vazio }, k: { value: 1 } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D a, b; uniform float k; varying vec3 d; void main(){ vec3 n = normalize(d); vec2 u = vec2(0.5 + atan(-n.x, n.z) / 6.2831853, 0.5 + asin(clamp(n.y, -1.0, 1.0)) / 3.14159265); gl_FragColor = vec4(mix(texture2D(a, u).rgb, texture2D(b, u).rgb, k), 1.0); }' });
  cena.add(new THREE.Mesh(new THREE.SphereGeometry(5, 48, 32), mat));
  const l = new THREE.ImageBitmapLoader(); l.setOptions({ imageOrientation: 'flipY' });
  const guarda = new Map(), foto = n => { if (!guarda.has(n)) guarda.set(n, new Promise((ok, no) => l.load(`assets/${n}`, b => { const t = new THREE.Texture(b); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; ok(t); }, undefined, e => { guarda.delete(n); no(e); }))); return guarda.get(n); };
  let sala = null, yaw = 0, alt = 0, fov = 75, vy = 0, va = 0, w = 1, h = 1, ligado = false, puxa = null, anda = null, vista = true, vez = 0, troca = null;
  const marcas = document.createElement('div'); marcas.className = 'v-marcas'; caixa.append(marcas); let itens = [];
  const angulo = (p, q) => [Math.atan2(q[0] - p[0], q[2] - p[2]), Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2]))];
  const v = new THREE.Vector3();
  function desenha() {
    cam.fov = fov; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.rotation.set(alt, yaw + Math.PI, 0, 'YXZ'); cam.updateMatrixWorld(); r.render(cena, cam); const p = SALAS[sala].p, folga = 20;
    for (const { q, b } of itens) { v.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).project(cam); const x = (v.x * 0.5 + 0.5) * w, y = (0.5 - v.y * 0.5) * h, fora = v.z > 1 || x < -folga || x > w + folga || y < 0 || y > h; b.style.visibility = fora ? 'hidden' : ''; if (!fora) b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
    onSala?.(sala, yaw, true);
  }
  function quadro(t) {
    if (!vista) { ligado = false; return; } let segue = false; const dt = Math.min(0.05, (t - vez) / 1000 || 0.016); vez = t;
    if (anda) { anda.t = Math.min(1, anda.t + dt / anda.s); const e = 1 - (1 - anda.t) ** 3; yaw = anda.y0 + anda.dy * e; alt = anda.a0 + (anda.a1 - anda.a0) * e; fov = anda.f0 + (anda.f1 - anda.f0) * e; segue = true; if (anda.t === 1) { const f = anda.fim; anda = null; f?.(); } }
    else if (!puxa && Math.abs(vy) + Math.abs(va) > 0.002) { yaw += vy * dt; alt = Math.max(-0.9, Math.min(0.9, alt + va * dt)); const k = Math.exp(-dt * 4); vy *= k; va *= k; segue = true; }
    if (troca) { troca.k = Math.min(1, troca.k + dt / 0.35); mat.uniforms.k.value = troca.k; if (troca.k === 1) troca = null; segue = true; }
    desenha(); if (segue || anda) requestAnimationFrame(quadro); else ligado = false;
  }
  const acorda = () => { if (!ligado && sala && vista) { ligado = true; vez = performance.now(); requestAnimationFrame(quadro); } };
  const curto = a => Math.atan2(Math.sin(a), Math.cos(a)), base = () => w < h ? 88 : 78;
  const poe = t => { mat.uniforms.a.value = mat.uniforms.b.value; mat.uniforms.b.value = t; mat.uniforms.k.value = 0; troca = { k: 0 }; acorda(); };
  let pedido = 0;
  async function vai(id, porta) {
    const meu = ++pedido; if (id === sala) return; const pronto = foto(`v-${id}-p.webp`);
    if (porta && !quieto) { const [y, a] = angulo(SALAS[sala].p, porta); await new Promise(ok => { anda = { t: 0, s: 0.45, y0: yaw, dy: curto(y - yaw), a0: alt, a1: a * 0.6, f0: fov, f1: 46, fim: ok }; acorda(); }); }
    let t; try { t = await pronto; } catch { return; } if (meu !== pedido) return;
    sala = id; const s = SALAS[id], [y, a] = angulo(s.p, s.olha); yaw = y; alt = a * 0.6; vy = va = 0; fov = base(); const lado = quieto ? 0 : 0.5; anda = { t: 0, s: 1.9, y0: y - lado, dy: lado, a0: alt, a1: alt, f0: base(), f1: base() };
    marcas.replaceChildren(); itens = [...s.portas.map(q => { const b = document.createElement('button'); b.type = 'button'; b.className = 'v-porta'; b.textContent = nomes[q[3]]; b.onclick = () => vai(q[3], q); return { q, b }; }), ...s.pinos.map(q => { const b = document.createElement('span'); b.className = 'v-pino'; b.textContent = q[3]; return { q, b }; })];
    for (const i of itens) { const c = document.createElement('div'); c.append(i.b); marcas.append(c); i.b = c; }
    poe(t); onSala?.(id, yaw, false);
    if (!LEVE) foto(`v-${id}.webp`).then(g => { if (sala === id) { mat.uniforms.b.value = g; acorda(); } }).catch(() => {}); // versão em alta, por cima
  }
  new ResizeObserver(() => { w = tela.clientWidth; h = tela.clientHeight; if (!w || !h) return; r.setSize(w, h, false); if (!anda) fov = base(); acorda(); }).observe(tela);
  new IntersectionObserver(es => { const e = es.at(-1); vista = e.isIntersecting; acorda(); }).observe(caixa);
  tela.addEventListener('pointerdown', e => { puxa = { x: e.clientX, y: e.clientY, t: e.timeStamp }; anda = null; vy = va = 0; tela.setPointerCapture(e.pointerId); caixa.classList.add('mexeu'); });
  tela.addEventListener('pointermove', e => { if (!puxa) return; const g = fov * G / h, dx = (e.clientX - puxa.x) * g, dy = (e.clientY - puxa.y) * g, dt = Math.max(0.008, (e.timeStamp - puxa.t) / 1000); yaw += dx; alt = Math.max(-0.9, Math.min(0.9, alt + dy)); vy = dx / dt * 0.6; va = dy / dt * 0.6; puxa = { x: e.clientX, y: e.clientY, t: e.timeStamp }; acorda(); });
  for (const n of ['pointerup', 'pointercancel']) tela.addEventListener(n, e => { if (puxa && e.timeStamp - puxa.t > 80) vy = va = 0; puxa = null; acorda(); });
  tela.addEventListener('keydown', e => { const k = { ArrowLeft: [0.3, 0], ArrowRight: [-0.3, 0], ArrowUp: [0, 0.15], ArrowDown: [0, -0.15] }[e.key]; if (!k) return; e.preventDefault(); anda = { t: 0, s: 0.25, y0: yaw, dy: k[0], a0: alt, a1: Math.max(-0.9, Math.min(0.9, alt + k[1])), f0: fov, f1: fov }; caixa.classList.add('mexeu'); acorda(); });
  return { vai, estado: () => ({ sala, yaw, alt }), olhar: (y, a) => { anda = null; yaw = y; alt = a; acorda(); } };
}
