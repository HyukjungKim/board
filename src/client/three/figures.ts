import * as THREE from 'three';
import { halo, Kit, smooth, type Baked } from './kit';
import { around, type V3 } from './props-families';

/** 태엽 인형처럼 움직이는 말. 키는 약 1.35, 앞은 +z. */
export interface Figure {
  root: THREE.Group;
  /** stride: 걷는 정도 0~1 */
  animate(time: number, stride: number): void;
}

const SKIN = '#f3c9a3';
const INK = '#241c2b';
const BRASS = '#dca746';
const PALE = '#f4d58a';
const LEATHER = '#7b4a2e';
const DARK_LEATHER = '#4a2c22';
const TAU = Math.PI * 2;
const FLAT: V3 = [Math.PI / 2, 0, 0];

const models = new Map<string, Baked>();
/** 지금 짓는 인물의 정밀도. 지도 위의 작은 말은 low로 짓는다. */
let detail: 'high' | 'low' = 'high';
function simply(build: () => Figure): Figure {
  detail = 'low';
  try {
    return build();
  } finally {
    detail = 'high';
  }
}
/** 몸의 한 부분. 그늘을 구운 모형은 한 번만 만들어 다시 쓴다. */
function part(name: string, at: V3, build: (k: Kit) => void): THREE.Group {
  const key = `${name}:${detail}`;
  let model = models.get(key);
  if (!model) {
    const k = new Kit(detail);
    build(k);
    models.set(key, (model = k.bake(true)));
  }
  const g = new Kit().absorb(model, {}).build();
  g.position.set(...at);
  return g;
}

/** 머리 겉면 위의 한 점 */
const onHead = (r: number, cy: number, x: number, y: number, out = 0): V3 => [x, y, Math.sqrt(Math.max(0, r * r - x * x - (y - cy) ** 2)) * 0.97 + out];

function eyes(k: Kit, r: number, cy: number, y: number, iris: string): void {
  for (const s of [-1, 1]) {
    const [x, , z] = onHead(r, cy, s * 0.1, y);
    k.ball(0.058, '#fffaf2', [x, y, z - 0.012], { finish: 'china', scale: [0.84, 1.1, 0.5], turn: [0, s * 0.3, 0] });
    k.ball(0.038, iris, [x - s * 0.005, y - 0.002, z + 0.005], { finish: 'china', scale: [0.95, 1.12, 0.48], turn: [0, s * 0.3, 0] });
    k.ball(0.0235, INK, [x - s * 0.006, y - 0.002, z + 0.017], { finish: 'china', scale: [0.95, 1.1, 0.5], turn: [0, s * 0.3, 0] });
    k.ball(0.0105, '#ffffff', [x + 0.011, y + 0.018, z + 0.024], { finish: 'glow' }).ball(0.0055, '#ffffff', [x - 0.014, y - 0.017, z + 0.024], { finish: 'glow' });
    k.wire([[x - 0.052, y + 0.028, z - 0.004], [x - 0.018, y + 0.063, z + 0.009], [x + 0.02, y + 0.063, z + 0.009], [x + 0.052, y + 0.028, z - 0.004]], 0.0085, INK);
    // 콧볼 옆의 발그레한 볼
    k.ball(0.046, '#ee9a83', onHead(r, cy, s * 0.165, y - 0.092, -0.013), { scale: [1.1, 0.72, 0.36], turn: [0, s * 0.62, 0] });
    k.ball(0.052, SKIN, [s * (r - 0.004), cy - 0.02, -0.005], { scale: [0.5, 1, 0.75] }).ball(0.03, '#dd9478', [s * (r + 0.012), cy - 0.02, 0.012], { scale: [0.4, 1, 0.7] });
  }
}
/** 눈을 깜박일 때만 보이는 눈꺼풀 */
const lids = (r: number, cy: number, y: number, name: string) =>
  part(name, [0, 0, 0], (k) => {
    for (const s of [-1, 1]) {
      const [x, , z] = onHead(r, cy, s * 0.1, y);
      k.ball(0.062, SKIN, [x, y, z - 0.008], { scale: [0.9, 1.1, 0.7], turn: [0, s * 0.3, 0] }).wire([[x - 0.045, y - 0.008, z + 0.028], [x, y - 0.026, z + 0.036], [x + 0.045, y - 0.008, z + 0.028]], 0.0085, INK);
    }
  });

/** 장갑 낀 손. 손목이 원점이고 아래로 뻗는다. */
function hand(k: Kit, at: V3, side: number, color: string, s = 1): void {
  k.group({ at, scale: s }, () => {
    k.ball(0.05, color, [0, -0.035, 0], { finish: 'cloth', scale: [0.82, 1.05, 1] });
    for (let f = 0; f < 4; f++) k.wire([[0, -0.06, -0.033 + f * 0.022], [side * -0.012, -0.095, -0.03 + f * 0.021], [side * -0.03, -0.108, -0.026 + f * 0.018]], 0.0145, color, { finish: 'cloth' });
    k.wire([[side * -0.012, -0.025, 0.035], [side * -0.032, -0.05, 0.053], [side * -0.034, -0.076, 0.045]], 0.0155, color, { finish: 'cloth' });
  });
}

function lantern(): THREE.Group {
  const g = part('lantern', [0, 0, 0], (k) => {
    k.ring(0.052, 0.008, BRASS, [0, -0.03, 0], { finish: 'metal' });
    k.lathe([[0.1, -0.055], [0.098, -0.045], [0.05, -0.02], [0.034, 0], [0.02, 0.012], [0, 0.014]], BRASS, [0, -0.07, 0], { finish: 'metal', sides: 8 }).ball(0.013, PALE, [0, -0.05, 0], { finish: 'metal' });
    around(8, (x, z) => k.ball(0.0085, PALE, [x * 0.094, -0.125, z * 0.094], { finish: 'metal' }));
    k.lathe([[0, 0], [0.028, 0.012], [0.03, 0.035], [0.012, 0.075], [0, 0.1]], '#ffb53a', [0, -0.235, 0], { finish: 'glow', sides: 12 }).lathe([[0, 0], [0.016, 0.01], [0.012, 0.04], [0, 0.065]], '#fff8d8', [0, -0.232, 0.018], { finish: 'glow', sides: 8 });
    k.tube(0.07, 0.07, 0.125, '#ffe6ae', [0, -0.188, 0], { finish: 'glass', sides: 8 });
    around(4, (_x, _z, a) => {
      const [x, z] = [Math.cos(a + 0.78), Math.sin(a + 0.78)];
      k.tube(0.0075, 0.0075, 0.13, BRASS, [x * 0.076, -0.188, z * 0.076], { finish: 'metal', sides: 6 }).ball(0.014, PALE, [x * 0.085, -0.268, z * 0.085], { finish: 'metal' });
    });
    k.ring(0.074, 0.006, PALE, [0, -0.188, 0], { turn: FLAT, finish: 'metal' }).lathe([[0, -0.02], [0.07, -0.02], [0.098, 0], [0.096, 0.012], [0, 0.014]], BRASS, [0, -0.255, 0], { finish: 'metal', sides: 8 });
  });
  const light = halo('#ffc765', 0.95, 0.6);
  light.position.y = -0.18;
  g.add(light);
  return g;
}

interface Rig {
  body: THREE.Group;
  head: THREE.Group;
  arms: [THREE.Group, THREE.Group];
  legs: [THREE.Group, THREE.Group];
  lids: THREE.Group;
  /** 걸을 때 뒤로 날리는 자락 */
  tails: THREE.Group[];
  key?: THREE.Group;
  lamp: THREE.Group;
}

function assemble({ body, head, arms, legs, lids, tails, key, lamp }: Rig): Figure {
  const root = new THREE.Group();
  const upper = new THREE.Group();
  head.add(lids);
  upper.add(body, head, ...arms, ...tails);
  if (key) upper.add(key);
  root.add(upper, ...legs);
  arms[1].add(lamp);
  return {
    root,
    animate(time, stride) {
      const step = time * 11;
      const swing = Math.sin(step) * stride;
      legs[0].rotation.x = swing * 0.75;
      legs[1].rotation.x = -swing * 0.75;
      arms[0].rotation.x = -swing * 0.8;
      // 등불 든 팔은 늘 앞으로 들고 있다.
      arms[1].rotation.x = -1.15 + swing * 0.18 + Math.sin(time * 1.8) * 0.03;
      lamp.rotation.x = 1.15 - swing * 0.3 + Math.sin(time * 2.3) * 0.08;
      upper.position.y = Math.abs(Math.cos(step)) * 0.055 * stride + Math.sin(time * 2.2) * 0.009 * (1 - stride);
      upper.rotation.z = Math.sin(step) * 0.055 * stride;
      upper.rotation.x = 0.07 * stride;
      head.rotation.y = Math.sin(time * 0.7) * 0.16 * (1 - stride);
      head.rotation.z = Math.sin(time * 1.1) * 0.035;
      lids.visible = time % 3.9 < 0.13 || (time + 1.1) % 9.7 < 0.13;
      tails.forEach((t, i) => (t.rotation.x = stride * (0.55 + Math.sin(step + i) * 0.22) + Math.sin(time * 1.6 + i * 1.3) * 0.045));
      // 태엽은 움직일 때 빠르게 풀린다.
      if (key) key.rotation.z = -(time * 0.7 + (stride > 0.02 ? step * 0.35 : 0));
    },
  };
}

