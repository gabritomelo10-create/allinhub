// Fundo da abertura: a fachada em 3D, sempre em movimento leve. É separada do prédio completo para abrir rápido, até no celular.
import { THREE, LEVE } from './kit.js';
import { createFacade } from './facade.js';

const FOV = 2 * Math.atan(1080 / 2 / 1610) * 180 / Math.PI, PE = matchMedia('(max-width:900px) and (orientation:portrait)');
const LADO = 3.4, ALTO = 1.1, FOCO = 25; // quanto a câmera anda, em metros, e a distância do ponto para onde ela olha

export async function criaFundo(tela, area) {
  const r = new THREE.WebGLRenderer({ canvas: tela, antialias: true }); let nitidez = Math.min(devicePixelRatio || 1, LEVE ? 1.5 : 1.75); r.setPixelRatio(nitidez); r.setClearColor(0x0d0f16);
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.5, 400), f = await createFacade(21.5); cena.add(f.group);
  f.pose(cam); const p0 = cam.position.clone(), frente = new THREE.Vector3(), alvo = cam.getWorldDirection(frente).multiplyScalar(FOCO).add(p0).clone(), dir = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), cima = new THREE.Vector3(0, 1, 0);
  // o mesmo recorte que o CSS faz na foto: assim a troca da foto para o 3D não dá salto
  function mede() {
    const w = area.clientWidth, h = area.clientHeight; if (!w || !h) return; r.setSize(w, h, false);
    const H = PE.matches ? h * 0.64 : Math.max(h, w * 9 / 16), W = H * 16 / 9; cam.aspect = W / H; cam.setViewOffset(W, H, (W - w) * (PE.matches ? 0.36 : 0.5), PE.matches ? 0 : (H - h) / 2, w, h);
  }
  new ResizeObserver(mede).observe(area); mede();
  let vista = true, rodando = false, ultimo = 0, tempo = 0, vida = 0, mx = 0, my = 0, x = 0, y = 0, puxa = null, giro = 0, parado = false, antes = 0, tempos = [];
  const livre = () => !parado && vista && !document.hidden && (!document.body.classList.contains('passeio') || vida > 0.02);
  // aparelho que não acompanha: primeiro baixa a resolução, depois para e fica como imagem
  function folego(t) {
    const d = t - antes; antes = t; if (d > 400) return; tempos.push(d); if (tempos.length < 30) return;
    const meio = tempos.sort((a, b) => a - b)[15]; tempos = []; if (meio < 45) return;
    if (nitidez > 0.8) { nitidez = Math.max(0.75, nitidez * 0.6); r.setPixelRatio(nitidez); mede(); } else parado = true;
  }
  function quadro(t) {
    if (!livre()) { rodando = false; return; } requestAnimationFrame(quadro); if (LEVE && t - ultimo < 30) return; folego(t); const dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t; tempo += dt;
    const sai = document.body.classList.contains('passeio'); vida += ((sai ? 0 : 1) - vida) * (1 - Math.exp(-dt * (sai ? 9 : 0.9))); // começa igual à foto e ganha vida aos poucos
    if (!puxa) giro *= Math.exp(-dt * 0.5);
    const ax = Math.max(-1, Math.min(1, Math.sin(tempo * 0.36) * 0.62 + mx * 0.5 + giro)), ay = Math.sin(tempo * 0.27) * 0.3 + my * 0.5, k = 1 - Math.exp(-dt * (puxa ? 9 : 2.6)); x += (ax - x) * k; y += (ay - y) * k;
    cam.position.copy(p0).addScaledVector(dir, x * LADO * vida).addScaledVector(cima, y * ALTO * vida); cam.lookAt(alvo); cam.zoom = 1 + 0.09 * vida; cam.updateProjectionMatrix(); r.render(cena, cam);
  }
  const acorda = () => { if (!rodando && livre()) { rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); } };
  new IntersectionObserver(([e]) => { vista = e.isIntersecting; acorda(); }).observe(area); document.addEventListener('visibilitychange', acorda); new MutationObserver(acorda).observe(document.body, { attributeFilter: ['class'] });
  if (!LEVE) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = 1 - e.clientY / innerHeight * 2; }, { passive: true });
  area.addEventListener('pointerdown', e => { if (!document.body.classList.contains('passeio')) puxa = { x: e.clientX, g: giro }; });
  addEventListener('pointermove', e => { if (puxa) giro = Math.max(-1.4, Math.min(1.4, puxa.g - (e.clientX - puxa.x) / area.clientWidth * 2.6)); }, { passive: true });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { puxa = null; });
  r.render(cena, cam); acorda(); requestAnimationFrame(() => tela.classList.add('on'));
  return { teste: (a, b) => { cam.position.copy(p0).addScaledVector(dir, a * LADO).addScaledVector(cima, b * ALTO); cam.lookAt(alvo); cam.zoom = 1.09; cam.updateProjectionMatrix(); vista = false; setTimeout(() => r.render(cena, cam), 200); } };
}
