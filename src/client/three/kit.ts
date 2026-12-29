import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type Finish = 'matte' | 'metal' | 'glow' | 'glass' | 'wood' | 'cloth' | 'china';
type V3 = [number, number, number];
export interface Placement {
  at?: V3;
  turn?: V3;
  scale?: number | V3;
}

/** 결을 셰이더로 그려 넣는다. 멀리서 볼 때는 결이 저절로 옅어져 자글거리지 않는다. */
function grained(material: THREE.MeshStandardMaterial, pattern: string): THREE.MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGrain;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vGrain;
float gHash(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(gHash(i), gHash(i + vec3(1,0,0)), f.x), mix(gHash(i + vec3(0,1,0)), gHash(i + vec3(1,1,0)), f.x), f.y), mix(mix(gHash(i + vec3(0,0,1)), gHash(i + vec3(1,0,1)), f.x), mix(gHash(i + vec3(0,1,1)), gHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float gFade(float freq) { return clamp(1.4 - freq * length(fwidth(vGrain)), 0., 1.); }`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 p = vGrain; float g = 0.; ${pattern} diffuseColor.rgb *= 1. + g; }`);
  };
  material.customProgramCacheKey = () => pattern;
  return material;
}

/** 모든 모형이 나눠 쓰는 재질. 색은 꼭짓점에 칠하므로 재질은 몇 개면 충분하다. */
export const FINISHES: Record<Finish, THREE.Material> = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.85, envMapIntensity: 1.5 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  wood: grained(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0 }),
    'float w = gNoise(p * vec3(7., 1.6, 7.)) * 5.; g = (sin((p.x + p.z) * 70. + w * 2.4) * .13 + (gNoise(p * vec3(90., 9., 90.)) - .5) * .22) * gFade(30.) + (gNoise(p * 4.) - .5) * .2;',
  ),
  cloth: grained(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }),
    'g = (sin((p.x + p.z) * 210.) * sin(p.y * 210. + p.z * 90.)) * .16 * gFade(70.) + (gNoise(p * 26.) - .5) * .2;',
  ),
  china: grained(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.02, envMapIntensity: 1.6 }), 'g = (gNoise(p * 9.) - .5) * .05;'),
  glass: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, transparent: true, opacity: 0.24, metalness: 0, depthWrite: false }),
};

export interface Baked {
  parts: Map<Finish, THREE.BufferGeometry>;
  pictures: { geometry: THREE.BufferGeometry; material: THREE.Material }[];
}
/** 점들을 부드럽게 잇는 닫힌 윤곽 */
export function smooth(points: [number, number][], per = 5): [number, number][] {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), true);
  return Array.from({ length: points.length * per }, (_, i) => curve.getPoint(i / (points.length * per))).map((p) => [p.x, p.y]);
}
const PICTURES = new Map<string, THREE.Material>();