/** 톱니바퀴 장식 */
const cog = (k: Kit, at: V3, r: number, color: string, turn: V3 = [0, 0, 0]) =>
  k.group({ at, turn }, () => {
    k.ring(r * 0.72, r * 0.2, color, [0, 0, 0], { finish: 'metal' }).ball(r * 0.24, PALE, [0, 0, 0], { finish: 'metal' });
    around(8, (x, y, a) => k.box([r * 0.34, r * 0.28, r * 0.3], color, [x * r, y * r, 0], { finish: 'metal', turn: [0, 0, a], r: 0 }));
    around(3, (x, y) => k.wire([[0, 0, 0], [x * r * 0.7, y * r * 0.7, 0]], r * 0.1, color, { finish: 'metal' }));
  });

/** 태엽장이 도로시: 곱슬 붉은 머리, 놋쇠 고글, 공구를 꽂은 앞치마, 등에 꽂힌 태엽 */
export function dorothy(): Figure {
  const COAT = '#dd8a38';
  const SHADE = '#b9662a';
  const TEAL = '#35908c';
  const CREAM = '#fff0cf';
  const body = part('dorothy-body', [0, 0, 0], (k) => {
    // 레이스 속치마 위로 주름 잡힌 외투
    k.drape([[0, 0.215], [0.3, 0.215], [0.31, 0.235], [0.2, 0.36]], 16, 0.05, CREAM);
    k.drape([[0, 0.25], [0.325, 0.25], [0.338, 0.265], [0.322, 0.31], [0.275, 0.4], [0.222, 0.49], [0.21, 0.53]], 11, 0.075, COAT);
    around(44, (x, z) => k.ball(0.0085, CREAM, [x * 0.334, 0.288, z * 0.334], { finish: 'cloth' }));
    k.lathe([[0.2, 0.5], [0.222, 0.54], [0.215, 0.62], [0.17, 0.7], [0.13, 0.745], [0, 0.75]], COAT, [0, 0, 0], { finish: 'cloth', sides: 40 });
    // 가죽 앞치마와 바느질 자국
    k.slab(smooth([[-0.085, 0.17], [0.085, 0.17], [0.13, 0.03], [0.155, -0.14], [0.1, -0.19], [-0.1, -0.19], [-0.155, -0.14], [-0.13, 0.03]], 3), 0.014, LEATHER, [0, 0.49, 0.262], { turn: [-0.36, 0, 0], bevel: 0.008, finish: 'cloth' });
    for (let i = 0; i < 9; i++) k.box([0.018, 0.005, 0.006], '#e8c491', [-0.104 + i * 0.026, 0.311, 0.345], { r: 0, turn: [-0.36, 0, 0] });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) k.box([0.005, 0.02, 0.006], '#e8c491', [s * (0.082 + i * 0.0068), 0.625 - i * 0.033, 0.228 + i * 0.0124], { r: 0, turn: [-0.36, 0, 0] });
      k.wire([[s * 0.1, 0.66, 0.185], [s * 0.115, 0.73, 0.1], [s * 0.1, 0.74, -0.03]], 0.017, LEATHER, { finish: 'cloth' }).ball(0.018, BRASS, [s * 0.1, 0.655, 0.196], { finish: 'metal' });
    }
    // 허리띠, 버클, 주머니에 꽂은 공구
    k.lathe([[0.2, 0.47], [0.24, 0.478], [0.24, 0.528], [0.2, 0.536]], DARK_LEATHER, [0, 0, 0], { finish: 'cloth', sides: 44 }).box([0.094, 0.078, 0.02], BRASS, [0, 0.5, 0.262], { finish: 'metal', r: 0.012 }).box([0.056, 0.042, 0.024], DARK_LEATHER, [0, 0.5, 0.263], { r: 0.006 }).box([0.05, 0.01, 0.012], PALE, [0.012, 0.5, 0.277], { finish: 'metal', r: 0.003 });
    around(18, (x, z) => k.ball(0.008, PALE, [x * 0.241, 0.503, z * 0.241], { finish: 'metal' }));
    k.box([0.14, 0.085, 0.034], '#8f5a38', [0, 0.4, 0.316], { turn: [-0.36, 0, 0], r: 0.012, finish: 'cloth' });
    for (const [x, h, c] of [[-0.042, 0.1, '#c8402f'], [0.0, 0.075, '#e5b54a'], [0.042, 0.092, '#3f7fa8']] as [number, number, string][]) k.lathe([[0.007, -0.04], [0.007, 0], [0.013, 0.008], [0.015, h * 0.5], [0.009, h * 0.72], [0, h * 0.74]], c, [x, 0.435, 0.306], { turn: [-0.3, 0, x * 2], finish: 'china' });
    // 옆 가방과 어깨끈
    k.group({ at: [-0.245, 0.42, 0.09], turn: [0, -1.05, 0] }, () => {
      k.box([0.15, 0.13, 0.075], LEATHER, [0, 0, 0], { finish: 'cloth', r: 0.018 }).slab(smooth([[-0.078, 0.062], [0.078, 0.062], [0.07, -0.02], [0, -0.04], [-0.07, -0.02]], 4), 0.01, '#94603c', [0, 0.005, 0.042], { finish: 'cloth', bevel: 0.004 }).box([0.022, 0.034, 0.014], BRASS, [0, -0.02, 0.052], { finish: 'metal', r: 0.004 });
    });
    k.wire([[-0.24, 0.48, 0.1], [-0.1, 0.62, 0.2], [0.07, 0.72, 0.13], [0.1, 0.72, -0.08], [-0.06, 0.6, -0.2], [-0.24, 0.48, 0.02]], 0.0145, DARK_LEATHER, { finish: 'cloth' });
    cog(k, [0.185, 0.6, 0.12], 0.034, BRASS, [0, 0.95, 0]);
    // 등판과 태엽 구멍
    k.box([0.03, 0.2, 0.01], SHADE, [0, 0.38, -0.3], { turn: [0.36, 0, 0], r: 0.004 }).tube(0.062, 0.07, 0.03, BRASS, [0, 0.55, -0.21], { turn: [Math.PI / 2 + 0.05, 0, 0], finish: 'metal' });
    around(6, (x, y) => k.ball(0.009, PALE, [x * 0.052, 0.55 + y * 0.052, -0.226], { finish: 'metal' }));
    // 굵은 실로 뜬 목도리
    for (let row = 0; row < 3; row++) k.wire(Array.from({ length: 22 }, (_, i) => [Math.cos((i / 22) * TAU) * (0.142 + (row === 1 ? 0.02 : 0)), 0.695 + row * 0.03 + Math.sin(i * 2.2) * 0.005, Math.sin((i / 22) * TAU) * (0.142 + (row === 1 ? 0.02 : 0))] as V3), 0.026, row === 1 ? '#49aba5' : TEAL, { closed: true, finish: 'cloth' });
    k.ball(0.042, '#49aba5', [0.075, 0.7, 0.155], { finish: 'cloth', scale: [1.1, 0.95, 0.9] });
  });

  const head = part('dorothy-head', [0, 0.72, 0], (k) => {
    const [R, CY] = [0.285, 0.2];
    k.ball(R, SKIN, [0, CY, 0], { scale: [1, 0.97, 0.97] });
    eyes(k, R, CY, 0.195, '#3f9a68');
    k.ball(0.03, '#f0b795', onHead(R, CY, 0, 0.145, 0.006), { scale: [1, 0.85, 0.9] });
    // 웃는 입과 앞니, 주근깨, 눈썹
    k.wire([onHead(R, CY, -0.055, 0.092, 0.002), onHead(R, CY, -0.026, 0.07, 0.004), onHead(R, CY, 0.026, 0.07, 0.004), onHead(R, CY, 0.055, 0.092, 0.002)], 0.0085, '#9c3f3a').box([0.026, 0.014, 0.006], '#ffffff', onHead(R, CY, 0, 0.0755, 0.006), { r: 0.003, turn: [0.42, 0, 0] });
    for (const [x, y] of [[0.045, 0.137], [0.066, 0.122], [0.073, 0.145], [0.093, 0.128], [0.112, 0.137]]) for (const s of [-1, 1]) k.ball(0.0062, '#c9805a', onHead(R, CY, s * x, y, 0.001));
    for (const s of [-1, 1]) k.wire([onHead(R, CY, s * 0.05, 0.293, 0.006), onHead(R, CY, s * 0.1, 0.309, 0.006), onHead(R, CY, s * 0.15, 0.288, 0.006)], 0.0115, '#8f3420', { finish: 'cloth' });
    // 머리카락: 밑머리 위에 돌돌 말린 머리채
    const HAIR = ['#bb4a2c', '#cf5e36', '#a33c24'];
    k.ball(0.3, HAIR[2], [0, 0.235, -0.052], { finish: 'cloth', scale: [1.03, 1.02, 0.96] });
    const ringlet = (x: number, y: number, z: number, len: number, r: number, i: number) => {
      const n = 9;
      k.wire(Array.from({ length: n }, (_, j) => { const t = j / (n - 1); const w = r * (0.9 - t * 0.45); return [x * (1 + t * 0.1) + Math.cos(t * 13 + i) * w, y - t * len, z * (1 + t * 0.1) + Math.sin(t * 13 + i) * w] as V3; }), r * 0.8, HAIR[i % 3], { finish: 'cloth' }).ball(r * 0.8, HAIR[i % 3], [x * 1.1 + Math.cos(13 + i) * r * 0.45, y - len, z * 1.1 + Math.sin(13 + i) * r * 0.45], { finish: 'cloth' });
    };
    for (let i = 0; i < 15; i++) {
      const a = Math.PI * 0.95 + (i / 14) * Math.PI * 1.1;
      ringlet(Math.cos(a) * 0.3, 0.27 + Math.sin(i * 2.1) * 0.02, Math.sin(a) * 0.275 - 0.005, 0.3 + (i % 3) * 0.045, 0.05, i);
    }
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      ringlet(Math.cos(a) * 0.24, 0.41, Math.sin(a) * 0.22 - 0.03, 0.17, 0.05, i + 1);
    }
    const curl = (x: number, y: number, z: number, r: number, i: number, turn: V3) =>
      k.group({ at: [x, y, z], turn }, () => {
        k.ball(r, HAIR[i % 3], [0, 0, 0], { finish: 'cloth', scale: [1, 1, 0.7] });
        k.wire(Array.from({ length: 9 }, (_, j) => [Math.cos(j * 0.85) * r * (0.95 - j * 0.1), Math.sin(j * 0.85) * r * (0.95 - j * 0.1), r * (0.28 + j * 0.055)] as V3), r * 0.24, HAIR[(i + 1) % 3], { finish: 'cloth' });
      });
    for (const [x, y, r, i] of [[-0.215, 0.35, 0.062, 0], [-0.145, 0.4, 0.06, 1], [-0.055, 0.43, 0.06, 2], [0.05, 0.43, 0.064, 0], [0.145, 0.4, 0.06, 2], [0.215, 0.35, 0.062, 1]]) curl(x, y, 0.232 - Math.abs(x) * 0.42, r, i, [-0.62, x * 2.4, 0]);
    for (let i = 0; i < 8; i++) curl(Math.cos(i * 0.785) * 0.13, 0.5 - (i % 2) * 0.012, Math.sin(i * 0.785) * 0.13 - 0.04, 0.078, i, [-1.4 + Math.sin(i * 0.785) * 0.4, 0, i]);
    curl(0, 0.535, -0.035, 0.078, 1, [-1.5, 0, 0]);
    // 고글
    k.wire(Array.from({ length: 24 }, (_, i) => [Math.cos((i / 24) * TAU) * 0.288, 0.41 - Math.sin((i / 24) * TAU) * 0.03, Math.sin((i / 24) * TAU) * 0.3 - 0.045] as V3), 0.021, DARK_LEATHER, { closed: true, finish: 'cloth' });
    for (const x of [-0.097, 0.097])
      k.group({ at: [x, 0.402, 0.268], turn: [-0.46, x * 1.6, 0] }, () => {
        k.lathe([[0.076, 0], [0.09, 0.01], [0.092, 0.045], [0.084, 0.062], [0.068, 0.062], [0.066, 0.045]], BRASS, [0, 0, -0.02], { turn: FLAT, finish: 'metal', sides: 32 }).ball(0.069, '#5fd0cc', [0, 0, 0.02], { finish: 'china', scale: [1, 1, 0.26] });
        k.slab([[-0.05, 0.01], [-0.02, 0.045], [-0.005, 0.045], [-0.04, 0]], 0.002, '#e6fffb', [0, 0, 0.041], { finish: 'glow', bevel: 0 });
        around(10, (cx, cy) => k.ball(0.0075, PALE, [cx * 0.09, cy * 0.09, 0.024], { finish: 'metal' }));
      });
    k.box([0.034, 0.024, 0.02], DARK_LEATHER, [0, 0.41, 0.296], { r: 0.006 });
    cog(k, [0.272, 0.43, 0.08], 0.05, BRASS, [0, 1.1, 0.2]);
    cog(k, [0.27, 0.36, 0.12], 0.032, '#b9764a', [0, 1.1, 0]);
  });

  const arm = (s: number) =>
    part(`dorothy-arm${s}`, [s * 0.17, 0.66, 0], (k) => {
      k.ball(0.078, COAT, [s * 0.012, -0.012, 0], { finish: 'cloth', scale: [1, 1.05, 1.05] }).drape([[0.05, -0.23], [0.062, -0.21], [0.056, -0.13], [0.058, 0], [0, 0.02]], 7, 0.08, COAT, [s * 0.03, 0, 0], { turn: [0, 0, s * 0.12] });
      k.lathe([[0.045, 0], [0.069, 0.004], [0.074, 0.028], [0.069, 0.052], [0.045, 0.056]], CREAM, [s * 0.052, -0.252, 0], { finish: 'cloth' }).ball(0.011, BRASS, [s * 0.052 + s * 0.071, -0.225, 0.02], { finish: 'metal' });
      k.slab([[-0.026, -0.026], [0.026, -0.026], [0.026, 0.026], [-0.026, 0.026]], 0.006, TEAL, [s * 0.088, -0.12, 0.022], { turn: [0, s * 1.2, 0.1], bevel: 0.003, finish: 'cloth' });
      hand(k, [s * 0.052, -0.25, 0], s, LEATHER);
    });
  const leg = (x: number) =>
    part(`dorothy-leg${x}`, [x, 0.26, 0], (k) => {
      for (let i = 0; i < 5; i++) k.tube(0.05, 0.05, 0.026, i % 2 ? TEAL : '#f7ead0', [0, -0.02 - i * 0.026, 0], { finish: 'cloth' });
      // 끈 달린 장화
      k.lathe([[0.056, 0], [0.062, 0.03], [0.058, 0.07], [0.068, 0.085], [0.066, 0.1], [0.05, 0.1]], '#6a3d29', [0, -0.215, -0.005], { finish: 'cloth' }).ball(0.074, '#6a3d29', [0, -0.205, 0.036], { finish: 'cloth', scale: [0.88, 0.66, 1.34] }).ball(0.05, DARK_LEATHER, [0, -0.207, 0.09], { finish: 'china', scale: [1.06, 0.72, 0.9] });
      k.slab(smooth([[-0.062, -0.05], [0.062, -0.05], [0.066, 0.05], [0.04, 0.142], [-0.04, 0.142], [-0.066, 0.05]], 4), 0.016, '#2e1c1a', [0, -0.246, 0], { turn: FLAT, bevel: 0.004 });
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.wire([[s * 0.026, -0.13 - i * 0.022, 0.056 + i * 0.006], [-s * 0.026, -0.147 - i * 0.022, 0.061 + i * 0.006]], 0.0045, CREAM);
      k.box([0.03, 0.026, 0.01], BRASS, [x > 0 ? 0.066 : -0.066, -0.16, 0], { turn: [0, Math.PI / 2, 0], finish: 'metal', r: 0.004 });
    });

  const key = part('dorothy-key', [0, 0.55, -0.31], (k) => {
    k.tube(0.022, 0.022, 0.2, BRASS, [0, 0, 0.05], { turn: FLAT, finish: 'metal' });
    for (const z of [-0.02, 0.02]) k.ring(0.028, 0.007, PALE, [0, 0, z], { finish: 'metal' });
    for (const s of [-1, 1]) {
      k.ring(0.066, 0.021, BRASS, [s * 0.088, 0, -0.06], { finish: 'metal' }).ring(0.066, 0.006, PALE, [s * 0.088, 0, -0.082], { finish: 'metal' });
      for (const y of [-1, 1]) k.ball(0.016, PALE, [s * 0.158, y * 0.034, -0.06], { finish: 'metal' });
    }
    k.ball(0.036, BRASS, [0, 0, -0.06], { finish: 'metal' }).ball(0.017, '#c22f45', [0, 0, -0.094], { finish: 'china' });
  });
  const tail = part('dorothy-tail', [0.085, 0.69, 0.165], (k) => {
    for (let i = 0; i < 8; i++) k.box([0.074, 0.026, 0.026], i % 3 === 1 ? CREAM : i % 2 ? '#49aba5' : TEAL, [i * 0.003, -0.02 - i * 0.025, 0.006 + i * 0.0075], { finish: 'cloth', r: 0.011, turn: [-0.28, 0, 0.1] });
    for (let i = 0; i < 5; i++) k.tube(0.005, 0.007, 0.045, TEAL, [-0.006 + i * 0.015, -0.236, 0.068], { finish: 'cloth', sides: 6, turn: [-0.2, 0, 0] });
  });
  const lamp = lantern();
  lamp.position.set(0.032, -0.33, 0.01);
  return assemble({ body, head, arms: [arm(-1), arm(1)], legs: [leg(-0.09), leg(0.09)], lids: lids(0.285, 0.2, 0.195, 'dorothy-lids'), tails: [tail], key, lamp });
}

