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
  const fine = 4 / cell;
  const dirs = [[0, 1, 0], [1, 0.4, 0], [-1, 0.4, 0], [0, 0.4, 1], [0, 0.4, -1], [0.7, 0.2, 0.7], [-0.7, 0.2, -0.7], [0, -1, 0]].map(([x, y, z]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; });
  for (const g of list) {
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const c = g.attributes.color.array as Float32Array;
    // 거의 같은 자리와 방향의 꼭짓점은 한 번만 계산한다.
    const known = new Map<number, number>();
    for (let i = 0; i < p.length; i += 3) {
      const spot = Math.round((p[i] - ox) * fine) + 128 * (Math.round((p[i + 1] - oy) * fine) + 128 * Math.round((p[i + 2] - oz) * fine));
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

interface Source {
  position: Float32Array;
  normal: Float32Array;
  /** 가장 긴 변의 길이 */
  size: number;
}
interface Chunk extends Source {
  color: Float32Array;
}
/** 이보다 작은 장식은 그림자를 만들지 않는다. */
const SOLID = 0.1;
const SHAPES = new Map<string, Source>();
const tint = new THREE.Color();

/** 삼각형마다 꼭짓점을 따로 둔 좌표만 남긴다. */
function flatten(geometry: THREE.BufferGeometry): Source {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const position = g.attributes.position as THREE.BufferAttribute;
  const size = new THREE.Box3().setFromBufferAttribute(position).getSize(new THREE.Vector3());
  return { position: position.array as Float32Array, normal: g.attributes.normal.array as Float32Array, size: Math.max(size.x, size.y, size.z) };
}
function moved({ position: p, normal: n, size }: Source, m: THREE.Matrix4): Source {
  const e = m.elements;
  const f = normalMatrix.getNormalMatrix(m).elements;
  const position = new Float32Array(p.length);
  const normal = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z, u, v, w] = [p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2]];
    position[i] = e[0] * x + e[4] * y + e[8] * z + e[12];
    position[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    position[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    const a = f[0] * u + f[3] * v + f[6] * w;
    const b = f[1] * u + f[4] * v + f[7] * w;
    const c = f[2] * u + f[5] * v + f[8] * w;
    const l = 1 / (Math.sqrt(a * a + b * b + c * c) || 1);
    normal[i] = a * l;
    normal[i + 1] = b * l;
    normal[i + 2] = c * l;
  }
  return { position, normal, size: size * m.getMaxScaleOnAxis() };
}
/** 하나로 합친다. 그림자를 드리울 만큼 큰 것을 앞에 모으고 그 꼭짓점 수를 적어 둔다. */
function join(chunks: Chunk[]): THREE.BufferGeometry {
  const solid = chunks.filter((c) => c.size >= SOLID);
  const list = [...solid, ...chunks.filter((c) => c.size < SOLID)];
  const total = list.reduce((sum, c) => sum + c.position.length, 0);
  const geometry = new THREE.BufferGeometry();
  geometry.userData.solid = solid.reduce((sum, c) => sum + c.position.length, 0) / 3;
  for (const name of ['position', 'normal', 'color'] as const) {
    const all = new Float32Array(total);
    let at = 0;
    for (const c of list) {
      all.set(c[name], at);
      at += c[name].length;
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(all, 3));
  }
  return geometry;
}

const normalMatrix = new THREE.Matrix3();
const matrix = new THREE.Matrix4();
const euler = new THREE.Euler();
const quaternion = new THREE.Quaternion();

/** 기본 도형을 모아 재질별로 하나의 메시로 합친다. 모형이 복잡해도 그리는 횟수는 늘지 않는다. */
export class Kit {
  /** low: 지도처럼 작게 많이 그릴 때 쓰는 가벼운 모형 */
  constructor(private detail: 'high' | 'low' = 'high') {}

  private parts = new Map<Finish, Chunk[]>();
  private pictures: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [];
  private frames: THREE.Matrix4[] = [new THREE.Matrix4()];

  /** 안쪽에서 더하는 도형을 한꺼번에 옮기고 돌린다. */
  group(place: Placement, body: () => void): this {
    this.frames.push(this.frames[this.frames.length - 1].clone().multiply(compose(place)));
    body();
    this.frames.pop();
    return this;
  }

  add(geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation, place: Placement = {}, finish: Finish = 'matte'): this {
    return this.put(flatten(geometry), color, place, finish);
  }
  /** 같은 치수의 도형은 한 번만 계산해 두고 자리만 옮겨 쓴다. */
  private shape(key: string, make: () => THREE.BufferGeometry, color: THREE.ColorRepresentation, place: Placement, finish?: Finish): this {
    let source = SHAPES.get(key);
    if (!source) {
      if (SHAPES.size > 1500) SHAPES.clear();
      SHAPES.set(key, (source = flatten(make())));
    }
    return this.put(source, color, place, finish);
  }
  private put(source: Source, color: THREE.ColorRepresentation, place: Placement, finish: Finish = 'matte'): this {
    matrix.copy(this.frames[this.frames.length - 1]).multiply(compose(place));
    const { r, g, b } = tint.set(color);
    const colors = new Float32Array(source.position.length);
    for (let i = 0; i < colors.length; i += 3) {
      colors[i] = r;
      colors[i + 1] = g;
      colors[i + 2] = b;
    }
    return this.push(finish, { ...moved(source, matrix), color: colors });
  }
  private push(finish: Finish, chunk: Chunk): this {
    const list = this.parts.get(finish);
    if (list) list.push(chunk);
    else this.parts.set(finish, [chunk]);
    return this;
  }

  box(size: V3, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { r?: number; finish?: Finish } = {}): this {
    const r = Math.min(opts.r ?? 0.03, Math.min(...size) / 2.05);
    // 아주 작은 모서리는 깎아도 보이지 않는다.
    const plain = this.detail === 'low' || r < 0.0065;
    return this.shape(`b${size}${plain ? '' : `/${r}`}`, () => (plain ? new THREE.BoxGeometry(...size) : new RoundedBoxGeometry(...size, 1, r)), color, { ...opts, at }, opts.finish);
  }
  tube(top: number, bottom: number, height: number, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { sides?: number; finish?: Finish } = {}): this {
    const n = this.sides(opts.sides ?? (Math.max(top, bottom) < 0.02 ? 8 : 20));
    return this.shape(`t${top},${bottom},${height},${n}`, () => new THREE.CylinderGeometry(top, bottom, height, n), color, { ...opts, at }, opts.finish);
  }
  ball(radius: number, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { finish?: Finish } = {}): this {
    if (this.detail === 'low' && radius < 0.016) return this;
    const [w, h] = radius < 0.017 ? [5, 4] : this.detail === 'low' || radius < 0.03 ? [8, 6] : radius < 0.08 ? [12, 9] : [24, 16];
    return this.shape(`s${radius},${w}`, () => new THREE.SphereGeometry(radius, w, h), color, { ...opts, at }, opts.finish);
  }
  ring(radius: number, thickness: number, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { arc?: number; finish?: Finish } = {}): this {
    const [arc, around, along] = [opts.arc ?? Math.PI * 2, this.detail === 'low' || thickness < 0.009 ? 5 : 8, this.sides(radius > 0.25 ? 64 : radius < 0.05 ? 16 : 28)];
    return this.shape(`r${radius},${thickness},${arc},${around},${along}`, () => new THREE.TorusGeometry(radius, thickness, around, along, arc), color, { ...opts, at }, opts.finish);
  }
  /** 옆모습 [반지름, 높이]를 한 바퀴 돌려 만든다. */
  lathe(profile: [number, number][], color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { sides?: number; finish?: Finish; from?: number; sweep?: number } = {}): this {
    const n = this.sides(opts.sides ?? 28);
    return this.shape(`l${profile},${n},${opts.from},${opts.sweep}`, () => new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), n, opts.from, opts.sweep), color, { ...opts, at }, opts.finish);
  }
  /** 주름 잡힌 천. lathe와 같은 옆모습에, 아래로 갈수록 깊어지는 주름과 들쭉날쭉한 밑단을 준다. */
  drape(profile: [number, number][], folds: number, depth: number, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { hem?: number; finish?: Finish } = {}): this {
    const g = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), this.sides(folds * 8), Math.PI);
    const p = g.attributes.position as THREE.BufferAttribute;
    const ys = profile.map(([, y]) => y);
    const [low, high, wide] = [Math.min(...ys), Math.max(...ys), Math.max(...profile.map(([x]) => x))];
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const angle = Math.atan2(x, z);
      const t = (high - y) / (high - low);
      const fold = 1 + depth * t * Math.cos(folds * angle + Math.sin(angle * 2) * 0.7);
      const jag = (opts.hem ?? 0) * t ** 8 * (Math.hypot(x, z) / wide) * (Math.sin(angle * 7) * 0.5 + Math.sin(angle * 13 + 1) * 0.5);
      p.setXYZ(i, x * fold, y + jag, z * fold);
    }
    g.computeVertexNormals();
    return this.add(g, color, { ...opts, at }, opts.finish ?? 'cloth');
  }
  /** 점을 잇는 굽은 관 */
  wire(points: V3[], radius: number, color: THREE.ColorRepresentation, opts: Placement & { finish?: Finish; closed?: boolean } = {}): this {
    if (this.detail === 'low' && radius < 0.008) return this;
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), opts.closed);
    return this.add(new THREE.TubeGeometry(curve, points.length * (this.detail === 'low' ? 3 : radius < 0.012 || points.length > 7 ? 4 : 7), radius, this.detail === 'low' || radius < 0.012 ? 5 : 8, opts.closed), color, opts, opts.finish);
  }
  /** 멀리서 보는 'low'에서는 면을 줄이고, 눈에 띄지 않을 만큼 작은 장식은 만들지 않는다. */
  private sides = (n: number) => (this.detail === 'low' && n > 9 ? Math.max(9, Math.round(n * 0.45)) : n);

  /** 캔버스에 그린 그림을 붙인다. 같은 key는 한 번만 그려 나눠 쓴다. */
  picture(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, at: V3, opts: Placement & { round?: boolean; ball?: boolean; gloss?: number } = {}): this {
    let material = PICTURES.get(key);
    if (!material) {
      const px = 512;
      const map = paint(px, (c, s) => draw(c, s, Math.round((s * h) / w)), Math.round((px * h) / w));
      map.anisotropy = 4;
      material = new THREE.MeshStandardMaterial({ map, roughness: opts.gloss ?? 0.6, metalness: 0 });
      material.userData.shared = true;
      PICTURES.set(key, material);
    }
    const geometry = opts.ball ? new THREE.SphereGeometry(w / 2, 48, 32) : opts.round ? new THREE.CircleGeometry(w / 2, 40) : new THREE.PlaneGeometry(w, h);
    if (opts.round) geometry.scale(1, h / w, 1);
    geometry.applyMatrix4(this.frames[this.frames.length - 1].clone().multiply(compose({ ...opts, at })));
    this.pictures.push({ geometry, material });
    return this;
  }

  /** 다 만든 모형을 굳힌다. 우묵한 곳은 어둡게 칠해 입체감을 준다. */
  bake(shade = true): Baked {
    const parts = new Map([...this.parts].map(([finish, list]) => [finish, join(list)]));
    this.parts.clear();
    if (shade) occlude([...parts].filter(([finish]) => finish !== 'glow' && finish !== 'glass').map(([, g]) => g));
    return { parts, pictures: this.pictures };
  }

  /** 굳힌 모형을 이 묶음에 넣는다. */
  absorb({ parts, pictures }: Baked, place: Placement): this {
    const m = this.frames[this.frames.length - 1].clone().multiply(compose(place));
    for (const [finish, g] of parts) {
      const { position, normal, color } = g.attributes;
      const cut = g.userData.solid * 3;
      for (const [from, to, size] of [[0, cut, 1], [cut, position.array.length, 0]]) {
        if (from === to) continue;
        const [p, n, c] = [position, normal, color].map((a) => (a.array as Float32Array).subarray(from, to));
        this.push(finish, { ...moved({ position: p, normal: n, size }, m), color: c });
      }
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
      const geometry = join(list);
      const mesh = new THREE.Mesh(geometry, FINISHES[finish]);
      mesh.onBeforeShadow = () => geometry.setDrawRange(0, geometry.userData.solid);
      mesh.onAfterShadow = () => geometry.setDrawRange(0, Infinity);
      mesh.castShadow = shadow && finish !== 'glass' && finish !== 'glow';
      mesh.receiveShadow = finish !== 'glow' && finish !== 'glass';
      group.add(mesh);
    }
    // 같은 그림은 한 번에 그린다.
    const prints = new Map<THREE.Material, THREE.BufferGeometry[]>();
    for (const { geometry, material } of this.pictures) prints.set(material, [...(prints.get(material) ?? []), geometry]);
    for (const [material, list] of prints) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), material);
      for (const g of list) g.dispose();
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
