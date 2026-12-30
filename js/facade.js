// Fachada do voo de entrada: o último quadro do vídeo projetado sobre volumes 3D.
// Vista do ponto do drone, a cena é idêntica à foto; ao descer, ganha profundidade de verdade.
import { THREE, LEVE } from './kit.js';

const PW = 1920, PH = 1080, FOCO = 1610; // foco em pixels, tirado das linhas da foto
const tex = src => new Promise((ok, no) => new THREE.TextureLoader().load(src, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, no));

// abertura: true monta também a recepção e o coworking por trás dos vidros, para o fundo da página
export async function createFacade(X, abertura = false) {
  const [limpa] = await Promise.all([LEVE ? 'fachada-hd-p.jpg' : 'fachada-hd.jpg'].map(n => tex(`assets/${n}`)));
  const drone = new THREE.PerspectiveCamera(2 * Math.atan(PH / 2 / FOCO) * 180 / Math.PI, PW / PH, 1, 400);
  drone.position.set(X + 24.5, 9, 4.6); drone.rotation.set(-0.1755, Math.PI / 2, 0, 'YXZ'); drone.updateMatrixWorld(); drone.updateProjectionMatrix();
  const pv = new THREE.Matrix4().multiplyMatrices(drone.projectionMatrix, drone.matrixWorldInverse);
  const luz = { value: abertura ? 0 : 1 }; // 0 = igual à foto, 1 = mais clara
  const mat = (map, vista = pv) => new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, pv: { value: vista }, luz: vista === pv ? luz : { value: 0 }, sobe: { value: 0 }, some: { value: 1 } }, side: THREE.DoubleSide,
    vertexShader: 'uniform mat4 pv; varying vec4 q; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); q = pv * w; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D map; uniform float some, luz, sobe; varying vec4 q; void main(){ vec2 u = q.xy / q.w * 0.5 + 0.5; u.y -= sobe; float a = some; vec3 c = texture2D(map, clamp(u, 0.001, 0.999)).rgb; c = mix(c, c * 3.7 / (1.0 + c * 2.4), luz); gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n}`,
  });
  const group = new THREE.Group(), base = mat(limpa), porta = mat(limpa); porta.transparent = true;
  const quad = (m, a, b, c, d, order = 0) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; group.add(q); return q; };
  const wall = (m, x, z0, z1, y0, y1, o) => quad(m, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], o), chao = (m, y, x0, x1, z0, z1) => quad(m, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]);
  const F = X + 0.22, TOPO = 7.3, V = [0.28, 4.05, 2.78]; // parede, altura do prédio, vão da entrada iluminada
  const ceu = mat(limpa); wall(ceu, -80, -260, 260, -60, 160);
  // as duas janelas do coworking, embaixo da placa: cantos tirados da foto
  const raio = new THREE.Vector3(), ponto = (px, py) => { raio.set(px / PW * 2 - 1, 1 - py / PH * 2, 0.5).unproject(drone).sub(drone.position); return raio.multiplyScalar((F - drone.position.x) / raio.x).add(drone.position).clone(); };
  const J = [[766, 520, 990, 604], [1006, 520, 1246, 604]].map(([a, b, c, d]) => { const p = ponto(a, b), q = ponto(c, d); return [q.z, p.z, q.y, p.y]; }), JB = Math.max(J[0][2], J[1][2]), JT = Math.min(J[0][3], J[1][3]);
  wall(base, F, V[1], 60, -0.3, JB); wall(base, F, -60, V[0], -0.3, JB); wall(base, F, -60, 60, JT, TOPO); wall(base, F, J[0][1], 60, JB, JT); wall(base, F, J[1][1], J[0][0], JB, JT); wall(base, F, -60, J[1][0], JB, JT); wall(base, F, V[0], V[1], V[2], JB); wall(base, F, V[0], V[1], -0.3, 0);
  chao(base, TOPO, -3, F, -60, 60); // telhado
  const vao = wall(porta, F, V[0], V[1], 0, V[2], 3), filme = mat(limpa); filme.transparent = true; for (const [a, b] of J) wall(filme, F, a, b, JB, JT, 3);
  if (abertura) { // imagem do nosso 3D, tirada da rua, projetada atrás dos vidros
    const o = new THREE.PerspectiveCamera(), k = 0.5 / 16.98; o.position.set(X + 17.2, 4.8, 3.9); o.rotation.set(0, Math.PI / 2, 0); o.updateMatrixWorld(); o.projectionMatrix.makePerspective(-5.1 * k, 5.1 * k, 1.6 * k, -5.2 * k, 0.5, 200);
    const d = mat(await tex('assets/fachada-dentro.jpg'), new THREE.Matrix4().multiplyMatrices(o.projectionMatrix, o.matrixWorldInverse));
    wall(d, F - 3.4, -2.2, 9.6, -1.3, 6.5); // uma tela só, recuada: os móveis não deformam quando a câmera anda
    const ferro = new THREE.MeshBasicMaterial({ color: 0x14100d, side: THREE.DoubleSide, toneMapped: false }); for (const z of [1.52, 2.78]) wall(ferro, F - 0.03, z - 0.025, z + 0.025, 0, V[2]); wall(ferro, F - 0.03, V[0], V[1], 2.2, 2.24); wall(ferro, F - 0.03, V[0], V[1], 0, 0.05);
    wall(new THREE.MeshBasicMaterial({ color: 0x1a120d, side: THREE.DoubleSide, toneMapped: false }), F + 0.01, V[1], 13.55, 2.2, 2.75);
    wall(new THREE.MeshBasicMaterial({ color: 0x070707, side: THREE.DoubleSide, toneMapped: false }), F + 0.02, 4.6, 7.66, 1.93, 2.75); // sob a marquise a foto não enxerga a parede
  }
  // marquise
  const M = X + 2.4, Z = 8.6; wall(base, M, -60, Z, 2.72, 3.3); quad(base, [M, 3.3, -60], [M, 3.3, Z], [F, 3.55, Z], [F, 3.55, -60]); quad(base, [M, 2.72, Z], [M, 3.3, Z], [F, 3.55, Z], [F, 2.72, Z]);
  const sob = new THREE.MeshBasicMaterial({ color: 0x1b1310, side: THREE.DoubleSide, toneMapped: false }); chao(sob, 2.72, F, M, -60, Z);
  // calçada e estacionamento
  chao(base, 0, X, X + 2.45, -60, 60); wall(base, X + 2.45, -60, 60, -0.2, 0); chao(base, -0.2, X + 2.45, X + 80, -60, 60);
  if (!abertura) { vao.visible = false; filme.uniforms.some.value = 0.32; }
  return {
    group,
    drone,
    // de frente para o Hub: é daqui que começa a entrada no prédio
    fov: (w, h) => 2 * Math.atan(Math.max(9, 9 * h / w) / 2 / 16.98) * 180 / Math.PI,
    pose: cam => { cam.position.set(X + 17.2, 4.1, 3.9); cam.rotation.set(0, Math.PI / 2, 0); },
    fade: () => {},
    // da foto (0) para a cena clara, com o interior aparecendo (1)
    acende: t => { luz.value = t; ceu.uniforms.sobe.value = -0.03 * t; porta.uniforms.some.value = 1 - t; vao.visible = t < 1; filme.uniforms.some.value = 1 - 0.68 * t; },
    show: (on, ext, doors) => { group.visible = on; const d = doors.map(v => v.p); for (const c of ext.children) if (!d.includes(c)) c.visible = !on; },
  };
}