/** 등대지기 바르톨로: 둥근 몸집, 흰 수염, 등대 불빛이 달린 모자 */
export function bartholo(): Figure {
  const COAT = '#2b6273';
  const DEEP = '#1f4958';
  const ROPE = '#e2c78e';
  const body = part('bartholo-body', [0, 0, 0], (k) => {
    k.drape([[0, 0.185], [0.315, 0.185], [0.345, 0.2], [0.362, 0.3], [0.352, 0.42], [0.31, 0.54], [0.25, 0.64], [0.17, 0.735], [0, 0.76]], 9, 0.028, COAT);
    k.ring(0.349, 0.0135, PALE, [0, 0.222, 0], { turn: FLAT, finish: 'cloth' }).ring(0.354, 0.006, PALE, [0, 0.25, 0], { turn: FLAT, finish: 'cloth' });
    // 여밈과 놋쇠 단추 두 줄, 넓은 깃
    const skin = (y: number) => (y < 0.42 ? 0.36 : 0.36 - (y - 0.42) * 0.52);
    k.wire([[0.03, 0.2, 0.348], [0.03, 0.32, 0.37], [0.03, 0.44, 0.355], [0.03, 0.55, 0.302]], 0.01, DEEP, { finish: 'cloth' });
    for (const y of [0.29, 0.38, 0.47]) for (const x of [-0.085, 0.13]) k.group({ at: [x, y, skin(y) - 0.004 - x * x * 0.8], turn: [-0.2, x * 2, 0] }, () => { k.tube(0.027, 0.027, 0.014, BRASS, [0, 0, 0], { turn: FLAT, finish: 'metal' }).ring(0.022, 0.005, PALE, [0, 0, 0.008], { finish: 'metal' }).ball(0.007, PALE, [0, 0, 0.01], { finish: 'metal' }); });
    for (const s of [-1, 1]) {
      k.slab(smooth([[0.01, -0.14], [0.05, 0.02], [0.12, 0.07], [0.19, 0.04], [0.12, -0.02]], 4).map(([x, y]) => [x * s, y]), 0.016, DEEP, [0, 0.62, 0.268], { turn: [-0.62, s * 0.35, 0], bevel: 0.007, finish: 'cloth' });
      // 술 달린 견장
      k.group({ at: [s * 0.215, 0.672, 0], turn: [0, 0, s * -0.6] }, () => {
        k.box([0.12, 0.02, 0.105], PALE, [0, 0, 0], { finish: 'cloth', r: 0.009 }).ball(0.016, BRASS, [-s * 0.03, 0.014, 0], { finish: 'metal' });
        for (let i = 0; i < 7; i++) k.tube(0.0065, 0.008, 0.05, BRASS, [s * 0.062, -0.026, -0.045 + i * 0.015], { finish: 'cloth', sides: 6 });
      });
      // 뚜껑 주머니
      k.group({ at: [s * 0.215, 0.315, 0.285], turn: [0.02, s * 0.66, 0] }, () => {
        k.box([0.115, 0.095, 0.02], COAT, [0, -0.012, 0], { finish: 'cloth', r: 0.008 }).box([0.128, 0.038, 0.03], DEEP, [0, 0.034, 0], { finish: 'cloth', r: 0.009 }).ball(0.011, BRASS, [0, 0.026, 0.018], { finish: 'metal' });
      });
    }
    // 열쇠 꾸러미, 밧줄 다발, 회중시계 줄
    k.wire([[-0.02, 0.42, 0.362], [0.05, 0.37, 0.384], [0.13, 0.385, 0.36]], 0.006, BRASS, { finish: 'metal' }).tube(0.03, 0.03, 0.012, BRASS, [-0.022, 0.4, 0.37], { turn: FLAT, finish: 'metal' });
    k.group({ at: [-0.32, 0.3, 0.13], turn: [0, -1.15, 0] }, () => {
      for (let i = 0; i < 3; i++) k.ring(0.062 + i * 0.007, 0.0125, i === 1 ? '#cfae70' : ROPE, [0, -0.02, 0.012 + i * 0.012], { finish: 'cloth' });
      k.wire([[0, 0.045, 0.02], [0.004, 0.07, 0.034], [0, 0.03, 0.05]], 0.01, '#cfae70', { finish: 'cloth' });
    });
    k.group({ at: [0.33, 0.3, 0.1], turn: [0, 1.2, 0] }, () => {
      k.ring(0.032, 0.005, BRASS, [0, 0.02, 0.012], { finish: 'metal' });
      for (const t of [-0.45, 0, 0.45]) k.group({ at: [0, -0.01, 0.014], turn: [0, 0, t] }, () => { k.tube(0.005, 0.005, 0.07, t ? BRASS : '#aab4c0', [0, -0.045, 0], { finish: 'metal' }).ring(0.012, 0.004, t ? BRASS : '#aab4c0', [0, -0.092, 0], { finish: 'metal' }).box([0.018, 0.007, 0.005], t ? BRASS : '#aab4c0', [0.01, -0.02, 0], { finish: 'metal', r: 0 }); });
    });
    // 꽈배기 무늬 터틀넥
    for (let row = 0; row < 2; row++) k.wire(Array.from({ length: 20 }, (_, i) => [Math.cos((i / 20) * TAU) * 0.172, 0.715 + row * 0.042, Math.sin((i / 20) * TAU) * 0.172] as V3), 0.034, '#efe2c4', { closed: true, finish: 'cloth' });
    around(26, (x, z, _, i) => k.wire([[x * 0.2, 0.685, z * 0.2], [x * 0.211, 0.72, z * 0.211], [x * 0.2, 0.785, z * 0.2]], 0.009, i % 2 ? '#d8c69e' : '#fbf1da', { finish: 'cloth' }));
  });

  const head = part('bartholo-head', [0, 0.75, 0], (k) => {
    const [R, CY] = [0.265, 0.19];
    const WHITE = ['#f6f2f4', '#e2dde6', '#ffffff'];
    k.ball(R, SKIN, [0, CY, 0], { scale: [1, 1, 0.97] });
    eyes(k, R, CY, 0.225, '#3f78a8');
    k.ball(0.268, WHITE[1], [0, 0.165, -0.022], { finish: 'cloth', scale: [1.02, 0.98, 1] });
    for (let row = 0; row < 3; row++) for (let i = 0; i < 13; i++) {
      const a = Math.PI * 0.97 + (i / 12) * Math.PI * 1.06;
      const [x, z] = [Math.cos(a), Math.sin(a)];
      const y = 0.29 - row * 0.085;
      const w = Math.sqrt(R * R - (y - 0.045 - CY) ** 2) + 0.004;
      k.wire([[x * w, y + 0.03, z * w], [x * (w + 0.026), y - 0.03, z * (w + 0.026)], [x * (w + 0.02), y - 0.09, z * (w + 0.02)], [x * (w + 0.045), y - 0.115 + (i % 3) * 0.01, z * (w + 0.045)]], 0.034, WHITE[(i + row) % 3], { finish: 'cloth' }).ball(0.034, WHITE[(i + row) % 3], [x * (w + 0.045), y - 0.115 + (i % 3) * 0.01, z * (w + 0.045)], { finish: 'cloth' });
    }
    k.ball(0.055, '#e59a80', onHead(R, CY, 0, 0.17, 0.012), { scale: [1.12, 0.9, 0.95] });
    for (const s of [-1, 1]) {
      // 눈가 주름과 숱 많은 눈썹
      for (const y of [0.215, 0.235]) k.wire([onHead(R, CY, s * 0.163, y, 0.002), onHead(R, CY, s * 0.19, y + (y - 0.225) * 0.9, 0.001)], 0.0035, '#d49a7a');
      for (let i = 0; i < 5; i++) k.ball(0.028, WHITE[i % 3], onHead(R, CY, s * (0.05 + i * 0.026), 0.312 - Math.abs(i - 1.5) * 0.008, 0.007), { finish: 'cloth', scale: [1.15, 0.62, 0.6], turn: [0, 0, s * (0.35 - i * 0.22)] });
      // 양 끝이 말린 콧수염
      for (let j = 0; j < 4; j++) k.wire([[s * 0.008, 0.125 - j * 0.012, 0.268], [s * 0.07, 0.122 - j * 0.014, 0.272], [s * 0.135, 0.098 - j * 0.008, 0.238], [s * 0.18, 0.125 - j * 0.008, 0.2], [s * 0.172, 0.15, 0.19]], 0.0155 - j * 0.001, WHITE[j % 3], { finish: 'cloth' });
    }
    // 수염: 결을 따라 흘러내리는 가닥들
    k.ball(0.225, WHITE[1], [0, 0.03, 0.045], { finish: 'cloth', scale: [1.06, 0.72, 0.86] });
    for (let i = 0; i < 19; i++) {
      const u = (i / 18) * 2 - 1;
      const a = u * 1.62;
      const [x, z] = [Math.sin(a) * 0.245, Math.cos(a) * 0.215 + 0.012];
      const len = 0.27 - Math.abs(u) ** 1.6 * 0.2;
      for (const [d, back] of [[0, 0], [0.55, 0.03]]) k.wire([[x, 0.1 + Math.abs(u) * 0.05, z - back], [x * 0.98 + Math.sin(i * 2.3) * 0.012, 0.06 - len * 0.35, z + 0.03 - back], [x * 0.74 + Math.sin(i * 1.7 + d) * 0.02, 0.06 - len * 0.72, z * 0.9 + 0.036 - back], [x * 0.5 + Math.sin(i + d) * 0.022, 0.06 - len * (1 - d * 0.16), z * 0.84 + 0.03 - back]], 0.0225 - d * 0.006, WHITE[(i + (d ? 1 : 0)) % 3], { finish: 'cloth' });
    }
    k.wire([[-0.03, 0.078, 0.268], [0, 0.07, 0.274], [0.03, 0.078, 0.268]], 0.0085, '#b5584c');
    // 모자: 심을 넣은 정수리, 금줄, 닻 문장, 챙
    k.lathe([[0.2, 0], [0.274, 0.005], [0.284, 0.075], [0.288, 0.095], [0.325, 0.15], [0.33, 0.174], [0.285, 0.212], [0.16, 0.236], [0, 0.242]], '#25466a', [0, 0.32, -0.02], { finish: 'cloth', sides: 48, turn: [-0.05, 0, 0] });
    k.wire(Array.from({ length: 28 }, (_, i) => [Math.cos((i / 28) * TAU) * 0.329, 0.496, Math.sin((i / 28) * TAU) * 0.329 - 0.028] as V3), 0.008, '#1a3350', { closed: true, finish: 'cloth' });
    for (const y of [0.342, 0.385]) k.ring(0.287, 0.0095, BRASS, [0, y, -0.02], { turn: FLAT, finish: 'metal' });
    for (let i = 0; i < 30; i++) k.wire([[Math.cos((i / 30) * TAU) * 0.29, 0.35, Math.sin((i / 30) * TAU) * 0.29 - 0.02], [Math.cos(((i + 0.8) / 30) * TAU) * 0.29, 0.378, Math.sin(((i + 0.8) / 30) * TAU) * 0.29 - 0.02]], 0.0058, PALE, { finish: 'metal' });
    k.slab(smooth([[-0.23, 0.02], [-0.19, 0.1], [0, 0.175], [0.19, 0.1], [0.23, 0.02], [0.13, 0.05], [0, 0.065], [-0.13, 0.05]], 5), 0.016, '#14202f', [0, 0.328, 0.185], { turn: [Math.PI / 2 - 0.32, 0, 0], bevel: 0.007, finish: 'china' });
    k.group({ at: [0, 0.452, 0.292], turn: [0.1, 0, 0] }, () => {
      // 이마의 작은 등대 등
      k.lathe([[0.078, 0], [0.082, 0.02], [0.066, 0.04], [0.062, 0.085], [0.074, 0.098], [0.07, 0.106], [0.052, 0.1]], BRASS, [0, 0, -0.03], { turn: FLAT, finish: 'metal', sides: 32 }).ball(0.054, '#fff4c4', [0, 0, 0.055], { finish: 'glow', scale: [1, 1, 0.5] });
      for (const t of [0, Math.PI / 2]) k.wire([[Math.cos(t) * -0.062, Math.sin(t) * -0.062, 0.072], [0, 0, 0.09], [Math.cos(t) * 0.062, Math.sin(t) * 0.062, 0.072]], 0.0055, BRASS, { finish: 'metal' });
      around(8, (x, y) => k.ball(0.0085, PALE, [x * 0.078, y * 0.078, -0.012], { finish: 'metal' }));
    });
    for (const s of [-1, 1]) {
      k.wire([[s * 0.13, 0.4, 0.27], [s * 0.16, 0.44, 0.27], [s * 0.21, 0.455, 0.245]], 0.007, BRASS, { finish: 'metal' });
      for (const [x, y] of [[0.14, 0.425], [0.165, 0.455], [0.195, 0.47]]) k.ball(0.02, PALE, [s * x, y, 0.29 - x * 0.2], { finish: 'metal', scale: [0.5, 1, 0.35], turn: [0, 0, s * -0.7] });
      k.ball(0.016, BRASS, [s * 0.272, 0.36, 0.06], { finish: 'metal' });
    }
  });
  const glow = halo('#fff0b8', 0.6, 0.55);
  glow.position.set(0, 0.45, 0.4);
  head.add(glow);

  const arm = (s: number) =>
    part(`bartholo-arm${s}`, [s * 0.22, 0.64, 0], (k) => {
      k.ball(0.094, COAT, [s * 0.015, -0.02, 0], { finish: 'cloth' }).drape([[0.07, -0.25], [0.084, -0.23], [0.076, -0.13], [0.08, -0.02], [0, 0.02]], 7, 0.07, COAT, [s * 0.04, 0, 0], { turn: [0, 0, s * 0.2] });
      k.lathe([[0.062, 0], [0.092, 0.004], [0.096, 0.03], [0.088, 0.066], [0.06, 0.07]], DEEP, [s * 0.088, -0.268, 0.004], { finish: 'cloth' });
      for (const y of [0.018, 0.048]) k.ring(0.093, 0.005, PALE, [s * 0.088, -0.268 + y, 0.004], { turn: FLAT, finish: 'cloth' });
      hand(k, [s * 0.086, -0.265, 0.012], s, '#efbf98', 1.24);
    });
  const leg = (x: number) =>
    part(`bartholo-leg${x}`, [x, 0.24, 0], (k) => {
      const BOOT = '#e8b23e';
      k.tube(0.074, 0.072, 0.12, '#2a3850', [0, -0.03, 0], { finish: 'cloth' }).lathe([[0.066, 0], [0.078, 0.03], [0.074, 0.07], [0.088, 0.1], [0.092, 0.128], [0.076, 0.13]], BOOT, [0, -0.205, 0], { finish: 'china' }).ring(0.09, 0.0085, '#c98f28', [0, -0.092, 0], { turn: FLAT, finish: 'china' });
      k.ball(0.092, BOOT, [0, -0.182, 0.044], { finish: 'china', scale: [0.88, 0.64, 1.34] }).slab(smooth([[-0.078, -0.06], [0.078, -0.06], [0.082, 0.06], [0.05, 0.172], [-0.05, 0.172], [-0.082, 0.06]], 4), 0.016, '#6b4a20', [0, -0.226, 0], { turn: FLAT, bevel: 0.005 });
      for (let i = 0; i < 3; i++) k.wire([[-0.05, -0.135 + i * 0.002, 0.088 + i * 0.02], [0, -0.126 - i * 0.004, 0.1 + i * 0.021], [0.05, -0.135 + i * 0.002, 0.088 + i * 0.02]], 0.0045, '#c98f28', { finish: 'china' });
      k.box([0.012, 0.045, 0.028], '#c98f28', [Math.sign(x) * 0.082, -0.13, 0], { finish: 'china', r: 0.004 });
    });
  const lamp = lantern();
  lamp.position.set(0.075, -0.37, 0.02);
  return assemble({ body, head, arms: [arm(-1), arm(1)], legs: [leg(-0.12), leg(0.12)], lids: lids(0.265, 0.19, 0.225, 'bartholo-lids'), tails: [], lamp });
}