/** 꼭짓점마다 둘레가 얼마나 막혔는지 어림해 색을 어둡게 한다. */
function occlude(list: THREE.BufferGeometry[]): void {
  const N = 30;
  const box = new THREE.Box3();
  for (const g of list) box.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute));
  const cell = Math.max(...box.getSize(new THREE.Vector3()).toArray()) / (N - 2);
  const { x: ox, y: oy, z: oz } = box.min;
  const solid = new Uint8Array(N * N * N);
  const index = (x: number, y: number, z: number) => {
    const i = Math.floor((x - ox) / cell);
    const j = Math.floor((y - oy) / cell);
    const k = Math.floor((z - oz) / cell);
    return i < 0 || j < 0 || k < 0 || i >= N || j >= N || k >= N ? -1 : i + N * (j + N * k);
  };
  for (const g of list) {
    const p = g.attributes.position.array;
    for (let t = 0; t < p.length; t += 9) {
      const [x, y, z] = [p[t], p[t + 1], p[t + 2]];
      const [ax, ay, az] = [p[t + 3] - x, p[t + 4] - y, p[t + 5] - z];
      const [bx, by, bz] = [p[t + 6] - x, p[t + 7] - y, p[t + 8] - z];
      const steps = Math.max(1, Math.min(24, Math.ceil(Math.sqrt(Math.max(ax * ax + ay * ay + az * az, bx * bx + by * by + bz * bz)) / cell)));
      for (let a = 0; a <= steps; a++)
        for (let b = 0; a + b <= steps; b++) {
          const u = a / steps;
          const v = b / steps;
          const at = index(x + ax * u + bx * v, y + ay * u + by * v, z + az * u + bz * v);
          if (at >= 0) solid[at] = 1;
        }
    }
  }
  const dirs = [[0, 1, 0], [1, 0.4, 0], [-1, 0.4, 0], [0, 0.4, 1], [0, 0.4, -1], [0.7, 0.2, 0.7], [-0.7, 0.2, -0.7], [0, -1, 0]].map(([x, y, z]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; });
  for (const g of list) {
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const c = g.attributes.color.array as Float32Array;
    // 이웃한 삼각형이 나눠 쓰는 꼭짓점은 한 번만 계산한다.
    const known = new Map<number, number>();
    for (let i = 0; i < p.length; i += 3) {
      const spot = Math.round((p[i] - ox) * 4000) + 16384 * (Math.round((p[i + 1] - oy) * 4000) + 16384 * Math.round((p[i + 2] - oz) * 4000));
      const id = spot * 512 + Math.round(n[i] * 3 + 3) * 64 + Math.round(n[i + 1] * 3 + 3) * 8 + Math.round(n[i + 2] * 3 + 3);
      let hit = known.get(id) ?? -1;
      if (hit < 0) {
        hit = 0;
        for (const [dx, dy, dz] of dirs) {
          const x = (n[i] + dx * 0.85) * cell;
          const y = (n[i + 1] + dy * 0.85) * cell;
          const z = (n[i + 2] + dz * 0.85) * cell;
          for (let s = 1.9; s < 7; s += 1.7) {
            const at = index(p[i] + x * s, p[i + 1] + y * s, p[i + 2] + z * s);
            if ((at >= 0 && solid[at]) || p[i + 1] + y * s < oy) {
              hit += 1.25 - s * 0.12;
              break;
            }
          }
        }
        known.set(id, hit);
      }
      const light = 1.06 - 0.62 * Math.min(1, hit / dirs.length);
      // 그늘은 회색이 아니라 살짝 보랏빛으로 가라앉는다.
      c[i] *= light;
      c[i + 1] *= light * (0.94 + 0.06 * light);
      c[i + 2] *= 0.12 + 0.88 * light;
    }
  }
}

const matrix = new THREE.Matrix4();
const euler = new THREE.Euler();
const quaternion = new THREE.Quaternion();

/** 기본 도형을 모아 재질별로 하나의 메시로 합친다. 모형이 복잡해도 그리는 횟수는 늘지 않는다. */
export class Kit {
  /** low: 지도처럼 작게 많이 그릴 때 쓰는 가벼운 모형 */
  constructor(private detail: 'high' | 'low' = 'high') {}

  protected parts = new Map<Finish, THREE.BufferGeometry[]>();
  private pictures: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [];
  private frames: THREE.Matrix4[] = [new THREE.Matrix4()];

  /** 안쪽에서 더하는 도형을 한꺼번에 옮기고 돌린다. */
  group(place: Placement, body: () => void): this {
    this.frames.push(this.frames[this.frames.length - 1].clone().multiply(compose(place)));
    body();
    this.frames.pop();
    return this;
  }

  /** 재질을 따로 말하지 않은 색에 어울리는 재질 */
  protected finishOf(_color: THREE.ColorRepresentation): Finish {
    return 'matte';
  }

