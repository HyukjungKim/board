import * as THREE from 'three';
import { MARK_BODIES } from '../art';
import { paint } from './kit';

/** 모든 물이 함께 쓰는 시계 */
const clock = { value: 0 };
export const flow = (time: number) => void (clock.value = time);

/** 일렁이는 물. 위쪽 면에는 빛 그물이, 옆면에는 깊이에 따른 어둠이 비친다. */
const water = (deep: string, shallow: string, opacity: number) => {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: clock, deep: { value: new THREE.Color(deep) }, shallow: { value: new THREE.Color(shallow) }, opacity: { value: opacity } },
    vertexShader: `uniform float time; varying vec3 vWorld; varying vec3 vNormal2; varying float vHigh; varying vec3 vEye;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.);
  vHigh = position.y + .5;
  float wave = sin(w.x * 4.1 + time * 1.7) * .5 + sin(w.z * 5.3 - time * 1.3) * .5 + sin((w.x + w.z) * 8. + time * 2.6) * .25;
  if (vHigh > .9) w.y += wave * .014;
  vWorld = w.xyz; vNormal2 = normalize(mat3(modelMatrix) * normal); vEye = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `uniform float time, opacity; uniform vec3 deep, shallow; varying vec3 vWorld; varying vec3 vNormal2; varying float vHigh; varying vec3 vEye;
float net(vec2 p, float t) {
  float c = 0.; vec2 q = p;
  for (int i = 0; i < 3; i++) { float k = float(i); q = p + vec2(cos(t - q.x * 1.6 + k) + sin(t * .7 + q.y * 1.5), sin(t * .9 - q.y * 1.4 + k) + cos(t + q.x * 1.7)); c += .5 / length(vec2(sin(q.x + t * .3) * 2.2, cos(q.y + t * .2) * 2.2)); }
  return pow(clamp(c / 3., 0., 1.4), 2.6);
}
void main() {
  bool top = vNormal2.y > .5;
  vec2 p = top ? vWorld.xz : vec2(vWorld.x + vWorld.z, vWorld.y * 1.6);
  float light = net(p * 3.6, time * .55);
  vec3 eye = normalize(vEye);
  vec3 n = top ? normalize(vec3(sin(vWorld.x * 9. + time * 2.) * .12 + sin(vWorld.z * 17. - time * 3.) * .06, 1., cos(vWorld.z * 8. - time * 1.6) * .12)) : vNormal2;
  float rim = pow(1. - max(dot(n, eye), 0.), 3.);
  float spark = pow(max(dot(reflect(-eye, n), normalize(vec3(.35, .8, .35))), 0.), 60.);
  vec3 color = mix(deep, shallow, top ? .42 + light * .5 : vHigh * .75 + light * .2);
  color += shallow * light * .55 + vec3(.75, .95, 1.) * (rim * .28 + spark * .8);
  float foam = top ? 0. : smoothstep(.93, 1., vHigh) * .6;
  gl_FragColor = vec4(color + foam, clamp(opacity + light * .12 + rim * .2 + foam, 0., .97));
  #include <colorspace_fragment>
}`,
  });
  m.userData.shared = true;
  return m;
};
export const WATER = water('#0b4a5c', '#4fc3c0', 0.74);
/** 문 너머에 갇힌 물 */
export const TRAPPED = water('#0a3a58', '#3fa6c4', 0.9);

const block = new THREE.BoxGeometry(1, 1, 1, 22, 1, 22);
block.userData.shared = true;
/** 바닥이 y=0인 물 덩어리. 높이는 scale.y로 바꾼다. */
export function pool(w: number, d: number, material: THREE.Material = WATER): THREE.Mesh {
  const mesh = new THREE.Mesh(block, material);
  mesh.scale.set(w, 0.001, d);
  mesh.renderOrder = 3;
  return mesh;
}
export function setLevel(mesh: THREE.Mesh, height: number): void {
  mesh.scale.y = Math.max(0.001, height);
  mesh.position.y = height / 2;
  mesh.visible = height > 0.012;
}

const plates = new Map<string, THREE.Material>();
/** 물길의 문양을 구워 넣은 법랑 판 */
export function enamel(id: number, dark = false): THREE.Material {
  const key = `${id}${dark}`;
  let material = plates.get(key);
  if (material) return material;
  const [ground, ink] = dark ? ['#17506a', '#f4f7ea'] : ['#f3efdd', '#154a66'];
  const map = paint(256, (c, s) => {
    const g = c.createRadialGradient(s * 0.38, s * 0.32, 4, s / 2, s / 2, s * 0.52);
    g.addColorStop(0, dark ? '#2a7390' : '#fffdf0');
    g.addColorStop(1, ground);
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
    c.strokeStyle = ink;
    c.lineWidth = 7;
    c.beginPath();
    c.arc(s / 2, s / 2, s * 0.455, 0, 7);
    c.stroke();
  });
  const image = new Image();
  image.onload = () => {
    (map.image as HTMLCanvasElement).getContext('2d')!.drawImage(image, 44, 44, 168, 168);
    map.needsUpdate = true;
  };
  image.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="336" height="336" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><style>.f{fill:${ink};stroke:none}</style>${MARK_BODIES[id]}</svg>`)}`;
  material = new THREE.MeshBasicMaterial({ map, toneMapped: false, color: '#e9e6e2', transparent: true });
  material.userData.shared = true;
  plates.set(key, material);
  return material;
}
const disc = new THREE.CircleGeometry(0.5, 40);
disc.userData.shared = true;
export function plate(id: number, size: number, dark = false): THREE.Mesh {
  const mesh = new THREE.Mesh(disc, enamel(id, dark));
  mesh.scale.setScalar(size);
  return mesh;
}
