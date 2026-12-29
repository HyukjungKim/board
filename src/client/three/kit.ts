import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type Finish = 'matte' | 'metal' | 'glow' | 'glass';
type V3 = [number, number, number];
interface Placement {
  at?: V3;
  turn?: V3;
  scale?: number | V3;
}

/** 모든 모형이 나눠 쓰는 재질. 색은 꼭짓점에 칠하므로 재질은 몇 개면 충분하다. */
export const FINISHES: Record<Finish, THREE.Material> = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.85, envMapIntensity: 1.5 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  glass: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, transparent: true, opacity: 0.24, metalness: 0, depthWrite: false }),
};

const matrix = new THREE.Matrix4();
const euler = new THREE.Euler();
const quaternion = new THREE.Quaternion();

/** 기본 도형을 모아 재질별로 하나의 메시로 합친다. 모형이 복잡해도 그리는 횟수는 늘지 않는다. */
export class Kit {
  /** low: 지도처럼 작게 많이 그릴 때 쓰는 가벼운 모형 */
  constructor(private detail: 'high' | 'low' = 'high') {}

  private parts = new Map<Finish, THREE.BufferGeometry[]>();
  private frames: THREE.Matrix4[] = [new THREE.Matrix4()];

  /** 안쪽에서 더하는 도형을 한꺼번에 옮기고 돌린다. */
  group(place: Placement, body: () => void): this {
    this.frames.push(this.frames[this.frames.length - 1].clone().multiply(compose(place)));
    body();
    this.frames.pop();
    return this;
  }

  add(geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation, place: Placement = {}, finish: Finish = 'matte'): this {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    g.applyMatrix4(matrix.copy(this.frames[this.frames.length - 1]).multiply(compose(place)));
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    const { r, g: green, b } = new THREE.Color(color);
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([r, green, b], i * 3);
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
    return this.add(new THREE.CylinderGeometry(top, bottom, height, opts.sides ?? 18), color, { ...opts, at }, opts.finish);
  }
  ball(radius: number, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { finish?: Finish } = {}): this {
    return this.add(new THREE.SphereGeometry(radius, ...(this.detail === 'low' ? [8, 6] : radius < 0.06 ? [10, 8] : [18, 12])), color, { ...opts, at }, opts.finish);
  }
  ring(radius: number, thickness: number, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { arc?: number; finish?: Finish } = {}): this {
    return this.add(new THREE.TorusGeometry(radius, thickness, 8, radius > 0.25 ? 64 : 24, opts.arc ?? Math.PI * 2), color, { ...opts, at }, opts.finish);
  }
  /** 옆모습 [반지름, 높이]를 한 바퀴 돌려 만든다. */
  lathe(profile: [number, number][], color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { sides?: number; finish?: Finish } = {}): this {
    return this.add(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), opts.sides ?? 24), color, { ...opts, at }, opts.finish);
  }
  /** 점을 잇는 굽은 관 */
  wire(points: V3[], radius: number, color: THREE.ColorRepresentation, opts: Placement & { finish?: Finish; closed?: boolean } = {}): this {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), opts.closed);
    return this.add(new THREE.TubeGeometry(curve, points.length * 6, radius, 7, opts.closed), color, opts, opts.finish);
  }
  /** 평면 도형에 두께를 준다. */
  slab(points: [number, number][] | THREE.Shape, depth: number, color: THREE.ColorRepresentation, at: V3 = [0, 0, 0], opts: Placement & { bevel?: number; finish?: Finish } = {}): this {
    const shape = points instanceof THREE.Shape ? points : new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const bevel = opts.bevel ?? 0.015;
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 14 });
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
      mesh.receiveShadow = finish === 'matte' || finish === 'metal';
      group.add(mesh);
    }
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