  add(geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation, place: Placement = {}, finish: Finish = this.finishOf(color)): this {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    g.applyMatrix4(matrix.copy(this.frames[this.frames.length - 1]).multiply(compose(place)));
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    const { r, g: green, b } = new THREE.Color(color);
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < colors.length; i += 3) {
      colors[i] = r;
      colors[i + 1] = green;
      colors[i + 2] = b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.morphAttributes = {};
    const list = this.parts.get(finish) ?? [];
    list.push(g);
    this.parts.set(finish, list);
    return this;
  }

  box(size: V3, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { r?: number; finish?: Finish } = {}): this {
    const r = Math.min(opts.r ?? 0.03, Math.min(...size) / 2.05);
    return this.add(this.detail === 'low' ? new THREE.BoxGeometry(...size) : new RoundedBoxGeometry(...size, 1, r), color, { ...opts, at }, opts.finish);
  }
  tube(top: number, bottom: number, height: number, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { sides?: number; finish?: Finish } = {}): this {
    return this.add(new THREE.CylinderGeometry(top, bottom, height, this.sides(opts.sides ?? 20)), color, { ...opts, at }, opts.finish);
  }
  ball(radius: number, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { finish?: Finish } = {}): this {
    if (this.detail === 'low' && radius < 0.016) return this;
    return this.add(new THREE.SphereGeometry(radius, ...(this.detail === 'low' ? [8, 6] : radius < 0.03 ? [8, 6] : radius < 0.08 ? [12, 9] : [24, 16])), color, { ...opts, at }, opts.finish);
  }
  ring(radius: number, thickness: number, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { arc?: number; finish?: Finish } = {}): this {
    return this.add(new THREE.TorusGeometry(radius, thickness, this.detail === 'low' ? 5 : 8, this.sides(radius > 0.25 ? 64 : 28), opts.arc ?? Math.PI * 2), color, { ...opts, at }, opts.finish);
  }
  /** 옆모습 [반지름, 높이]를 한 바퀴 돌려 만든다. */
  lathe(profile: [number, number][], color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { sides?: number; finish?: Finish; from?: number; sweep?: number } = {}): this {
    return this.add(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), this.sides(opts.sides ?? 28), opts.from, opts.sweep), color, { ...opts, at }, opts.finish);
  }
  /** 점을 잇는 굽은 관 */
  wire(points: V3[], radius: number, color: THREE.ColorRepresentation, opts: Placement & { finish?: Finish; closed?: boolean } = {}): this {
    if (this.detail === 'low' && radius < 0.008) return this;
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), opts.closed);
    return this.add(new THREE.TubeGeometry(curve, points.length * (this.detail === 'low' ? 3 : 7), radius, this.detail === 'low' ? 5 : 8, opts.closed), color, opts, opts.finish);
  }
  /** 멀리서 보는 'low'에서는 면을 줄이고, 눈에 띄지 않을 만큼 작은 장식은 만들지 않는다. */
  private sides = (n: number) => (this.detail === 'low' && n > 9 ? Math.max(9, Math.round(n * 0.45)) : n);

  /** 캔버스에 그린 그림을 붙인다. 같은 key는 한 번만 그려 나눠 쓴다. */
  picture(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, at: V3, opts: Placement & { round?: boolean; gloss?: number } = {}): this {
    let material = PICTURES.get(key);
    if (!material) {
      const px = 512;
      const map = paint(px, (c, s) => draw(c, s, Math.round((s * h) / w)), Math.round((px * h) / w));
      map.anisotropy = 8;
      material = new THREE.MeshStandardMaterial({ map, roughness: opts.gloss ?? 0.6, metalness: 0 });
      material.userData.shared = true;
      PICTURES.set(key, material);
    }
    const geometry = opts.round ? new THREE.CircleGeometry(w / 2, 40) : new THREE.PlaneGeometry(w, h);
    if (opts.round) geometry.scale(1, h / w, 1);
    geometry.applyMatrix4(this.frames[this.frames.length - 1].clone().multiply(compose({ ...opts, at })));
    this.pictures.push({ geometry, material });
    return this;
  }

  /** 다 만든 모형을 굳힌다. 우묵한 곳은 어둡게 칠해 입체감을 준다. */
  bake(shade = true): Baked {
    const parts = new Map([...this.parts].map(([finish, list]) => [finish, mergeGeometries(list, false)]));
    for (const list of this.parts.values()) for (const g of list) g.dispose();
    this.parts.clear();
    if (shade) occlude([...parts].filter(([finish]) => finish !== 'glow' && finish !== 'glass').map(([, g]) => g));
    return { parts, pictures: this.pictures };
  }

  /** 굳힌 모형을 이 묶음에 넣는다. */
  absorb({ parts, pictures }: Baked, place: Placement): this {
    const m = this.frames[this.frames.length - 1].clone().multiply(compose(place));
    for (const [finish, g] of parts) {
      const list = this.parts.get(finish) ?? [];
      list.push(g.clone().applyMatrix4(m));
      this.parts.set(finish, list);
    }
    for (const p of pictures) this.pictures.push({ geometry: p.geometry.clone().applyMatrix4(m), material: p.material });
    return this;
  }

  /** 평면 도형에 두께를 준다. */
  slab(points: [number, number][] | THREE.Shape, depth: number, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { bevel?: number; finish?: Finish } = {}): this {
    const shape = points instanceof THREE.Shape ? points : new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const bevel = opts.bevel ?? 0.015;
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0 && this.detail === 'high', bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: this.detail === 'low' ? 5 : 16 });
    g.translate(0, 0, -depth / 2);
    return this.add(g, color, { ...opts, at }, opts.finish);
  }

  build(shadow = true): THREE.Group {
    const group = new THREE.Group();
    for (const [finish, list] of this.parts) {
      const geometry = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      const mesh = new THREE.Mesh(geometry, FINISHES[finish]);
      mesh.castShadow = shadow && finish !== 'glass' && finish !== 'glow';
      mesh.receiveShadow = finish !== 'glow' && finish !== 'glass';
      group.add(mesh);
    }
    for (const { geometry, material } of this.pictures) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    this.pictures = [];
    this.parts.clear();
    return group;
  }
}

