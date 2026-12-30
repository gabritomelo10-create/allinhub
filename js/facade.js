// Fachada modelada de verdade, com a luz já calculada e gravada nas texturas: bonita e leve de desenhar.
// O enquadramento inicial é o mesmo do último quadro do vídeo do drone.
import { THREE, LEVE } from './kit.js';

const PW = 1920, PH = 1080, FOCO = 1610, CEU = 316; // foco da câmera do drone, em pixels; altura da faixa de céu
export const ARQUIVOS = [...['perto', 'longe'].map(n => `assets/fachada-${n}${LEVE ? '-p' : ''}.webp?v=1`), 'assets/fachada-ceu.webp', 'assets/fachada-dentro.webp?v=1', 'assets/fachada.bin?v=1'];
// as imagens são abertas fora da linha principal, para a página não engasgar
const tex = src => new Promise((ok, no) => { const l = new THREE.ImageBitmapLoader(); l.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' }); l.load(src, b => { const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; ok(t); }, undefined, no); });
const TIPO = { uint16: Uint16Array, uint8: Uint8Array };

// abertura: true monta também a recepção e o coworking por trás dos vidros, para o fundo da página
export async function createFacade(X, abertura = false) {
  const [perto, longe, ceuT, dentro, bin] = await Promise.all([...ARQUIVOS.slice(0, 3).map(tex), abertura ? tex(ARQUIVOS[3]) : null, fetch(ARQUIVOS[4]).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); })]);
  const n = new DataView(bin).getUint32(0, true), partes = Object.fromEntries(JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, n))).map(p => [p.n, { ...p, a: new TIPO[p.t](bin, 4 + n + p.o, p.c) }]));
  const drone = new THREE.PerspectiveCamera(2 * Math.atan(PH / 2 / FOCO) * 180 / Math.PI, PW / PH, 1, 400);
  drone.position.set(X + 24.5, 9, 4.6); drone.rotation.set(-0.1755, Math.PI / 2, 0, 'YXZ'); drone.updateMatrixWorld(); drone.updateProjectionMatrix();
  const group = new THREE.Group(), F = X + 0.22, luzes = [];
  const basico = o => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, ...o }); luzes.push(m); return m; };
  const peca = (q, m, cor) => { const g = new THREE.BufferGeometry(), p = partes[q + 'p']; g.setAttribute('position', new THREE.BufferAttribute(p.a, 3, true)); g.setIndex(new THREE.BufferAttribute(partes[q + 'i'].a, 1)); if (cor) g.setAttribute('color', new THREE.BufferAttribute(partes[q + 'c'].a, 3, true)); else g.setAttribute('uv', new THREE.BufferAttribute(partes[q + 'u'].a, 2, true)); const o = new THREE.Mesh(g, m); o.position.set(p.lo[0] - 21.5 + X, p.lo[1], p.lo[2]); o.scale.set(...p.d); o.frustumCulled = false; group.add(o); return o; };
  peca('A', basico({ map: perto })); peca('E', basico({ map: longe })); peca('F', basico({ vertexColors: true }), true);
  // projeta uma imagem em um plano, vista de uma câmera fixa
  const projeta = (map, cam, corte, luz, x, z0, z1, y0, y1) => {
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: map }, pv: { value: new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse) }, corte: { value: corte }, luz }, vertexShader: 'uniform mat4 pv; varying vec4 q; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); q = pv * w; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D map; uniform float corte, luz; varying vec4 q; void main(){ vec2 u = q.xy / q.w * 0.5 + 0.5; u.y = 1.0 - (1.0 - u.y) / corte; if (corte < 1.0) u.x += 0.16 * luz; vec3 c = texture2D(map, clamp(u, 0.004, 0.996)).rgb; if (corte < 1.0) c = mix(vec3(0.006, 0.008, 0.009), c * (1.0 + 1.5 * luz), smoothstep(-0.03, 0.05, u.y)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}` });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x, y0, z0, x, y0, z1, x, y1, z1, x, y0, z0, x, y1, z1, x, y1, z0], 3)); const o = new THREE.Mesh(g, m); o.frustumCulled = false; group.add(o); return o;
  };
  const noite = { value: abertura ? 0 : 1 }; projeta(ceuT, drone, CEU / PH, noite, -80, -260, 260, -60, 160);
  if (abertura) { // nosso prédio por dentro, visto da rua, recuado atrás dos vidros
    const o = new THREE.PerspectiveCamera(), k = 0.5 / 16.98; o.position.set(X + 17.2, 4.8, 3.9); o.rotation.set(0, Math.PI / 2, 0); o.updateMatrixWorld(); o.projectionMatrix.makePerspective(-5.1 * k, 5.1 * k, 1.6 * k, -5.2 * k, 0.5, 200);
    projeta(dentro, o, 1, noite, F - 3.4, -2.2, 9.6, -1.3, 6.5);
    const escuro = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.7), basico({ color: 0x0b0a0a })); escuro.rotation.y = Math.PI / 2; escuro.position.set(F - 0.2, 1.65, -12.45); group.add(escuro);
    const quina = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.8), escuro.material); quina.position.set(F - 0.65, 5.3, -0.1); group.add(quina);
    // porta de vidro fechada
    const ferro = basico({ color: 0x17130f }), inox = basico({ color: 0xb9b4aa }), caixa = (m, x0, y0, z0, x1, y1, z1) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); group.add(b); };
    for (const z of [1.65, 3.05]) caixa(ferro, F - 0.05, 0.05, z - 0.018, F, 2.7, z + 0.018); caixa(ferro, F - 0.05, 2.22, 0.28, F, 2.26, 4.5); for (const z of [1.53, 1.77]) caixa(inox, F + 0.03, 0.85, z - 0.012, F + 0.055, 1.45, z + 0.012);
  }
  const claro = luzes.map(m => m.color.clone());
  return {
    group, drone, texturas: [perto, longe, ceuT, dentro].filter(Boolean),
    // de frente para o Hub: é daqui que começa a entrada no prédio
    fov: (w, h) => 2 * Math.atan(Math.max(9, 9 * h / w) / 2 / 16.98) * 180 / Math.PI,
    pose: cam => { cam.position.set(X + 17.2, 4.1, 3.9); cam.rotation.set(0, Math.PI / 2, 0); },
    fade: () => {},
    // do escuro do vídeo (0) para a noite iluminada (1)
    acende: t => { noite.value = t; luzes.forEach((m, i) => m.color.copy(claro[i]).multiplyScalar(0.72 + 0.28 * t)); },
    show: (on, ext, doors) => { group.visible = on; const d = doors.map(v => v.p); for (const c of ext.children) if (!d.includes(c)) c.visible = !on; },
  };
}
