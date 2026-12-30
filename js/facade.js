// Fachada do voo de entrada: o último quadro do vídeo projetado sobre volumes 3D.
// Vista do ponto do drone, a cena é idêntica à foto; ao descer, ganha profundidade de verdade.
import { THREE } from './kit.js';

const PW = 1920, PH = 1080, FOCO = 1610; // foco em pixels, tirado das linhas da foto
const tex = src => new Promise((ok, no) => new THREE.TextureLoader().load(src, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, no));

export async function createFacade(X) {
  const [foto, limpa, masc] = await Promise.all(['fachada-noite.jpg', 'fachada-limpa.jpg', 'fachada-mascara.png'].map(n => tex(`assets/${n}`))); masc.colorSpace = THREE.NoColorSpace;
  const drone = new THREE.PerspectiveCamera(2 * Math.atan(PH / 2 / FOCO) * 180 / Math.PI, PW / PH, 1, 400);
  drone.position.set(X + 24.5, 9, 4.6); drone.rotation.set(-0.1755, Math.PI / 2, 0, 'YXZ'); drone.updateMatrixWorld(); drone.updateProjectionMatrix();
  const pv = new THREE.Matrix4().multiplyMatrices(drone.projectionMatrix, drone.matrixWorldInverse);
  const mat = (map, canal) => new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, masc: { value: masc }, pv: { value: pv }, some: { value: 1 }, canal: { value: canal || new THREE.Vector3() } }, transparent: !!canal, side: THREE.DoubleSide,
    vertexShader: 'uniform mat4 pv; varying vec4 q; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); q = pv * w; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D map, masc; uniform float some; uniform vec3 canal; varying vec4 q; void main(){ vec2 u = q.xy / q.w * 0.5 + 0.5; float a = some; ${canal ? 'a *= dot(texture2D(masc, u).rgb, canal); if (a < 0.02) discard;' : ''} gl_FragColor = vec4(texture2D(map, clamp(u, 0.001, 0.999)).rgb, a);\n#include <colorspace_fragment>\n}`,
  });
  const group = new THREE.Group(), base = mat(limpa), porta = mat(limpa); porta.transparent = true;
  const quad = (m, a, b, c, d, order = 0) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; group.add(q); return q; };
  const wall = (m, x, z0, z1, y0, y1, o) => quad(m, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], o), chao = (m, y, x0, x1, z0, z1) => quad(m, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]);
  const F = X + 0.22, TOPO = 7.3, V = [0.28, 4.05, 2.78]; // parede, altura do prédio, vão da entrada iluminada
  wall(base, -80, -260, 260, -60, 160);
  wall(base, F, V[1], 60, -0.3, TOPO); wall(base, F, -60, V[0], -0.3, TOPO); wall(base, F, V[0], V[1], V[2], TOPO); wall(base, F, V[0], V[1], -0.3, 0);
  chao(base, TOPO, -3, F, -60, 60); // telhado
  const vao = wall(porta, F, V[0], V[1], 0, V[2], 3);
  // marquise
  const M = X + 2.4, Z = 8.6; wall(base, M, -60, Z, 2.72, 3.3); quad(base, [M, 3.3, -60], [M, 3.3, Z], [F, 3.55, Z], [F, 3.55, -60]); quad(base, [M, 2.72, Z], [M, 3.3, Z], [F, 3.55, Z], [F, 2.72, Z]);
  const sob = new THREE.MeshBasicMaterial({ color: 0x1b1310, side: THREE.DoubleSide, toneMapped: false }); chao(sob, 2.72, F, M, -60, Z);
  // calçada e estacionamento
  chao(base, 0, X, X + 2.45, -60, 60); wall(base, X + 2.45, -60, 60, -0.2, 0); chao(base, -0.2, X + 2.45, X + 80, -60, 60);
  // carros e pessoas recortados da foto, cada um na sua distância
  const carro = mat(foto, new THREE.Vector3(1, 0, 0)), carros = mat(foto, new THREE.Vector3(0, 1, 0)), gente = mat(foto, new THREE.Vector3(0, 0, 1));
  wall(carro, X + 3.6, 3.5, 11, -0.4, 2.2, 5); wall(carros, X + 3.4, -14, 0, -0.6, 2.2, 5); const pes = wall(gente, X + 0.95, 0, 4, -0.1, 2.2, 6);
  return {
    group,
    // mesmo recorte que o navegador faz na foto de fundo (cover, centralizado)
    fov: (w, h) => { const k = Math.max(w / (w <= 640 ? 648 : PW), h / PH); return 2 * Math.atan(h / 2 / (FOCO * k)) * 180 / Math.PI; },
    pose: cam => { cam.position.copy(drone.position); cam.quaternion.copy(drone.quaternion); },
    fade: t => { porta.uniforms.some.value = 1 - t; vao.visible = t < 1; gente.uniforms.some.value = Math.max(0, 1 - t * 2); pes.visible = t < 0.5; },
    show: (on, ext, doors) => { group.visible = on; const d = doors.map(v => v.p); for (const c of ext.children) if (!d.includes(c)) c.visible = !on; },
  };
}