function compose({ at = [0, 0, 0], turn = [0, 0, 0], scale = 1 }: Placement): THREE.Matrix4 {
  const s = typeof scale === 'number' ? ([scale, scale, scale] as V3) : scale;
  return new THREE.Matrix4().compose(
    new THREE.Vector3(...at),
    quaternion.setFromEuler(euler.set(...turn)).clone(),
    new THREE.Vector3(...s),
  );
}

export function seeded(seed: number): () => number {
  let a = (seed * 2654435761 + 1) >>> 0;
  return () => {
    a = (Math.imul(a ^ (a >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((a ^ (a >>> 13)) >>> 0) / 4294967296;
  };
}

export function paint(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void, height = size): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = height;
  draw(canvas.getContext('2d')!, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

let haloTexture: THREE.Texture | null = null;
/** 빛 번짐. 후처리 없이 폰에서도 가볍게 빛나 보이게 한다. */
export function halo(color: THREE.ColorRepresentation, size: number, opacity = 0.7): THREE.Sprite {
  haloTexture ??= paint(128, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.42)');
    g.addColorStop(0.6, 'rgba(255,255,255,.09)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: haloTexture, color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  sprite.scale.setScalar(size);
  return sprite;
}

/** 장면을 지울 때 그 장면만 쓰던 자원을 돌려준다. */
export function dispose(root: THREE.Object3D): void {
  const shared = new Set<THREE.Material>(Object.values(FINISHES));
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!(o instanceof THREE.Sprite) && !mesh.geometry?.userData.shared) mesh.geometry?.dispose();
    for (const m of [mesh.material ?? []].flat()) {
      if (shared.has(m) || m.userData.shared) continue;
      const map = (m as THREE.MeshStandardMaterial).map;
      if (map && map !== haloTexture) map.dispose();
      m.dispose();
    }
  });
}

export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOutBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
/** 프레임 수와 상관없이 같은 속도로 목표에 다가간다. */
export const damp = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt));