export const hero = (seat: number): Figure => (seat === 0 ? dorothy() : bartholo());
/** 멀리서 작게 보일 때 쓰는 가벼운 인물 */
export const smallHero = (seat: number): Figure => simply(() => hero(seat));
export const smallLandlord = (): Figure => simply(landlord);

/** 자정의 집주인: 얼굴 대신 어둠이 있고, 가슴에 자정을 가리키는 시계를, 머리에 불 켜진 작은 집을 얹었다. 키 약 2.7 */
export function landlord(): Figure {
  const COAT = '#2a2350';
  const LINING = '#6d1f3c';
  const EDGE = '#8f7bd0';
  const VEST = '#3f2a5c';
  const BONE = '#d9d0e6';
  const body = part('landlord-body', [0, 0, 0], (k) => {
    // 안쪽 조끼와 주름 깊은 외투
    k.lathe([[0, 0.45], [0.27, 0.45], [0.255, 0.8], [0.235, 1.1], [0.27, 1.38], [0.27, 1.55], [0.16, 1.7], [0, 1.72]], VEST, [0, 0, 0], { finish: 'cloth', sides: 40 });
    const cloak = (r: number): [number, number][] => [[0, 0.3], [0.44 * r, 0.12], [0.475 * r, 0.14], [0.43 * r, 0.4], [0.37 * r, 0.72], [0.315 * r, 1.0], [0.29 * r, 1.22]];
    k.drape(cloak(1), 12, 0.13, COAT, [0, 0, -0.015], { hem: 0.17 });
    k.drape(cloak(1.09).slice(1), 9, 0.15, '#1e1938', [0, 0.05, -0.07], { hem: 0.24 });
    // 앞이 벌어지며 보이는 붉은 안감
    k.group({ at: [0, 0.6, 0.415], turn: [-0.15, 0, 0] }, () => {
      const lining = smooth([[-0.045, 0.6], [0.045, 0.6], [0.1, 0.25], [0.17, -0.22], [0.06, -0.32], [0, -0.22], [-0.07, -0.34], [-0.17, -0.2], [-0.1, 0.25]], 4);
      k.slab(lining, 0.02, LINING, [0, 0, 0], { bevel: 0.01, finish: 'cloth' }).wire(lining.map(([x, y]) => [x, y, 0.018] as V3), 0.0095, BRASS, { closed: true, finish: 'metal' });
      // 단추와 덩굴 자수
      for (let i = 0; i < 6; i++) {
        const y = 0.36 - i * 0.1;
        k.ball(0.014, PALE, [0, y, 0.024], { finish: 'metal' });
        for (const s of [-1, 1]) k.wire([[s * 0.016, y - 0.02, 0.022], [s * (0.045 + i * 0.007), y - 0.012, 0.024], [s * (0.052 + i * 0.008), y + 0.026, 0.024], [s * (0.03 + i * 0.006), y + 0.03, 0.024]], 0.005, '#d98a55', { finish: 'metal' });
      }
    });
    for (const s of [-1, 1]) {
      // 망토 어깨: 겹겹의 깃과 금테
      k.group({ at: [s * 0.2, 1.555, 0], turn: [0, 0, s * -0.42] }, () => {
        k.drape([[0, -0.2], [0.25, -0.19], [0.24, -0.1], [0.15, 0.04], [0, 0.08]], 9, 0.09, COAT, [0, 0, 0], { hem: 0.09 }).drape([[0, -0.08], [0.2, -0.08], [0.19, -0.02], [0.11, 0.08], [0, 0.11]], 9, 0.09, '#3a3168', [0, 0, 0], { hem: 0.06 });
        k.ring(0.1, 0.012, BRASS, [0, 0.085, 0], { turn: FLAT, finish: 'metal' }).ball(0.034, '#c22f45', [0, 0.115, 0], { finish: 'china' });
        around(6, (x, z) => k.lathe([[0.017, 0], [0.012, 0.03], [0, 0.08]], BRASS, [x * 0.1, 0.09, z * 0.1], { finish: 'metal', sides: 6 }));
      });
      // 머리 뒤로 높이 선 깃: 붉은 안쪽과 금테
      const collar = smooth([[0.0, -0.3], [0.15, -0.28], [0.22, -0.06], [0.3, 0.16], [0.36, 0.46], [0.27, 0.36], [0.17, 0.27], [0.06, 0.2], [-0.01, 0.12]], 4).map(([x, y]) => [x * s * 1.42, y] as [number, number]);
      k.slab(collar, 0.03, COAT, [0, 1.54, -0.43], { turn: [-0.1, s * -0.35, 0], bevel: 0.012, finish: 'cloth' });
      k.slab(collar.map(([x, y]) => [x * 0.9 + s * 0.008, y * 0.88 + 0.01]), 0.012, LINING, [0, 1.54, -0.402], { turn: [-0.1, s * -0.35, 0], bevel: 0.004, finish: 'cloth' });
      k.wire(collar.map(([x, y]) => [x, y, 0.02] as V3), 0.009, PALE, { at: [0, 1.54, -0.43], turn: [-0.1, s * -0.35, 0], closed: true, finish: 'metal' });
      // 조끼에서 늘어진 사슬
      for (let i = 0; i <= 12; i++) { const t = i / 12; k.ring(0.014, 0.0045, BRASS, [s * (0.17 + t * 0.12), 1.2 - Math.sin(t * Math.PI) * 0.12 - t * 0.16, 0.29 - t * 0.02 + Math.sin(t * Math.PI) * 0.05], { turn: [0, i % 2 ? 1.3 : 0.2, t], finish: 'metal' }); }
    }
    // 목장식과 브로치
    for (const [y, w] of [[1.6, 0.1], [1.55, 0.085], [1.505, 0.065]]) for (let i = -2; i <= 2; i++) k.ball(w * 0.42, BONE, [i * w * 0.42, y - Math.abs(i) * 0.006, 0.285 - Math.abs(i) * 0.01], { finish: 'cloth', scale: [0.75, 1, 0.45] });
    k.ball(0.03, '#c22f45', [0, 1.625, 0.305], { finish: 'china', scale: [1, 1.2, 0.7] }).ring(0.032, 0.007, PALE, [0, 1.625, 0.305], { finish: 'metal', scale: [1, 1.2, 1] });
    // 가슴의 자정 시계
    k.group({ at: [0, 1.29, 0.3] }, () => {
      k.lathe([[0.13, 0], [0.19, 0], [0.2, 0.02], [0.186, 0.05], [0.16, 0.055], [0.152, 0.036]], BRASS, [0, 0, -0.02], { turn: FLAT, finish: 'metal', sides: 48 }).tube(0.156, 0.156, 0.03, '#ffe3a0', [0, 0, 0], { turn: FLAT, finish: 'glow', sides: 40 });
      around(24, (x, y, _, i) => k.ball(i % 2 ? 0.009 : 0.013, PALE, [x * 0.193, y * 0.193, 0.022], { finish: 'metal' }));
      around(12, (x, y, a, i) => k.box([i % 3 ? 0.02 : 0.034, i % 3 ? 0.008 : 0.013, 0.006], INK, [x * 0.128, y * 0.128, 0.018], { turn: [0, 0, a], r: 0 }));
      around(60, (x, y, a) => k.box([0.007, 0.0025, 0.004], '#7a4a20', [x * 0.148, y * 0.148, 0.017], { turn: [0, 0, a], r: 0 }));
      k.ring(0.075, 0.004, '#a8642a', [0, 0, 0.016], { finish: 'metal' });
      cog(k, [0.028, -0.045, 0.014], 0.034, '#a8642a');
      cog(k, [-0.034, -0.062, 0.014], 0.022, '#8a4a22');
      k.slab([[-0.01, -0.02], [0.004, -0.02], [0.012, 0.05], [-0.003, 0.092], [-0.018, 0.05]], 0.006, INK, [-0.004, 0, 0.022], { bevel: 0.002 }).slab([[-0.004, -0.03], [0.008, -0.03], [0.011, 0.08], [0.003, 0.128], [-0.005, 0.08]], 0.006, '#7a1626', [0.004, 0, 0.03], { bevel: 0.002 }).ball(0.014, BRASS, [0, 0, 0.034], { finish: 'metal' });
      // 유리에 난 금
      k.wire([[0.15, 0.02, 0.026], [0.09, 0.034, 0.026], [0.07, 0.008, 0.026], [0.03, 0.026, 0.026]], 0.003, '#8a5a2c').wire([[0.09, 0.034, 0.026], [0.08, 0.08, 0.026], [0.1, 0.11, 0.026]], 0.003, '#8a5a2c');
      k.lathe([[0.022, 0], [0.03, 0.014], [0.016, 0.028], [0.026, 0.05], [0, 0.066]], BRASS, [0, 0.185, 0], { finish: 'metal' });
      for (const s of [-1, 1]) k.wire([[s * 0.16, -0.12, 0], [s * 0.23, -0.1, 0.005], [s * 0.255, -0.02, 0.005], [s * 0.215, 0.02, 0.01], [s * 0.2, -0.02, 0.015]], 0.012, BRASS, { finish: 'metal' });
    });
    // 허리띠에 매단 방 열쇠들
    k.lathe([[0.25, 0], [0.315, 0.005], [0.312, 0.05], [0.25, 0.055]], '#171226', [0, 0.99, 0.0], { finish: 'cloth', sides: 44 }).box([0.11, 0.085, 0.03], BRASS, [0, 1.017, 0.322], { finish: 'metal', r: 0.012 }).box([0.06, 0.04, 0.034], INK, [0, 1.017, 0.324], { r: 0.006 });
    [-0.24, -0.17, 0.16, 0.23].forEach((x, i) =>
      k.group({ at: [x, 0.96, Math.sqrt(0.36 ** 2 - x * x)], turn: [-0.12, x * 2.6, (i % 2 ? 1 : -1) * 0.12] }, () => {
        const c = i % 2 ? '#c9d0da' : BRASS;
        k.ring(0.026, 0.006, c, [0, 0, 0], { finish: 'metal' }).tube(0.0075, 0.0075, 0.13, c, [0, -0.09, 0], { finish: 'metal' }).box([0.034, 0.012, 0.008], c, [0.016, -0.143, 0], { finish: 'metal', r: 0 }).box([0.026, 0.012, 0.008], c, [0.014, -0.118, 0], { finish: 'metal', r: 0 });
        k.box([0.034, 0.05, 0.006], '#e8d5a4', [-0.03, -0.05, 0.006], { r: 0.003 });
      }),
    );
  });
  const chest = halo('#ffce6a', 1.0, 0.42);
  chest.position.set(0, 1.29, 0.4);
  body.add(chest);

  const head = part('landlord-head', [0, 1.76, 0], (k) => {
    // 두건 속의 어둠, 이글거리는 눈, 꿰맨 듯한 웃음
    k.drape([[0.12, -0.12], [0.26, -0.1], [0.275, 0.05], [0.25, 0.2], [0.15, 0.31], [0, 0.33]], 7, 0.06, '#1b1632', [0, 0, -0.06], { hem: 0.05 });
    k.ball(0.205, '#06050c', [0, 0.115, 0.045], { scale: [0.92, 1.12, 0.92] });
    for (const s of [-1, 1]) {
      k.slab(smooth([[-0.05, -0.006], [0.0, -0.024], [0.05, 0.004], [0.045, 0.034], [-0.01, 0.018]], 4).map(([x, y]) => [x * s, y]), 0.012, '#ff4a2c', [s * 0.074, 0.13, 0.222], { finish: 'glow', bevel: 0.004, turn: [0, s * 0.3, 0] }).ball(0.014, '#fff0a8', [s * 0.072, 0.134, 0.236], { finish: 'glow' });
      k.wire([[s * 0.022, 0.148, 0.232], [s * 0.075, 0.172, 0.222], [s * 0.14, 0.196, 0.185]], 0.0105, '#2c2350', { finish: 'cloth' });
    }
    k.wire([[-0.105, 0.052, 0.2], [-0.05, 0.016, 0.23], [0.05, 0.016, 0.23], [0.105, 0.052, 0.2]], 0.0062, '#ff7a3c', { finish: 'glow' });
    for (let i = -4; i <= 4; i++) k.box([0.0055, 0.034, 0.006], '#ffb36a', [i * 0.021, 0.019 + i * i * 0.0017, 0.234 - i * i * 0.0014], { finish: 'glow', r: 0 });
    // 외알 안경과 줄
    k.ring(0.058, 0.0085, BRASS, [0.076, 0.13, 0.238], { finish: 'metal', turn: [0, 0.3, 0] }).wire([[0.13, 0.11, 0.22], [0.19, 0.0, 0.19], [0.17, -0.13, 0.2]], 0.005, PALE, { finish: 'metal' });
    // 구부러진 높은 모자 — 그 자체가 불 켜진 집이다
    k.group({ at: [0, 0.27, -0.02], turn: [-0.08, 0, 0.07] }, () => {
      k.lathe([[0, -0.015], [0.36, -0.03], [0.4, 0.012], [0.392, 0.03], [0.35, 0.004], [0.2, 0.025]], '#1a1530', [0, 0, 0], { finish: 'cloth', sides: 52 }).ring(0.394, 0.0095, BRASS, [0, 0.02, 0], { turn: FLAT, finish: 'metal' });
      k.lathe([[0.215, 0], [0.205, 0.12], [0.215, 0.27], [0.25, 0.44], [0.262, 0.47], [0.23, 0.482], [0, 0.47]], '#241d44', [0, 0.01, 0], { finish: 'cloth', sides: 44 });
      k.lathe([[0.2, 0], [0.222, 0.004], [0.217, 0.075], [0.2, 0.08]], '#a02c3c', [0, 0.02, 0], { finish: 'cloth', sides: 44 }).ring(0.222, 0.006, PALE, [0, 0.03, 0], { turn: FLAT, finish: 'metal' }).ring(0.217, 0.006, PALE, [0, 0.094, 0], { turn: FLAT, finish: 'metal' });
      const pane = (a: number, y: number, s: number) =>
        k.group({ at: [Math.sin(a) * 0.217, y, Math.cos(a) * 0.217], turn: [-0.05, a, 0], scale: s }, () => {
          k.box([0.075, 0.1, 0.02], '#0e0b1c', [0, 0, 0], { r: 0.006 }).box([0.055, 0.08, 0.016], '#ffcf6a', [0, 0, 0.006], { finish: 'glow', r: 0.003 }).box([0.007, 0.08, 0.012], '#0e0b1c', [0, 0, 0.01], { r: 0 }).box([0.055, 0.007, 0.012], '#0e0b1c', [0, 0.008, 0.01], { r: 0 }).box([0.09, 0.012, 0.03], EDGE, [0, -0.054, 0.008], { r: 0.003 }).slab([[-0.05, 0], [0.05, 0], [0, 0.03]], 0.016, EDGE, [0, 0.052, 0.004], { bevel: 0.002 });
        });
      for (const [a, y, s] of [[-0.55, 0.2, 1], [0.05, 0.21, 1.1], [0.7, 0.18, 0.9], [-0.25, 0.335, 0.85], [0.4, 0.345, 0.9], [-1.2, 0.29, 0.9], [1.35, 0.32, 0.9]]) pane(a, y, s);
      // 모자 위의 지붕과 굴뚝
      k.lathe([[0.26, 0], [0.285, 0.004], [0.2, 0.06], [0.08, 0.19], [0.02, 0.25], [0, 0.255]], '#54407f', [0, 0.475, 0], { sides: 6, finish: 'cloth' }).lathe([[0.016, 0], [0.024, 0.016], [0.008, 0.03], [0.016, 0.05], [0, 0.09]], BRASS, [0, 0.72, 0], { finish: 'metal' });
      k.box([0.065, 0.17, 0.065], '#7a3a48', [0.13, 0.62, -0.03], { turn: [0, 0, -0.12], r: 0.006 }).box([0.085, 0.022, 0.085], EDGE, [0.141, 0.705, -0.03], { turn: [0, 0, -0.12], r: 0.004 });
      // 띠에 꽂은 깃털과 열쇠 문장
      cog(k, [-0.17, 0.06, 0.145], 0.044, BRASS, [0, -0.85, 0]);
      for (const [t, c] of [[0.2, '#5a4a90'], [0.45, '#3d3168']] as [number, string][]) {
        const spine = Array.from({ length: 7 }, (_, i) => [-0.2 - Math.sin(t + i * 0.12) * i * 0.05, 0.07 + i * 0.058 - i * i * t * 0.006, 0.11 - i * 0.03] as V3);
        k.wire(spine, 0.005, BONE);
        spine.forEach(([x, y, z], i) => k.ball(0.042 - Math.abs(i - 3) * 0.005, c, [x, y, z], { finish: 'cloth', scale: [0.95, 1.1, 0.25], turn: [0, -0.7, 0.4 + t] }));
      }
    });
  });
  const stare = halo('#ff4a2e', 0.75, 0.5);
  stare.position.set(0, 0.13, 0.3);
  const homely = halo('#ffc45a', 0.75, 0.3);
  homely.position.set(0, 0.55, 0.26);
  head.add(stare, homely);

  const arm = (s: number) =>
    part(`landlord-arm${s}`, [s * 0.27, 1.58, 0.02], (k) => {
      k.wire([[0, 0, 0], [s * 0.17, -0.24, 0.03], [s * 0.19, -0.42, 0.08]], 0.078, COAT, { finish: 'cloth' });
      // 넓게 벌어진 소매와 레이스 소맷부리
      k.group({ at: [s * 0.19, -0.42, 0.08], turn: [-0.42, 0, s * -0.06] }, () => {
        k.drape([[0.07, -0.34], [0.165, -0.35], [0.17, -0.33], [0.12, -0.15], [0.082, 0.02], [0, 0.04]], 9, 0.14, COAT, [0, 0, 0], { hem: 0.12 }).drape([[0.06, -0.375], [0.105, -0.38], [0.1, -0.35], [0.06, -0.22], [0.04, -0.2]], 10, 0.16, BONE, [0, 0, 0], { hem: 0.03 });
        around(12, (x, z) => k.ball(0.0115, BRASS, [x * 0.142, -0.235, z * 0.142], { finish: 'metal' }));
        // 마디 굵은 긴 손가락과 손톱
        k.ball(0.052, BONE, [0, -0.4, 0], { finish: 'china', scale: [1.05, 1.15, 0.62] });
        const finger = (x: number, spread: number, len: number, z: number) => {
          const joints: V3[] = [[x, -0.43, z], [x + spread * 0.5, -0.43 - len * 0.42, z + 0.045], [x + spread * 0.9, -0.43 - len * 0.78, z + 0.05], [x + spread, -0.43 - len, z + 0.015]];
          k.wire(joints, 0.0145, BONE, { finish: 'china' });
          for (const j of joints.slice(0, 3)) k.ball(0.021, '#efe8f6', j, { finish: 'china' });
          k.lathe([[0, -0.055], [0.007, -0.03], [0.0125, 0], [0, 0.008]], '#5a3f78', joints[3], { finish: 'china', turn: [0.5, 0, 0], sides: 8 });
        };
        if (s > 0) {
          for (let f = 0; f < 4; f++) finger(-0.042 + f * 0.028, (f - 1.5) * 0.034, 0.25 - Math.abs(f - 1.6) * 0.03, 0);
          finger(-0.045, -0.06, 0.16, 0.03);
          return;
        }
        // 열쇠 고리를 감아쥔 손: 손가락이 고리 앞을 지나 구멍으로 말려 들어간다.
        const curl = (joints: V3[], claw: V3) => {
          k.wire(joints, 0.0148, BONE, { finish: 'china' });
          for (const j of joints.slice(0, -1)) k.ball(0.0205, '#efe8f6', j, { finish: 'china' });
          k.lathe([[0, -0.045], [0.007, -0.025], [0.0125, 0], [0, 0.008]], '#5a3f78', joints[joints.length - 1], { finish: 'china', turn: claw, sides: 8 });
        };
        for (let f = 0; f < 4; f++) {
          const x = -0.05 + f * 0.032;
          const d = Math.abs(f - 1.6) * 0.006;
          curl([[x, -0.435, 0.0], [x, -0.505 + d, 0.03], [x, -0.572 + d, 0.012], [x, -0.59 + d, -0.045], [x, -0.555, -0.088]], [Math.PI - 0.5, 0, 0]);
        }
        curl([[0.05, -0.41, 0.012], [0.082, -0.468, 0.045], [0.06, -0.52, 0.066], [0.022, -0.535, 0.064]], [0, 0, -1.35]);
      });
    });
  const arms = [arm(-1), arm(1)];
  // 감아쥔 손가락 사이에 매달려 따로 흔들리는 열쇠 고리. 고리의 맨 위가 원점이다.
  const keys = part('landlord-keys', [0, -0.535, -0.035], (k) => {
    const R = 0.115;
    k.ring(R, 0.0095, BRASS, [0, -R, 0], { finish: 'metal' }).ball(0.017, PALE, [R * 0.94, -R * 0.66, 0], { finish: 'metal' });
    [-0.95, -0.48, 0, 0.45, 0.92].forEach((t, i) => {
      const c = ['#c9d0da', BRASS, '#b9764a', BRASS, '#c9d0da'][i];
      const len = [0.12, 0.15, 0.19, 0.14, 0.12][i];
      k.group({ at: [Math.sin(t) * R, -R - Math.cos(t) * R, (i % 2 ? 1 : -1) * 0.012], turn: [0, (i % 2 ? 1 : -1) * 0.35, t * 0.32] }, () => {
        // 세 잎 손잡이, 마디 있는 대, 톱니
        k.ring(0.019, 0.0055, c, [0, -0.013, 0], { finish: 'metal' });
        for (const a of [-1, 0, 1]) k.ring(0.0165, 0.006, c, [a * 0.022, -0.05 - (a ? 0 : 0.016), 0], { finish: 'metal' });
        k.lathe([[0.008, 0], [0.013, 0.006], [0.008, 0.014]], PALE, [0, -0.098, 0], { finish: 'metal', sides: 12 }).tube(0.0075, 0.0075, len, c, [0, -0.085 - len / 2, 0], { finish: 'metal', sides: 10 }).ball(0.011, c, [0, -0.088 - len, 0], { finish: 'metal' });
        for (let j = 0; j < 3; j++) k.box([j === 1 ? 0.024 : 0.036, 0.011, 0.009], c, [j === 1 ? 0.014 : 0.02, -0.078 - len + j * 0.017, 0], { finish: 'metal', r: 0 });
      });
    });
    // 방 번호표
    k.wire([[R * 0.6, -R * 1.8, 0.01], [R * 0.75, -R * 2.2, 0.02], [R * 0.7, -R * 2.6, 0.022]], 0.003, '#e8d5a4').box([0.046, 0.07, 0.006], '#e8d5a4', [R * 0.7, -R * 2.6 - 0.034, 0.024], { r: 0.004, turn: [0, 0, 0.12] }).ring(0.011, 0.003, '#8f2436', [R * 0.7, -R * 2.6 - 0.036, 0.029], { turn: [0, 0, 0] });
  });
  const grip = new THREE.Group();
  grip.position.set(-0.19, -0.42, 0.08);
  grip.rotation.set(-0.42, 0, 0.06);
  grip.add(keys);
  arms[0].add(grip);

  // 발 대신 흩어지는 옷자락과 푸른 안개
  const wisps = Array.from({ length: 3 }, (_, n) =>
    part(`landlord-wisp${n}`, [0, 0.32, 0], (k) => {
      for (let i = 0; i < 5; i++) {
        const a = ((i * 3 + n) / 15) * TAU;
        const [x, z] = [Math.sin(a), Math.cos(a)];
        const len = 0.34 + ((i * 7 + n * 3) % 5) * 0.045;
        k.group({ at: [x * 0.36, 0, z * 0.34], turn: [0, a, 0] }, () => k.slab(smooth([[-0.075, 0.12], [0.075, 0.12], [0.06, -len * 0.4], [0.025, -len * 0.62], [0.034, -len], [-0.012, -len * 0.72], [-0.05, -len * 0.84], [-0.062, -len * 0.3]], 3), 0.012, i % 2 ? '#1e1938' : COAT, [0, 0, 0], { turn: [-0.12, 0, 0], bevel: 0.004, finish: 'cloth' }));
        k.wire([[x * 0.26, 0, z * 0.26], [x * 0.36, -0.2, z * 0.34], [x * 0.24, -0.36, z * 0.24], [x * 0.34, -0.5, z * 0.32]], 0.03, '#8f86e8', { finish: 'glass' });
      }
    }),
  );
  const root = new THREE.Group();
  const float = new THREE.Group();
  const aura = halo('#6a55d8', 3.4, 0.24);
  aura.position.set(0, 1.25, -0.4);
  const mist = [0, 1, 2, 3].map((i) => {
    const m = halo(i % 2 ? '#7468e0' : '#4c79c8', 1.1, 0.3);
    float.add(m);
    return m;
  });
  float.add(body, head, ...arms, ...wisps, aura);
  root.add(float);
  return {
    root,
    animate(time, stride) {
      float.position.y = 0.2 + Math.sin(time * 1.3) * 0.07;
      float.rotation.z = Math.sin(time * 0.8) * 0.035;
      float.rotation.x = 0.1 + stride * 0.3;
      head.rotation.y = Math.sin(time * 0.55) * 0.22;
      head.rotation.z = Math.sin(time * 0.43) * 0.12;
      arms[0].rotation.x = -0.25 - stride * 1.1 + Math.sin(time * 1.1) * 0.12;
      arms[1].rotation.x = -0.25 - stride * 1.1 + Math.sin(time * 1.1 + 1.6) * 0.12;
      arms[0].rotation.z = -0.08 - Math.sin(time * 0.9) * 0.05;
      arms[1].rotation.z = 0.08 + Math.sin(time * 0.9) * 0.05;
      // 열쇠는 팔이 기울어도 늘 아래로 늘어진다.
      keys.rotation.x = 0.42 - arms[0].rotation.x - float.rotation.x + Math.sin(time * 2.7) * 0.09;
      keys.rotation.z = Math.sin(time * 2.1 + 0.6) * 0.1;
      wisps.forEach((w, i) => {
        w.rotation.x = stride * 0.5 + Math.sin(time * 1.9 + i * 2.1) * 0.1;
        w.rotation.z = Math.cos(time * 1.5 + i * 2.1) * 0.1;
      });
      mist.forEach((m, i) => m.position.set(Math.sin(time * 0.6 + i * 1.57) * 0.42, 0.02 + Math.sin(time * 0.9 + i) * 0.1, Math.cos(time * 0.6 + i * 1.57) * 0.3));
      // 눈과 시계 불빛이 숨 쉬듯 일렁인다.
      stare.material.opacity = 0.46 + Math.sin(time * 2.6) * 0.12;
      chest.material.opacity = 0.4 + Math.max(0, Math.sin(time * Math.PI)) ** 6 * 0.25;
    },
  };
}
