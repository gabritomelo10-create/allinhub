// Fachada modelada de verdade, com a luz já calculada e gravada nas texturas: bonita e leve de desenhar.
// O enquadramento inicial é o mesmo do último quadro do vídeo do drone.
import { THREE, LEVE } from './kit.js';

const PW = 1920, PH = 1080, FOCO = 1610, CEU = 316; // foco da câmera do drone, em pixels; altura da faixa de céu
export const ARQUIVOS = [...['perto', 'longe'].map(n => `assets/fachada-${n}${LEVE ? '-p' : ''}.webp?v=1`), 'assets/fachada-ceu.webp?v=2', 'assets/fachada-dentro.webp?v=1', 'assets/fachada.bin?v=1', 'assets/ceu-tarde.webp?v=1', 'assets/horizonte.webp?v=1'];
// as imagens são abertas fora da linha principal, para a página não engasgar
const tex = src => new Promise((ok, no) => { const l = new THREE.ImageBitmapLoader(); l.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' }); l.load(src, b => { const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; ok(t); }, undefined, no); });
const TIPO = { uint16: Uint16Array, uint8: Uint8Array };

// abertura: true monta também a recepção e o coworking por trás dos vidros, para o fundo da página
export async function createFacade(X, abertura = false) {
  const [perto, longe, ceuT, marca, simbolo, dentro, tarde, arena, bin] = await Promise.all([...ARQUIVOS.slice(0, 3).map(tex), tex('assets/logo-branca.png'), tex('assets/simbolo.png'), abertura ? tex(ARQUIVOS[3]) : null, abertura ? tex(ARQUIVOS[5]) : null, abertura ? tex(ARQUIVOS[6]) : null, fetch(ARQUIVOS[4]).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); })]);
  const n = new DataView(bin).getUint32(0, true), partes = Object.fromEntries(JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, n))).map(p => [p.n, { ...p, a: new TIPO[p.t](bin, 4 + n + p.o, p.c) }]));
  const drone = new THREE.PerspectiveCamera(2 * Math.atan(PH / 2 / FOCO) * 180 / Math.PI, PW / PH, 1, 400);
  drone.position.set(X + 24.5, 9, 4.6); drone.rotation.set(-0.1755, Math.PI / 2, 0, 'YXZ'); drone.updateMatrixWorld(); drone.updateProjectionMatrix();
  const group = new THREE.Group(), F = X + 0.22, luzes = [];
  const basico = o => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, ...o }); luzes.push(m); return m; };
  const peca = (q, m, cor) => { const g = new THREE.BufferGeometry(), p = partes[q + 'p']; g.setAttribute('position', new THREE.BufferAttribute(p.a, 3, true)); g.setIndex(new THREE.BufferAttribute(partes[q + 'i'].a, 1)); if (cor) g.setAttribute('color', new THREE.BufferAttribute(partes[q + 'c'].a, 3, true)); else g.setAttribute('uv', new THREE.BufferAttribute(partes[q + 'u'].a, 2, true)); const o = new THREE.Mesh(g, m); o.position.set(p.lo[0] - 21.5 + X, p.lo[1], p.lo[2]); o.scale.set(...p.d); o.frustumCulled = false; group.add(o); return o; };
  peca('A', basico({ map: perto })); peca('E', basico({ map: longe })); peca('F', basico({ vertexColors: true }), true);
  const faixa = (pos, cor, idx, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, basico({ vertexColors: true, ...o })); m.frustumCulled = false; group.add(m); return m; };
  // insulfilm preto nas janelas do coworking: o interior aparece só como uma sugestão, com um leve reflexo do céu em cima
  faixa([F - 0.03, 3.6, 0.16, F - 0.03, 3.6, 7.62, F - 0.03, 5.05, 7.62, F - 0.03, 5.05, 0.16], [0.002, 0.002, 0.003, 0.002, 0.002, 0.003, 0.005, 0.007, 0.011, 0.005, 0.007, 0.011], [0, 1, 2, 0, 2, 3], { transparent: true, opacity: 0.93, depthWrite: false }).renderOrder = 4;
  // telão de LED ao lado da porta: a marca do Hub em loop de 10 segundos, desenhada na hora, sem baixar vídeo
  const relogio = { value: 0 }, led = new THREE.Mesh(new THREE.PlaneGeometry(2.92, 2.74), new THREE.ShaderMaterial({ uniforms: { t: relogio, marca: { value: marca }, simbolo: { value: simbolo } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t; uniform sampler2D marca, simbolo; varying vec2 u;
float arte(sampler2D m, vec2 p, float larg, float prop){ vec2 q = p / vec2(larg, larg / prop) + 0.5; vec2 d = step(vec2(0.0), q) * step(q, vec2(1.0)); return texture2D(m, clamp(q, 0.0, 1.0)).a * d.x * d.y; }
void main(){
  vec2 p = (u - 0.5) * vec2(2.92, 2.6); float f = fract(t / 10.0), g = 6.2831853 * f, dg = p.x * 0.55 + p.y;
  float ondas = 0.5 + 0.5 * sin(dg * 3.2 - g * 3.0), fio = smoothstep(0.985, 1.0, sin((p.x * 0.55 + abs(fract(p.x * 0.45 + 0.5) - 0.5) * 1.6 - p.y) * 7.0 + g * 4.0));
  vec3 escuro = mix(vec3(0.0, 0.028, 0.012), vec3(0.0, 0.13, 0.05), ondas) + vec3(0.05, 0.5, 0.1) * fio * 0.35;
  vec3 claro = mix(vec3(0.03, 0.36, 0.07), vec3(0.12, 0.62, 0.12), ondas) + fio * 0.1;
  float corre = dg / 2.1; // cortina na diagonal, troca a cena duas vezes por volta
  float cena = smoothstep(corre - 0.03, corre + 0.03, mix(-1.2, 1.2, smoothstep(0.42, 0.5, f))) * (1.0 - smoothstep(corre - 0.03, corre + 0.03, mix(-1.2, 1.2, smoothstep(0.92, 1.0, f))));
  float cresce = 1.0 + 0.05 * sin(g), a = arte(marca, p, 2.35 * cresce, 3.519), b = arte(simbolo, p, 2.0 * (1.0 + 0.05 * cos(g)), 1.76);
  float brilho = exp(-pow((dg - mix(-3.0, 3.0, fract(f * 2.0) * 1.4 - 0.1)) * 3.0, 2.0));
  vec3 c = mix(mix(escuro, vec3(0.92), a), mix(claro, vec3(0.95), b), cena) + brilho * 0.16 * vec3(0.5, 1.0, 0.5);
  vec2 k = smoothstep(vec2(0.0), vec2(0.012), u) * smoothstep(vec2(0.0), vec2(0.012), 1.0 - u); gl_FragColor = vec4(c * k.x * k.y, 1.0);
  #include <colorspace_fragment>
}` })); led.rotation.y = Math.PI / 2; led.position.set(F + 0.1, 1.38, 6.1); led.frustumCulled = false; led.onBeforeRender = () => { relogio.value = performance.now() / 1000 % 10; }; group.add(led);
  // luz verde do telão na calçada
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: relogio }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float t; varying vec2 u; void main(){ float d = u.y * u.y * (1.0 - smoothstep(0.1, 0.5, abs(u.x - 0.5))); float s = smoothstep(4.4, 5.0, t) * (1.0 - smoothstep(9.4, 10.0, t)); gl_FragColor = vec4(vec3(0.12, 0.55, 0.14) * d * (0.18 + 0.3 * s), 1.0); }' })); m.rotation.set(-Math.PI / 2, 0, 0); const g = new THREE.Group(); g.add(m); g.rotation.y = Math.PI / 2; g.position.set(F + 1.2, 0.02, 6.1); m.renderOrder = 5; group.add(g); }
  // telha ondulada da marquise
  { const pos = [], cor = [], idx = []; let n = 0; for (let z = -14; z < 8.56; z += 0.03, n += 2) { const f = z * Math.PI / 0.18, y = 0.03 * Math.sin(f), c = 0.011 + 0.017 * (0.5 + 0.5 * Math.cos(f)) ** 2, v = Math.exp(-((z - 4) ** 2) / 5) * 0.012; pos.push(F, 3.525 + y, z, X + 2.53, 3.325 + y, z); cor.push(c, c * 0.95 + v, c * 0.9, c * 0.7, c * 0.66 + v * 0.3, c * 0.62); if (n) idx.push(n - 2, n - 1, n + 1, n - 2, n + 1, n); } faixa(pos, cor, idx); }
  // projeta uma imagem em um plano, vista de uma câmera fixa
  const projeta = (map, cam, corte, luz, x, z0, z1, y0, y1) => {
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: map }, pv: { value: new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse) }, corte: { value: corte }, luz }, vertexShader: 'uniform mat4 pv; varying vec4 q; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); q = pv * w; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D map; uniform float corte, luz; varying vec4 q; void main(){ vec2 u = q.xy / q.w * 0.5 + 0.5; u.y = 1.0 - (1.0 - u.y) / corte; if (corte < 1.0) u.x = abs(u.x + 0.16 * luz); vec3 c = texture2D(map, clamp(u, 0.004, 0.996)).rgb; if (corte < 1.0) c = mix(vec3(0.006, 0.008, 0.009), c * (1.0 + 1.5 * luz), smoothstep(-0.03, 0.05, u.y)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}` });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x, y0, z0, x, y0, z1, x, y1, z1, x, y0, z0, x, y1, z1, x, y1, z0], 3)); const o = new THREE.Mesh(g, m); o.frustumCulled = false; group.add(o); return o;
  };
  const noite = { value: abertura ? 0 : 1 }; if (!abertura) projeta(ceuT, drone, CEU / PH, noite, -80, -260, 260, -60, 160);
  if (abertura) { // nosso prédio por dentro, visto da rua, recuado atrás dos vidros
    const o = new THREE.PerspectiveCamera(), k = 0.5 / 16.98; o.position.set(X + 17.2, 4.8, 3.9); o.rotation.set(0, Math.PI / 2, 0); o.updateMatrixWorld(); o.projectionMatrix.makePerspective(-5.1 * k, 5.1 * k, 1.6 * k, -5.2 * k, 0.5, 200);
    projeta(dentro, o, 1, noite, F - 3.4, -2.2, 9.6, -1.3, 6.5);
    const escuro = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.7), basico({ color: 0x0b0a0a })); escuro.rotation.y = Math.PI / 2; escuro.position.set(F - 0.2, 1.65, -12.45); group.add(escuro);
    const quina = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.8), escuro.material); quina.position.set(F - 0.65, 5.3, -0.1); group.add(quina);
    // porta de vidro fechada
    const ferro = basico({ color: 0x17130f }), inox = basico({ color: 0xb9b4aa }), caixa = (m, x0, y0, z0, x1, y1, z1) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); group.add(b); };
    for (const z of [1.65, 3.05]) caixa(ferro, F - 0.05, 0.05, z - 0.018, F, 2.7, z + 0.018); caixa(ferro, F - 0.05, 2.22, 0.28, F, 2.26, 4.5); for (const z of [1.53, 1.77]) caixa(inox, F + 0.03, 0.85, z - 0.012, F + 0.055, 1.45, z + 0.012);
  }
  // céu do fim de tarde e a Arena da Amazônia. É uma Arena só: começa onde ela aparece no vídeo e desliza até o lugar final, acompanhando a câmera
  let horizonte; if (abertura) {
    const plano = (map, ordem, pai) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); o.renderOrder = ordem; o.frustumCulled = false; pai.add(o); return o; };
    const ceu = plano(tarde, -3, group), estadio = new THREE.Group(), mata = plano(null, -2, estadio); plano(arena, -1, estadio); group.add(estadio);
    for (const i of [0, 1, 2, 3]) { const o = plano(arena, -1, estadio), uv = o.geometry.attributes.uv; for (let n = 0; n < 4; n++) { const u = uv.getX(n); uv.setX(n, (i % 2 ? u : 1 - u) * 0.24 + 0.76); } o.scale.x = 0.24; o.position.x = 0.62 + i * 0.24; }
    // acima: a fileira de árvores continua para a direita
    mata.material.color.setRGB(0.0022, 0.0032, 0.0036); mata.scale.set(3.4, 1.74, 1); mata.position.y = -1.28;
    const v = new THREE.Vector3(), q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), fim = {}, LONGE = 190;
    const final = (d, z, y0, larg, alt) => { const k = (d + 16.98) / 16.98; return { p: new THREE.Vector3(F - d, 4.8 + (y0 + alt / 2 - 4.8) * k, 3.9 + (z - 3.9) * k), l: larg * k, a: alt * k }; };
    // foto: centro e tamanho no quadro de 1920 x 1080 do vídeo; A e L: foco e centro da imagem no começo e agora, em pixels
    const leva = (o, f, [x, y, l, a], A, L, cam, e) => { const s = A[0] / 1610 / L[0] * LONGE, sx = A[1] + (x - 960) * A[0] / 1610 - L[1], sy = A[2] + (y - 540) * A[0] / 1610 - L[2];
      v.set(sx / L[0] * LONGE, -sy / L[0] * LONGE, -LONGE).applyQuaternion(cam.quaternion).add(cam.position); o.position.lerpVectors(v, f.p, e); o.quaternion.slerpQuaternions(cam.quaternion, q1, e); o.scale.set(Math.exp(Math.log(l * s) * (1 - e) + Math.log(f.l) * e), Math.exp(Math.log(a * s) * (1 - e) + Math.log(f.a) * e), 1); };
    horizonte = {
      em: (pe, z, base) => { fim.ceu = final(68, 3.9, base - 0.4, pe ? 34 : 60, pe ? 27 : 16); fim.arena = final(60, z, base, 23, 2.3); },
      move: (A, L, cam, e) => { leva(ceu, fim.ceu, [960, -170, 3600, 960], A, L, cam, e); leva(estadio, fim.arena, [0, 200, 2133, 213], A, L, cam, e); },
    };
  }
  const claro = luzes.map(m => m.color.clone());
  return {
    group, drone, horizonte, texturas: [perto, longe, ceuT, marca, simbolo, dentro, tarde, arena].filter(Boolean),
    // de frente para o Hub: é daqui que começa a entrada no prédio
    fov: (w, h) => 2 * Math.atan(Math.max(9, 9 * h / w) / 2 / 16.98) * 180 / Math.PI,
    pose: cam => { cam.position.set(X + 17.2, 4.1, 3.9); cam.rotation.set(0, Math.PI / 2, 0); },
    fade: () => {},
    // do escuro do vídeo (0) para a noite iluminada (1)
    acende: t => { noite.value = t; luzes.forEach((m, i) => m.color.copy(claro[i]).multiplyScalar(0.72 + 0.28 * t)); },
    show: (on, ext, doors) => { group.visible = on; const d = doors.map(v => v.p); for (const c of ext.children) if (!d.includes(c)) c.visible = !on; },
  };
}
