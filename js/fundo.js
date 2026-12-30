// Fundo da abertura: começa igual ao último quadro do vídeo e a câmera desce até enquadrar o Hub, com a recepção e o coworking à vista.
// É separado do prédio completo para abrir rápido, até no celular.
import { THREE, LEVE, picture } from './kit.js';
import { createFacade } from './facade.js';

const X = 21.5, FACE = X + 0.22, PE = matchMedia('(max-width:900px) and (orientation:portrait)');
const DIREITA = 0, ESQUERDA = 7.8, CHAO = 0, TOPO = 7.3; // limites do Hub na fachada, em metros

export async function criaFundo(tela, area) {
  const r = new THREE.WebGLRenderer({ canvas: tela, antialias: true }); let nitidez = Math.min(devicePixelRatio || 1, LEVE ? 1.25 : 1.5); r.setPixelRatio(nitidez); r.setClearColor(0x0d0f16);
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), f = await createFacade(X, true); cena.add(f.group); cam.matrixAutoUpdate = true;
  // brilhos: letreiro, porta e calçada
  const halo = picture(128, 128, (g, w) => { const d = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.4, 'rgba(255,255,255,.35)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, w, w); });
  const brilhos = [[FACE + 0.12, 6.15, 3.95, 7, 3.4, 0x35e06a, 0.2, 0], [FACE + 0.12, 1.5, 2.1, 6.4, 4.2, 0xffc277, 0.16, 0], [X + 1.5, 0.03, 2.2, 8, 4.6, 0xffb765, 0.34, 1]].map(([x, y, z, w, h, cor, forca, deitado]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: halo, color: cor, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.position.set(x, y, z); if (deitado) m.rotation.set(-Math.PI / 2, 0, Math.PI / 2); else m.rotation.y = Math.PI / 2; m.renderOrder = 9; cena.add(m); return { m, forca };
  });
  const p0 = f.drone.position.clone(), q0 = f.drone.quaternion.clone(), p1 = new THREE.Vector3(X + 17.2, 4.8, 3.9), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)); let w = 1, h = 1, A, B;
  // A = o mesmo recorte que o CSS faz na foto; B = o Hub inteiro à direita do texto (ou em cima dele, no celular). [foco, centro x, centro y] em pixels
  function mede() {
    w = area.clientWidth; h = area.clientHeight; if (!w || !h) return; r.setSize(w, h, false);
    const H = PE.matches ? h * 0.64 : Math.max(h, w * 9 / 16), W = H * 16 / 9; A = [1610 * H / 1080, W / 2 - (W - w) * (PE.matches ? 0.36 : 0.5), PE.matches ? H / 2 : h / 2];
    const m = PE.matches ? Math.min(w * 0.94 / (ESQUERDA - DIREITA), h * 0.46 / TOPO) : Math.min(h * 0.86 / TOPO, w * 0.57 / (ESQUERDA - DIREITA)); // pixels por metro na fachada
    B = PE.matches ? { m, x: w / 2 + (ESQUERDA - DIREITA) / 2 * m, y: h * 0.1 + TOPO * m } : { m, x: w * 0.985, y: Math.min(h * 0.95, h * 0.5 + TOPO * m * 0.56) }; // onde fica, na tela, o pé direito do Hub
  }
  new ResizeObserver(() => { mede(); mexe?.(); }).observe(area); mede();
  function camera(e, x, y, perto) { // e: 0 = foto, 1 = de frente para o Hub; perto: avanço até a porta quando a pessoa entra
    cam.position.lerpVectors(p0, p1, e); cam.quaternion.slerpQuaternions(q0, q1, e); cam.position.z += x * 2.6 * e; cam.position.y += y * 0.7 * e; cam.position.x -= perto * 5;
    const D = 17.2 - 0.22, z = 3.9 + x * 2.6, alt = 4.8 + y * 0.7, b = B.m * D, fx = Math.exp(Math.log(A[0]) * (1 - e) + Math.log(b) * e), cx = A[1] + (B.x - B.m * (z - DIREITA) - A[1]) * e, cy = A[2] + (B.y - B.m * (alt - CHAO) - A[2]) * e, n = 0.5, k = n / fx;
    cam.projectionMatrix.makePerspective(-cx * k, (w - cx) * k, cy * k, (cy - h) * k, n, 400); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    f.acende(e); for (const q of brilhos) q.m.material.opacity = q.forca * e;
  }
  const suave = t => t * t * t * (t * (t * 6 - 15) + 10);
  let vista = true, rodando = false, ultimo = 0, chega = 0, sai = 0, mexendo = true, mx = 0, my = 0, x = 0, y = 0, puxa = null, giro = 0, parado = false, antes = 0, tempos = [];
  const dentro = () => document.body.classList.contains('passeio'), livre = () => vista && !document.hidden && (dentro() ? sai < 1 : (!parado && mexendo) || sai > 0);
  // aparelho que não acompanha: primeiro baixa a resolução, depois para e fica como imagem, já no enquadramento final
  function folego(t) {
    const d = t - antes; antes = t; if (d > 400) return; tempos.push(d); if (tempos.length < 30) return;
    const meio = tempos.sort((a, b) => a - b)[15]; tempos = []; if (meio < 45) return;
    if (nitidez > 0.8) { nitidez = Math.max(0.75, nitidez * 0.6); r.setPixelRatio(nitidez); mede(); } else if (chega === 1) parado = true;
  }
  function quadro(t) {
    if (!livre()) { rodando = false; return; } requestAnimationFrame(quadro); if (LEVE && t - ultimo < 30) return; folego(t); const dt = Math.min(0.1, (t - ultimo) / 1000); ultimo = t; 
    chega = Math.min(1, chega + dt / 3.6); sai = dentro() ? Math.min(1, sai + dt / 0.9) : 0;
    if (!puxa) giro *= Math.exp(-dt * 0.5);
    const ax = Math.max(-1, Math.min(1, mx * 0.8 + giro)), ay = my * 0.7, k = 1 - Math.exp(-dt * (puxa ? 9 : 2.6)); x += (ax - x) * k; y += (ay - y) * k;
    mexendo = chega < 1 || sai > 0 || !!puxa || Math.abs(ax - x) + Math.abs(ay - y) + Math.abs(giro) > 0.002; // parada, a fachada não gasta nada do aparelho
    camera(suave(chega), x, y, sai * sai); r.render(cena, cam);
  }
  const acorda = () => { if (!rodando && livre()) { rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); } };
  const mexe = () => { mexendo = true; acorda(); };
  new IntersectionObserver(([e]) => { vista = e.isIntersecting; acorda(); }).observe(area); document.addEventListener('visibilitychange', acorda); new MutationObserver(acorda).observe(document.body, { attributeFilter: ['class'] });
  if (!LEVE) addEventListener('pointermove', e => { mx = 1 - e.clientX / innerWidth * 2; my = 1 - e.clientY / innerHeight * 2; mexe(); }, { passive: true });
  area.addEventListener('pointerdown', e => { if (!dentro()) { puxa = { x: e.clientX, g: giro }; mexe(); } });
  addEventListener('pointermove', e => { if (puxa) giro = Math.max(-1.4, Math.min(1.4, puxa.g + (e.clientX - puxa.x) / area.clientWidth * 2.6)); }, { passive: true });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { puxa = null; });
  camera(0, 0, 0, 0); r.render(cena, cam); acorda(); requestAnimationFrame(() => tela.classList.add('on'));
  return { teste: (e, a, b) => { vista = false; setTimeout(() => { camera(e, a, b, 0); r.render(cena, cam); }, 200); } };
}
