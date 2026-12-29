import { seeded, smooth, type Kit } from './kit';
import * as pictures from './pictures';
import { around, leaf, table, type V3 } from './props-families';

/** 처음부터 있던 가구. 순서는 shared/furniture.ts의 KINDS와 같고, twin은 looks의 두 번째 모양이다. */
const GOLD = '#d9a441';
const PALE_GOLD = '#f0cb7a';
const OAK = '#8a5530';
const WALNUT = '#573222';
const CHERRY = '#7a3f26';
const IVORY = '#f3e8cd';
const INK = '#1d1820';
const IRON = '#3a3742';
const STEEL = '#b4bfcd';
const TAU = Math.PI * 2;
const FLAT: V3 = [Math.PI / 2, 0, 0];

/** 두 끝이 둥글게 말린 장식 */
const scroll = (k: Kit, at: V3, size: number, color: string, turn: V3 = [0, 0, 0], thick = 0.18) =>
  k.group({ at, turn }, () =>
    k.wire(Array.from({ length: 11 }, (_, i) => [Math.cos(i * 0.62) * size * (1 - i * 0.078), Math.sin(i * 0.62) * size * (1 - i * 0.078), 0] as V3), size * thick, color, { finish: 'metal' }),
  );
const flame = (k: Kit, [x, y, z]: V3, s = 1) =>
  k
    .lathe([[0, 0], [0.036 * s, 0.03 * s], [0.04 * s, 0.06 * s], [0.02 * s, 0.12 * s], [0, 0.175 * s]], '#ffb53a', [x, y, z], { finish: 'glow', sides: 14 })
    .lathe([[0, 0], [0.02 * s, 0.018 * s], [0.021 * s, 0.045 * s], [0, 0.1 * s]], '#fff6cf', [x, y + 0.012 * s, z + 0.024 * s], { finish: 'glow', sides: 10 });
/** 촛농이 흐른 초 */
const candle = (k: Kit, [x, y, z]: V3, r: number, h: number) => {
  k.lathe([[r * 1.05, 0], [r, h - 0.02], [r * 0.86, h], [r * 0.5, h - 0.012], [0, h - 0.014]], '#fbf0d8', [x, y, z], { finish: 'china' });
  [0.4, 1.9, 3.4, 5].forEach((a, i) => k.ball(r * 0.27, '#fff7e4', [x + Math.sin(a) * r * 0.95, y + h - 0.03 - (i % 3) * 0.022, z + Math.cos(a) * r * 0.95], { finish: 'china', scale: [1, 2.2 + (i % 3), 0.8] }));
  k.tube(0.005, 0.005, 0.035, INK, [x, y + h + 0.004, z]);
};
const fish = (k: Kit, at: V3, turn: number, body: string, fin: string, s = 1) =>
  k.group({ at, turn: [0, turn, 0], scale: s }, () => {
    k.ball(0.1, body, [0, 0, 0], { finish: 'china', scale: [1.4, 0.95, 0.66] }).ball(0.07, '#ffe0a8', [-0.02, -0.035, 0], { finish: 'china', scale: [1.5, 0.8, 0.85] });
    k.slab(smooth([[0, 0], [0.09, 0.085], [0.17, 0.12], [0.135, 0.02], [0.18, -0.1], [0.09, -0.07]], 4), 0.01, fin, [0.11, 0, 0], { finish: 'china', bevel: 0.006 });
    k.slab(smooth([[-0.06, 0], [-0.02, 0.075], [0.07, 0.06], [0.07, 0]], 4), 0.008, fin, [0, 0.075, 0], { finish: 'china', bevel: 0.005 }).slab(smooth([[-0.02, 0], [0.03, -0.06], [0.06, 0]], 4), 0.008, fin, [0, -0.08, 0], { finish: 'china', bevel: 0.005 });
    for (const z of [-1, 1]) {
      k.ball(0.024, '#fff8e8', [-0.085, 0.022, z * 0.05], { finish: 'china' }).ball(0.014, INK, [-0.095, 0.024, z * 0.066], { finish: 'china' });
      k.ball(0.036, fin, [0.005, -0.015, z * 0.068], { finish: 'china', scale: [1.1, 0.6, 0.2], turn: [0, 0, 0.5] });
      for (const x of [0.02, 0.05, 0.08]) k.wire([[x, 0.05, z * 0.05], [x + 0.014, 0.01, z * 0.062], [x, -0.03, z * 0.054]], 0.004, fin, { finish: 'china' });
    }
  });

export const CLASSICS: ((k: Kit, twin: boolean) => void)[] = [
  // 괘종시계: 백조 목 장식을 얹고 유리문 안에서 추가 흔들린다
  (k, twin) => {
    k.box([0.6, 0.07, 0.44], WALNUT, [0, 0.035, 0], { finish: 'wood', r: 0.015 }).box([0.54, 0.15, 0.38], CHERRY, [0, 0.14, 0], { finish: 'wood', r: 0.012 }).box([0.58, 0.03, 0.42], WALNUT, [0, 0.225, 0], { finish: 'wood', r: 0.01 });
    k.box([0.36, 0.08, 0.014], OAK, [0, 0.14, 0.192], { finish: 'wood', r: 0.006 });
    k.box([0.42, 0.64, 0.3], CHERRY, [0, 0.55, 0], { finish: 'wood', r: 0.012 });
    // 유리문 안쪽: 추와 사슬, 무게추
    k.box([0.27, 0.54, 0.02], '#20131a', [0, 0.55, 0.145], { r: 0.006 });
    for (const [x, w, h, y] of [[-0.14, 0.03, 0.58, 0.55], [0.14, 0.03, 0.58, 0.55], [0, 0.3, 0.03, 0.27], [0, 0.3, 0.03, 0.83]]) k.box([w, h, 0.03], GOLD, [x, y, 0.158], { finish: 'metal', r: 0.008 });
    k.group({ at: [0, 0.81, 0.166], turn: [0, 0, 0.12] }, () => {
      k.box([0.012, 0.36, 0.006], PALE_GOLD, [0, -0.18, 0], { finish: 'metal', r: 0.002 }).tube(0.066, 0.066, 0.016, GOLD, [0, -0.385, 0], { turn: FLAT, finish: 'metal', sides: 36 }).ring(0.052, 0.006, PALE_GOLD, [0, -0.385, 0.009], { finish: 'metal' });
      around(8, (x, y) => k.ball(0.008, PALE_GOLD, [x * 0.034, -0.385 + y * 0.034, 0.01], { finish: 'metal' }));
    });
    for (const x of [-0.085, 0.085]) {
      for (let i = 0; i < 11; i++) k.ring(0.008, 0.0025, PALE_GOLD, [x, 0.8 - i * 0.017, 0.162], { finish: 'metal', turn: [0, i % 2 ? 1.2 : 0, 0] });
      k.lathe([[0, 0], [0.02, 0.006], [0.02, 0.1], [0.008, 0.115], [0, 0.12]], GOLD, [x, 0.5, 0.166], { finish: 'metal' });
    }
    k.box([0.26, 0.52, 0.004], '#d8ecf4', [0, 0.55, 0.176], { finish: 'glass', r: 0.001 });
    // 세로 홈을 판 기둥
    for (const x of [-1, 1]) {
      k.tube(0.026, 0.028, 0.56, OAK, [x * 0.2, 0.54, 0.15], { finish: 'wood' });
      around(8, (cx, cz) => k.tube(0.005, 0.005, 0.5, WALNUT, [x * 0.2 + cx * 0.026, 0.54, 0.15 + cz * 0.026], { finish: 'wood', sides: 5 }));
      for (const y of [0.25, 0.83]) k.lathe([[0.03, 0], [0.04, 0.012], [0.03, 0.026]], GOLD, [x * 0.2, y, 0.15], { finish: 'metal' });
    }
    // 머리와 문자판
    k.box([0.56, 0.035, 0.4], WALNUT, [0, 0.89, 0.005], { finish: 'wood', r: 0.012 }).box([0.52, 0.46, 0.35], CHERRY, [0, 1.13, 0], { finish: 'wood', r: 0.012 }).box([0.6, 0.04, 0.43], WALNUT, [0, 1.375, 0.005], { finish: 'wood', r: 0.014 });
    for (let i = 0; i < 13; i++) k.box([0.024, 0.02, 0.02], GOLD, [-0.264 + i * 0.044, 1.348, 0.195], { finish: 'metal', r: 0.004 });
    k.box([0.45, 0.42, 0.012], '#e9c987', [0, 1.13, 0.176], { finish: 'metal', r: 0.004 });
    for (const x of [-1, 1]) for (const y of [-1, 1]) scroll(k, [x * 0.185, 1.13 + y * 0.17, 0.184], 0.034, '#a5672a', [0, 0, x * y]);
    k.picture('dial', 0.37, 0.37, pictures.dial, [0, 1.13, 0.187], { round: true, gloss: 0.3 }).ring(0.19, 0.018, GOLD, [0, 1.13, 0.187], { finish: 'metal' }).ring(0.172, 0.005, PALE_GOLD, [0, 1.13, 0.196], { finish: 'metal' });
    k.slab([[-0.008, -0.03], [0.008, -0.03], [0.012, 0.08], [0, 0.145], [-0.012, 0.08]], 0.006, INK, [0, 1.13, 0.198], { bevel: 0.002 });
    k.slab([[-0.009, -0.025], [0.009, -0.025], [0.009, 0.045], [0.028, 0.07], [0, 0.112], [-0.028, 0.07], [-0.009, 0.045]], 0.007, '#c22a2a', [0, 1.13, 0.206], { bevel: 0.002, turn: [0, 0, twin ? Math.PI / 2 : -Math.PI / 2] });
    k.ball(0.015, GOLD, [0, 1.13, 0.212], { finish: 'metal' });
    // 백조 목처럼 굽은 지붕 장식과 꼭대기 장식
    for (const x of [-1, 1]) {
      k.slab(smooth([[0.29, 0], [0.29, 0.05], [0.2, 0.09], [0.11, 0.18], [0.05, 0.2], [0.035, 0.14], [0.09, 0.08], [0.08, 0]], 4).map(([px, py]) => [px * x, py]), 0.07, CHERRY, [0, 1.395, 0.13], { finish: 'wood', bevel: 0.01 });
      k.tube(0.034, 0.034, 0.096, GOLD, [x * 0.066, 1.555, 0.13], { turn: FLAT, finish: 'metal' }).ball(0.014, '#c22a2a', [x * 0.066, 1.555, 0.18], { finish: 'china' });
      k.lathe([[0.028, 0], [0.034, 0.02], [0.012, 0.04], [0.03, 0.075], [0.022, 0.1], [0, 0.145]], GOLD, [x * 0.26, 1.395, 0.13], { finish: 'metal' });
    }
    k.lathe([[0.034, 0], [0.04, 0.025], [0.014, 0.05], [0.04, 0.1], [0.03, 0.135], [0, 0.2]], GOLD, [0, 1.42, 0.13], { finish: 'metal' });
  },
  // 금 간 거울: 조각마다 조금씩 어긋나 비친다
  (k) => {
    k.group({ at: [0, 0.83, 0], turn: [-0.1, 0, 0] }, () => {
      const [a, b] = [0.36, 0.53];
      k.tube(a, a, 0.03, '#18131f', [0, 0, -0.01], { turn: FLAT, scale: [1, 1, b / a], sides: 48 });
      const hit: [number, number] = [0.07, 0.09];
      const cuts = [0.15, 0.75, 1.3, 1.95, 2.55, 3.2, 3.75, 4.5, 5.05, 5.65];
      const rim = (t: number, s = 1): [number, number] => [Math.cos(t) * a * s, Math.sin(t) * b * s];
      const mid = (t: number, s: number): [number, number] => {
        const [x, y] = rim(t + Math.sin(t * 9) * 0.07);
        return [hit[0] + (x - hit[0]) * s, hit[1] + (y - hit[1]) * s];
      };
      cuts.forEach((t, i) => {
        const next = i === cuts.length - 1 ? cuts[0] + TAU : cuts[i + 1];
        const g = 0.018;
        const at = 0.42 + (i % 3) * 0.09;
        const tone = ['#b9d6e2', '#d6e8ee', '#9fc2d4', '#c8dfe8'][i % 4];
        const tilt: V3 = [(((i * 5) % 7) - 3) * 0.01, (((i * 3) % 5) - 2) * 0.014, 0];
        const arc = [0, 0.33, 0.67, 1].map((f) => rim(t + g + (next - t - g * 2) * f, 0.985));
        k.slab([mid(t + g * 2, at), ...arc, mid(next - g * 2, at)], 0.008, tone, [0, 0, 0.012], { finish: 'metal', bevel: 0.002, turn: tilt });
        // 가운데의 작은 조각 하나는 떨어져 나가 비어 있다.
        if (i !== 7) k.slab([mid(t + g * 3, 0.07), mid(t + g * 3, at - 0.035), mid(next - g * 3, at - 0.035), mid(next - g * 3, 0.07)], 0.008, ['#d6e8ee', '#a9cad9', '#c8dfe8'][i % 3], [0, 0, 0.014], { finish: 'metal', bevel: 0.002, turn: [tilt[1], tilt[0], 0] });
      });
      // 잎과 구슬을 두른 금빛 틀
      const oval = (r: number, thick: number, color: string, z: number) => k.wire(Array.from({ length: 40 }, (_, i) => [Math.cos((i / 40) * TAU) * (a + r), Math.sin((i / 40) * TAU) * (b + r), z] as V3), thick, color, { finish: 'metal', closed: true });
      oval(0.036, 0.034, GOLD, 0.01);
      oval(0.006, 0.01, PALE_GOLD, 0.034);
      for (let i = 0; i < 46; i++) {
        const t = (i / 46) * TAU;
        k.ball(0.0125, PALE_GOLD, [Math.cos(t) * (a + 0.037), Math.sin(t) * (b + 0.037), 0.044], { finish: 'metal' });
        if (i % 2) k.ball(0.036, GOLD, [Math.cos(t) * (a + 0.078), Math.sin(t) * (b + 0.078), 0.006], { finish: 'metal', scale: [0.4, 1, 0.45], turn: [0, 0, t - Math.PI / 2 + 0.6] });
      }
      for (const s of [-1, 1]) scroll(k, [s * 0.085, b + 0.1, 0.02], 0.06, GOLD, [0, s > 0 ? 0 : Math.PI, 0.3]);
      k.ball(0.042, '#b5283c', [0, b + 0.09, 0.035], { finish: 'china', scale: [0.85, 1.2, 0.7] }).ring(0.042, 0.01, PALE_GOLD, [0, b + 0.09, 0.035], { finish: 'metal', scale: [0.9, 1.25, 1] });
      for (const s of [-1, 1]) k.tube(0.026, 0.026, 0.06, GOLD, [s * 0.46, 0, 0], { turn: [0, 0, Math.PI / 2], finish: 'metal' });
    });
    for (const x of [-1, 1]) {
      k.lathe([[0.032, 0], [0.042, 0.04], [0.024, 0.09], [0.026, 0.2], [0.044, 0.28], [0.024, 0.36], [0.024, 0.62], [0.04, 0.7], [0.026, 0.76], [0.034, 0.82]], WALNUT, [x * 0.5, 0.09, 0], { finish: 'wood' }).lathe([[0.026, 0], [0.036, 0.025], [0.014, 0.05], [0.03, 0.08], [0, 0.125]], GOLD, [x * 0.5, 0.91, 0], { finish: 'metal' });
      k.wire([[x * 0.5, 0.12, 0], [x * 0.5, 0.11, 0.14], [x * 0.5, 0.03, 0.2], [x * 0.5, 0.035, 0.25]], 0.028, WALNUT, { finish: 'wood' }).wire([[x * 0.5, 0.12, 0], [x * 0.5, 0.11, -0.14], [x * 0.5, 0.03, -0.2]], 0.028, WALNUT, { finish: 'wood' });
      k.ball(0.032, GOLD, [x * 0.5, 0.032, 0.25], { finish: 'metal' });
    }
    k.tube(0.022, 0.022, 0.98, WALNUT, [0, 0.13, 0], { turn: [0, 0, Math.PI / 2], finish: 'wood' }).ball(0.04, GOLD, [0, 0.13, 0], { finish: 'metal' });
    // 바닥에 떨어진 조각
    for (const [x, z, t] of [[0.12, 0.2, 0.3], [-0.1, 0.24, 1.6], [0.24, 0.27, 2.4]]) k.slab([[-0.035, -0.02], [0.04, -0.01], [0.005, 0.045]], 0.005, '#cfe4ec', [x, 0.008, z], { finish: 'metal', turn: [-Math.PI / 2, 0, t], bevel: 0.001 });
  },
  // 축음기: 꽃잎처럼 벌어진 나팔
  (k) => {
    k.box([0.74, 0.05, 0.66], WALNUT, [0, 0.045, 0.06], { finish: 'wood', r: 0.015 }).box([0.62, 0.26, 0.54], CHERRY, [0, 0.2, 0.06], { finish: 'wood', r: 0.012 }).box([0.72, 0.045, 0.64], WALNUT, [0, 0.35, 0.06], { finish: 'wood', r: 0.015 });
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) k.lathe([[0.028, 0], [0.034, 0.02], [0.02, 0.05], [0.026, 0.13], [0.02, 0.21], [0.034, 0.24], [0.028, 0.26]], GOLD, [x * 0.31, 0.07, 0.06 + z * 0.27], { finish: 'metal' }).ball(0.036, GOLD, [x * 0.31, 0.02, 0.06 + z * 0.27], { finish: 'metal', scale: [1, 0.7, 1] });
    }
    k.box([0.42, 0.17, 0.012], OAK, [0, 0.2, 0.332], { finish: 'wood', r: 0.005 }).ring(0.052, 0.008, GOLD, [0, 0.2, 0.342], { finish: 'metal' });
    around(8, (x, y, angle) => k.ball(0.022, PALE_GOLD, [x * 0.032, 0.2 + y * 0.032, 0.342], { finish: 'metal', scale: [1.1, 0.45, 0.4], turn: [0, 0, angle] }));
    for (const x of [-1, 1]) scroll(k, [x * 0.13, 0.2, 0.34], 0.04, GOLD, [0, x > 0 ? 0 : Math.PI, 0]);
    // 회전판과 음반
    k.tube(0.265, 0.265, 0.02, GOLD, [0, 0.385, 0.08], { finish: 'metal', sides: 48 }).tube(0.25, 0.25, 0.016, '#17151d', [0, 0.402, 0.08], { finish: 'china', sides: 48 });
    for (let r = 0.1; r < 0.245; r += 0.0145) k.ring(r, 0.0022, '#4c4858', [0, 0.411, 0.08], { turn: FLAT, finish: 'china' });
    k.tube(0.08, 0.08, 0.006, '#c8402f', [0, 0.412, 0.08], { sides: 32 }).ring(0.062, 0.004, PALE_GOLD, [0, 0.416, 0.08], { turn: FLAT, finish: 'metal' }).ball(0.014, PALE_GOLD, [0, 0.42, 0.08], { finish: 'metal' });
    // 바늘 달린 팔
    k.lathe([[0.05, 0], [0.056, 0.02], [0.034, 0.04], [0.034, 0.1]], GOLD, [0.24, 0.37, -0.17], { finish: 'metal' }).wire([[0.24, 0.47, -0.17], [0.25, 0.53, -0.1], [0.2, 0.5, 0.04], [0.15, 0.46, 0.13]], 0.021, GOLD, { finish: 'metal' }).tube(0.042, 0.042, 0.026, PALE_GOLD, [0.14, 0.452, 0.15], { turn: [0.5, 0, 0.9], finish: 'metal' }).tube(0.003, 0.002, 0.04, '#eef2f6', [0.128, 0.427, 0.155], { finish: 'metal' });
    k.wire([[0.24, 0.45, -0.17], [0.2, 0.6, -0.24], [0.1, 0.72, -0.2], [0.05, 0.83, -0.12]], 0.034, GOLD, { finish: 'metal' }).ring(0.042, 0.01, PALE_GOLD, [0.17, 0.645, -0.235], { turn: [0.9, 0.4, 0], finish: 'metal' });
    // 나팔: 안쪽은 붉은 옻칠, 결마다 금선
    k.group({ at: [0.05, 0.82, -0.12], turn: [0.95, 0, 0.12] }, () => {
      const n = 12;
      const shape: [number, number][] = [[0.034, 0], [0.05, 0.1], [0.085, 0.2], [0.15, 0.29], [0.25, 0.355], [0.35, 0.385], [0.43, 0.38]];
      const wave = (angle: number, r: number) => r * (1 + 0.018 * Math.cos(angle * n));
      k.lathe(shape, '#c8882c', [0, 0, 0], { finish: 'metal', sides: 60 });
      k.lathe(shape.map(([r, y]) => [r - 0.006, y + 0.006] as [number, number]).reverse(), '#a92a2c', [0, 0, 0], { finish: 'china', sides: 60 });
      around(n, (x, z) => k.wire(shape.map(([r, y]) => [x * (r - 0.006), y + 0.009, z * (r - 0.006)] as V3), 0.006, PALE_GOLD, { finish: 'metal' }));
      k.wire(Array.from({ length: 96 }, (_, i) => { const t = (i / 96) * TAU; const r = wave(t, 0.432); return [Math.cos(t) * r, 0.383 + 0.014 * Math.cos(t * n), Math.sin(t) * r] as V3; }), 0.014, PALE_GOLD, { finish: 'metal', closed: true });
      around(n, (_x, _z, angle) => k.ball(0.03, PALE_GOLD, [Math.cos(angle + TAU / n / 2) * 0.33, 0.392, Math.sin(angle + TAU / n / 2) * 0.33], { finish: 'metal', scale: [1.3, 0.25, 0.5], turn: [0, -angle - TAU / n / 2, 0] }));
      k.ball(0.03, INK, [0, 0.05, 0]).ring(0.05, 0.01, PALE_GOLD, [0, 0.07, 0], { turn: FLAT, finish: 'metal' });
    });
    k.tube(0.013, 0.013, 0.15, GOLD, [0.39, 0.2, 0.06], { turn: [0, 0, Math.PI / 2], finish: 'metal' }).wire([[0.46, 0.2, 0.06], [0.475, 0.16, 0.1], [0.47, 0.13, 0.13]], 0.014, GOLD, { finish: 'metal' }).lathe([[0.012, 0], [0.026, 0.02], [0.022, 0.06], [0, 0.07]], '#2a1c1a', [0.48, 0.13, 0.13], { finish: 'china', turn: [0, 0, -Math.PI / 2] });
  },
  // 새장 (쌍둥이에는 파란 새가 있다)
  (k, twin) => {
    k.lathe([[0.25, 0], [0.27, 0.025], [0.2, 0.055], [0.07, 0.09], [0.04, 0.16], [0.07, 0.2], [0.04, 0.24], [0.13, 0.31]], WALNUT, [0, 0, 0], { finish: 'wood', sides: 40 });
    k.lathe([[0.12, 0], [0.38, 0.03], [0.42, 0.05], [0.42, 0.11], [0.4, 0.125], [0.385, 0.06], [0, 0.055]], GOLD, [0, 0.29, 0], { finish: 'metal', sides: 52 });
    around(26, (x, z, _, i) => k.ball(i % 2 ? 0.014 : 0.02, PALE_GOLD, [x * 0.422, 0.37, z * 0.422], { finish: 'metal' }));
    k.tube(0.375, 0.375, 0.02, '#ecd9a4', [0, 0.36, 0], { sides: 40, finish: 'cloth' });
    const rnd = seeded(9);
    for (let i = 0; i < 34; i++) k.ball(0.008, i % 2 ? '#a87a3c' : '#5d4326', [(rnd() - 0.5) * 0.46, 0.373, (rnd() - 0.5) * 0.46], { scale: [1.5, 0.6, 1] });
    // 살과 띠
    const profile: [number, number][] = [[0.392, 0.4], [0.398, 0.66], [0.396, 0.88], [0.35, 1.03], [0.24, 1.15], [0.11, 1.225], [0.02, 1.26]];
    around(20, (x, z, _, i) => k.wire(profile.map(([r, y]) => [x * r, y, z * r] as V3), i % 5 ? 0.0085 : 0.013, i % 5 ? '#e5b551' : GOLD, { finish: 'metal' }));
    for (const [r, y, t] of [[0.4, 0.62, 0.011], [0.4, 0.88, 0.016], [0.26, 1.135, 0.011]]) k.ring(r, t, GOLD, [0, y, 0], { turn: FLAT, finish: 'metal' });
    around(10, (x, z, angle) => k.group({ at: [x * 0.405, 0.93, z * 0.405], turn: [0, Math.PI / 2 - angle, 0] }, () => scroll(k, [0, 0, 0], 0.036, PALE_GOLD)));
    k.lathe([[0.03, 0], [0.05, 0.02], [0.02, 0.05], [0.032, 0.075], [0.01, 0.1]], GOLD, [0, 1.25, 0], { finish: 'metal' }).ring(0.055, 0.013, GOLD, [0, 1.395, 0], { finish: 'metal' });
    // 문과 자물쇠
    for (const [x, y, w, h] of [[0, 0.43, 0.2, 0.014], [0, 0.6, 0.2, 0.014], [-0.1, 0.515, 0.014, 0.18], [0.1, 0.515, 0.014, 0.18]]) k.box([w, h, 0.014], PALE_GOLD, [x, y, 0.404], { finish: 'metal', r: 0.004 });
    k.box([0.034, 0.03, 0.016], '#b5432f', [0.105, 0.51, 0.416], { finish: 'china', r: 0.006 }).ring(0.012, 0.004, STEEL, [0.105, 0.53, 0.416], { finish: 'metal' });
    // 그네, 모이통, 물통
    for (const x of [-0.13, 0.13]) k.wire([[0, 1.24, 0], [x * 0.8, 0.98, 0.02], [x, 0.69, 0.04]], 0.005, PALE_GOLD, { finish: 'metal' });
    k.tube(0.013, 0.013, 0.34, OAK, [0, 0.685, 0.04], { turn: [0, 0, Math.PI / 2], finish: 'wood' });
    for (const x of [-1, 1]) k.ball(0.02, GOLD, [x * 0.17, 0.685, 0.04], { finish: 'metal' }).lathe([[0, 0], [0.04, 0.005], [0.055, 0.06], [0.05, 0.062], [0.036, 0.02], [0, 0.03]], x > 0 ? '#5fa3c4' : '#e9e0cc', [x * 0.29, 0.47, 0.05], { finish: 'china' });
    if (!twin) return;
    k.group({ at: [0, 0.8, 0.05], turn: [0, -0.35, 0], scale: 1.12 }, () => {
      k.ball(0.105, '#3a86d0', [0, 0, 0], { finish: 'cloth', scale: [0.95, 1.12, 1.05], turn: [-0.3, 0, 0] }).ball(0.088, '#f4e2bf', [0, -0.016, 0.034], { finish: 'cloth', scale: [0.86, 1.05, 0.95] }).ball(0.078, '#3a86d0', [0, 0.12, 0.045], { finish: 'cloth' });
      k.ball(0.05, '#f4e2bf', [0, 0.098, 0.088], { finish: 'cloth', scale: [1.05, 0.75, 0.6] }).lathe([[0, 0.06], [0.012, 0.03], [0.022, 0], [0, 0]].reverse() as [number, number][], '#f2a030', [0, 0.115, 0.112], { turn: FLAT, finish: 'china' });
      for (const x of [-1, 1]) {
        k.ball(0.015, INK, [x * 0.043, 0.138, 0.1], { finish: 'china' }).ball(0.005, '#fff', [x * 0.043 + 0.005, 0.144, 0.114], { finish: 'glow' });
        k.ball(0.075, '#2a68ac', [x * 0.088, -0.005, -0.015], { finish: 'cloth', scale: [0.32, 1.05, 0.72], turn: [-0.35, 0, x * 0.14] });
        for (let i = 0; i < 4; i++) k.ball(0.032, i % 2 ? '#1f5490' : '#5aa4e6', [x * 0.108, 0.02 - i * 0.03, -0.012 - i * 0.012], { finish: 'cloth', scale: [0.3, 0.9, 0.8], turn: [-0.5, 0, 0] });
        k.wire([[x * 0.03, -0.09, 0.03], [x * 0.03, -0.115, 0.02], [x * 0.03, -0.105, 0.045]], 0.006, '#e08a2c');
      }
      for (const x of [-0.025, 0, 0.025]) k.box([0.026, 0.17, 0.01], x ? '#2a68ac' : '#1f5490', [x, -0.15, -0.09], { finish: 'cloth', turn: [0.35, 0, x * 3], r: 0.004 });
      for (const t of [-0.3, 0, 0.3]) k.ball(0.022, '#5aa4e6', [Math.sin(t) * 0.03, 0.205, 0.03], { finish: 'cloth', scale: [0.35, 1.3, 0.5], turn: [-0.4, 0, -t] });
    });
  },
  // 세 갈래 촛대 (쌍둥이는 가운데 초가 꺼져 있다)
  (k, twin) => {
    k.lathe([[0.26, 0], [0.275, 0.025], [0.22, 0.05], [0.2, 0.075], [0.09, 0.11], [0.05, 0.17], [0.085, 0.23], [0.1, 0.29], [0.045, 0.37], [0.035, 0.44], [0.06, 0.48], [0.032, 0.53], [0.03, 0.7], [0.06, 0.74]], GOLD, [0, 0.03, 0], { finish: 'metal', sides: 44 });
    around(4, (x, z) => k.ball(0.045, GOLD, [x * 0.23, 0.028, z * 0.23], { finish: 'metal', scale: [1, 0.7, 1] }));
    around(16, (x, z, angle) => k.ball(0.028, PALE_GOLD, [x * 0.205, 0.088, z * 0.205], { finish: 'metal', scale: [0.45, 0.35, 1.2], turn: [0, Math.PI / 2 - angle, 0] }));
    around(10, (x, z) => k.wire([[x * 0.055, 0.2, z * 0.055], [x * 0.106, 0.3, z * 0.106], [x * 0.052, 0.39, z * 0.052]], 0.009, PALE_GOLD, { finish: 'metal' }));
    around(5, (x, z) => k.ball(0.017, '#c22f45', [x * 0.062, 0.512, z * 0.062], { finish: 'china' }));
    for (const s of [-1, 1]) {
      k.wire([[0, 0.56, 0], [s * 0.1, 0.5, 0], [s * 0.24, 0.5, 0], [s * 0.36, 0.6, 0], [s * 0.38, 0.76, 0]], 0.025, GOLD, { finish: 'metal' });
      scroll(k, [s * 0.17, 0.6, 0], 0.075, GOLD, [0, s > 0 ? 0 : Math.PI, -1.5], 0.16);
      scroll(k, [s * 0.3, 0.505, 0], 0.05, PALE_GOLD, [Math.PI, s > 0 ? 0 : Math.PI, 0.6]);
      for (const [x, y, t] of [[0.13, 0.475, 1.8], [0.24, 0.46, 1.4], [0.36, 0.66, 0.2]]) k.ball(0.042, PALE_GOLD, [s * x, y, 0.015], { finish: 'metal', scale: [0.35, 1, 0.3], turn: [0, 0, s * -t] });
    }
    for (const [x, y] of [[-0.38, 0.78], [0, 0.78], [0.38, 0.78]]) {
      k.lathe([[0.03, 0], [0.05, 0.02], [0.115, 0.045], [0.12, 0.058], [0.07, 0.05], [0.064, 0.1], [0.05, 0.1], [0, 0.06]], GOLD, [x, y, 0], { finish: 'metal', sides: 36 });
      around(9, (cx, cz) => k.lathe([[0, -0.052], [0.011, -0.034], [0.005, -0.006], [0, 0]], '#d9f0f6', [x + cx * 0.112, y + 0.044, cz * 0.112], { finish: 'china', sides: 6 }).ball(0.006, PALE_GOLD, [x + cx * 0.114, y + 0.046, cz * 0.114], { finish: 'metal' }));
      candle(k, [x, y + 0.09, 0], 0.05, 0.27);
      if (!twin || x !== 0) flame(k, [x, y + 0.375, 0], 1.25);
      else k.wire([[0, y + 0.385, 0], [0.025, y + 0.44, 0], [-0.015, y + 0.5, 0.01], [0.02, y + 0.56, 0]], 0.0075, '#a8a4b4', { finish: 'glass' });
    }
  },
  // 찻주전자와 찻잔
  (k) => {
    table(k, 0.36, 0.42, '#efe4cc');
    const TEAL = '#3f949c';
    k.group({ at: [-0.05, 0.372, -0.03] }, () => {
      const profile: [number, number][] = [[0, 0], [0.12, 0], [0.13, 0.018], [0.11, 0.035], [0.2, 0.09], [0.255, 0.18], [0.24, 0.27], [0.17, 0.345], [0.115, 0.37], [0.11, 0.385]];
      k.lathe(profile, TEAL, [0, 0, 0], { finish: 'china', sides: 52 }).lathe([[0.125, 0], [0.12, 0.02], [0.08, 0.05], [0.022, 0.07], [0.018, 0.085], [0.036, 0.105], [0.028, 0.13], [0, 0.142]], IVORY, [0, 0.38, 0], { finish: 'china', sides: 40 });
      k.ring(0.119, 0.007, GOLD, [0, 0.386, 0], { turn: FLAT, finish: 'metal' }).ring(0.124, 0.007, GOLD, [0, 0.016, 0], { turn: FLAT, finish: 'metal' }).ring(0.021, 0.005, GOLD, [0, 0.462, 0], { turn: FLAT, finish: 'metal' });
      k.wire([[0.2, 0.13, 0], [0.31, 0.16, 0], [0.34, 0.27, 0], [0.41, 0.36, 0]], 0.042, TEAL, { finish: 'china' }).lathe([[0.03, 0], [0.048, 0.03], [0.036, 0.034], [0.02, 0.01]], GOLD, [0.405, 0.345, 0], { turn: [0, 0, -0.7], finish: 'metal' });
      k.wire([[-0.16, 0.335, 0], [-0.3, 0.38, 0], [-0.39, 0.29, 0], [-0.35, 0.16, 0], [-0.21, 0.11, 0]], 0.026, IVORY, { finish: 'china' }).ball(0.03, GOLD, [-0.33, 0.375, 0], { finish: 'metal', scale: [1.2, 0.7, 0.9] });
      // 크림색 메달 안의 꽃
      k.ball(0.1, IVORY, [0, 0.19, 0.19], { finish: 'china', scale: [1.15, 0.85, 0.66] }).wire(Array.from({ length: 24 }, (_, i) => [Math.cos((i / 24) * TAU) * 0.106, 0.19 + Math.sin((i / 24) * TAU) * 0.08, 0.228 - Math.cos((i / 24) * TAU) ** 2 * 0.026] as V3), 0.006, GOLD, { finish: 'metal', closed: true });
      for (const [x, y, s, c] of [[0, 0.195, 1, '#d8455c'], [-0.055, 0.17, 0.66, '#e79a3c'], [0.055, 0.172, 0.66, '#e79a3c']] as [number, number, number, string][]) {
        around(6, (cx, cy) => k.ball(0.014 * s, c, [x + cx * 0.02 * s, y + cy * 0.02 * s, 0.258 - Math.abs(x) * 0.2], { finish: 'china', scale: [1, 1, 0.5] }));
        k.ball(0.011 * s, '#ffe08a', [x, y, 0.264 - Math.abs(x) * 0.2], { finish: 'china' });
      }
      for (const s of [-1, 1]) leaf(k, [s * 0.034, 0.232, 0.245], [0, 0, s * -0.9], 0.02, '#4f9455');
    });
    // 찻잔, 받침, 각설탕
    k.group({ at: [0.2, 0.37, 0.21] }, () => {
      k.lathe([[0, 0], [0.05, 0], [0.11, 0.016], [0.108, 0.022], [0.05, 0.01], [0, 0.01]], IVORY, [0, 0, 0], { finish: 'china', sides: 36 }).ring(0.108, 0.004, GOLD, [0, 0.02, 0], { turn: FLAT, finish: 'metal' });
      k.lathe([[0, 0], [0.03, 0], [0.032, 0.012], [0.062, 0.05], [0.07, 0.09], [0.064, 0.09], [0.054, 0.05], [0, 0.03]], TEAL, [0, 0.012, 0], { finish: 'china', sides: 32 }).tube(0.06, 0.06, 0.004, '#9a4f22', [0, 0.088, 0], { finish: 'china' }).ring(0.068, 0.004, GOLD, [0, 0.102, 0], { turn: FLAT, finish: 'metal' }).ring(0.024, 0.007, TEAL, [0.082, 0.062, 0], { finish: 'china' });
      k.wire([[-0.09, 0.03, 0.03], [-0.02, 0.03, 0.085], [0.045, 0.028, 0.09]], 0.005, STEEL, { finish: 'metal' }).ball(0.016, STEEL, [0.055, 0.028, 0.09], { finish: 'metal', scale: [1.3, 0.4, 0.8] });
    });
    for (const [x, y, z, t] of [[-0.18, 0.39, 0.27, 0.3], [-0.12, 0.39, 0.29, 0.9], [-0.15, 0.427, 0.28, 0.5]]) k.box([0.036, 0.036, 0.036], '#ffffff', [x, y, z], { turn: [0, t, 0], r: 0.005 });
  },
  // 흔들의자
  (k) => {
    const post = (x: number, z: number, h: number, y: number, tilt = 0) => k.lathe([[0.024, 0], [0.03, h * 0.12], [0.018, h * 0.2], [0.028, h * 0.45], [0.018, h * 0.7], [0.028, h * 0.82], [0.022, h]], OAK, [x, y, z], { finish: 'wood', turn: [tilt, 0, 0] });
    for (const s of [-1, 1]) {
      const x = s * 0.28;
      k.wire([[x, 0.2, 0.52], [x, 0.07, 0.36], [x, 0.03, 0.08], [x, 0.05, -0.24], [x, 0.17, -0.5]], 0.03, WALNUT, { finish: 'wood' }).ball(0.038, GOLD, [x, 0.21, 0.53], { finish: 'metal' }).ball(0.036, GOLD, [x, 0.18, -0.51], { finish: 'metal' });
      post(x, 0.22, 0.36, 0.06);
      post(x, -0.2, 0.36, 0.06);
      post(x, 0.2, 0.24, 0.43);
      k.wire([[x, 0.4, -0.24], [x, 0.75, -0.3], [x, 1.12, -0.42]], 0.028, OAK, { finish: 'wood' }).lathe([[0.024, 0], [0.036, 0.025], [0.014, 0.045], [0.03, 0.075], [0, 0.11]], WALNUT, [x, 1.12, -0.42], { finish: 'wood', turn: [-0.25, 0, 0] });
      k.wire([[x, 0.72, -0.29], [x, 0.7, -0.05], [x, 0.68, 0.2], [x, 0.66, 0.29]], 0.029, OAK, { finish: 'wood' }).ball(0.038, OAK, [x, 0.655, 0.295], { finish: 'wood' });
      for (const z of [-0.12, 0.02, 0.12]) k.lathe([[0.01, 0], [0.017, 0.1], [0.01, 0.24]], WALNUT, [x, 0.44, z], { finish: 'wood' });
    }
    for (const [y, z] of [[0.17, 0.22], [0.25, -0.2], [0.22, 0.22]]) k.tube(0.014, 0.014, 0.56, WALNUT, [0, y, z], { turn: [0, 0, Math.PI / 2], finish: 'wood' });
    k.box([0.64, 0.05, 0.56], OAK, [0, 0.42, 0], { finish: 'wood', r: 0.02 });
    // 등받이 살과 조각한 머리판
    for (let i = -2; i <= 2; i++) k.wire([[i * 0.09, 0.44, -0.25], [i * 0.1, 0.74, -0.31], [i * 0.1, 1.0, -0.38]], 0.013, WALNUT, { finish: 'wood' });
    k.group({ at: [0, 1.05, -0.4], turn: [-0.28, 0, 0] }, () => {
      k.slab(smooth([[-0.29, -0.06], [0.29, -0.06], [0.29, 0.05], [0.16, 0.08], [0, 0.14], [-0.16, 0.08], [-0.29, 0.05]], 4), 0.035, OAK, [0, 0, 0], { finish: 'wood', bevel: 0.01 });
      k.ball(0.032, GOLD, [0, 0.03, 0.03], { finish: 'metal', scale: [1, 1, 0.5] });
      around(8, (x, y, angle) => k.ball(0.028, PALE_GOLD, [x * 0.045, 0.03 + y * 0.045, 0.026], { finish: 'metal', scale: [1, 0.45, 0.35], turn: [0, 0, angle] }));
      for (const s of [-1, 1]) scroll(k, [s * 0.15, 0.01, 0.028], 0.045, GOLD, [0, s > 0 ? 0 : Math.PI, 0]);
    });
    // 단추로 누빈 방석
    k.box([0.54, 0.09, 0.48], '#b83a3c', [0, 0.485, 0.02], { finish: 'cloth', r: 0.042 });
    for (const x of [-0.13, 0.13]) for (const z of [-0.1, 0.13]) k.ball(0.014, PALE_GOLD, [x, 0.531, z], { finish: 'metal' });
    k.wire([[-0.26, 0.49, 0.25], [0, 0.488, 0.262], [0.26, 0.49, 0.25]], 0.01, PALE_GOLD, { finish: 'cloth' });
    // 팔걸이에 걸친 조각보 담요
    const quilt = ['#3f8f8b', '#e8b554', '#efe2c4', '#7a4a86'];
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 4; c++) {
        const over = r < 3;
        k.box([0.012, 0.085, 0.085], quilt[(r + c * 2) % 4], [0.32 + (over ? 0 : 0.002), over ? 0.665 - r * 0.082 : 0.665 - (r - 3) * 0.06, -0.12 + c * 0.082], { finish: 'cloth', r: 0.004 });
      }
    k.box([0.09, 0.02, 0.33], quilt[1], [0.285, 0.715, 0.003], { finish: 'cloth', r: 0.008 });
    for (let i = 0; i < 9; i++) k.tube(0.004, 0.006, 0.05, IVORY, [0.32, 0.435, -0.15 + i * 0.038], { finish: 'cloth', sides: 6 });
    // 털실 뭉치와 바늘
    k.ball(0.075, '#e07a94', [-0.1, 0.59, 0.09], { finish: 'cloth' });
    for (let i = 0; i < 6; i++) k.ring(0.0755, 0.006, i % 2 ? '#f0a0b2' : '#c85c78', [-0.1, 0.59, 0.09], { turn: [i * 0.9, i * 0.6, 0], finish: 'cloth' });
    for (const s of [-1, 1]) k.tube(0.005, 0.005, 0.24, PALE_GOLD, [-0.1, 0.66, 0.08], { turn: [0.3, 0, s * 0.6], finish: 'metal' }).ball(0.012, '#3f8f8b', [-0.1 - s * 0.068, 0.775, 0.115], { finish: 'china' });
  },
  // 우산꽂이 (우산이 셋, 쌍둥이는 둘)
  (k, twin) => {
    const shape: [number, number][] = [[0, 0], [0.19, 0], [0.21, 0.02], [0.19, 0.045], [0.23, 0.14], [0.225, 0.3], [0.21, 0.42], [0.26, 0.51], [0.275, 0.53], [0.255, 0.535], [0.19, 0.42], [0.2, 0.2], [0, 0.18]];
    k.lathe(shape, '#33619c', [0, 0.03, 0], { finish: 'china', sides: 52 });
    around(3, (x, z) => k.ball(0.05, GOLD, [x * 0.17, 0.032, z * 0.17], { finish: 'metal', scale: [1, 0.7, 1] }));
    for (const [r, y] of [[0.198, 0.075], [0.217, 0.455], [0.27, 0.565]]) k.ring(r, 0.009, GOLD, [0, y, 0], { turn: FLAT, finish: 'metal' });
    // 흰 당초무늬
    around(8, (x, z, angle) => {
      k.group({ at: [x * 0.229, 0.25, z * 0.229], turn: [0, Math.PI / 2 - angle, 0] }, () => {
        k.ball(0.018, '#ffd98a', [0, 0, 0.004], { finish: 'china', scale: [1, 1, 0.4] });
        around(6, (px, py, t) => k.ball(0.021, '#f3f0ea', [px * 0.033, py * 0.033, 0.002], { finish: 'china', scale: [1, 0.6, 0.3], turn: [0, 0, t] }));
        for (const s of [-1, 1]) k.wire([[0, s * 0.05, 0], [s * 0.03, s * 0.09, -0.004], [s * 0.07, s * 0.08, -0.012]], 0.005, '#f3f0ea', { finish: 'china' });
      });
    });
    const umbrella = (x: number, z: number, tilt: number, color: string, deep: string, handle: 'hook' | 'ball' | 'duck') =>
      k.group({ at: [x, 0.26, z], turn: [z * 1.2, 0, tilt] }, () => {
        // 접힌 천: 주름을 잡아 돌려 감은 모양
        around(8, (cx, cz, angle, i) => {
          k.wire([[cx * 0.014, 0, cz * 0.014], [cx * 0.045, 0.16, cz * 0.045], [cx * 0.066, 0.34, cz * 0.066], [cx * 0.045, 0.46, cz * 0.045], [cx * 0.018, 0.53, cz * 0.018]], 0.026, i % 2 ? color : deep, { finish: 'cloth' });
          k.ball(0.011, PALE_GOLD, [Math.cos(angle) * 0.088, 0.38, Math.sin(angle) * 0.088], { finish: 'metal' });
        });
        k.ring(0.078, 0.014, deep, [0, 0.27, 0], { turn: FLAT, finish: 'cloth' }).ball(0.017, PALE_GOLD, [0, 0.27, 0.09], { finish: 'metal' }).lathe([[0.026, 0], [0.032, 0.015], [0.016, 0.03]], GOLD, [0, 0.52, 0], { finish: 'metal' });
        k.tube(0.014, 0.014, 0.28, WALNUT, [0, 0.66, 0], { finish: 'wood' });
        if (handle === 'hook') k.wire([[0, 0.78, 0], [0, 0.86, 0], [0.045, 0.93, 0], [0.11, 0.91, 0], [0.125, 0.83, 0]], 0.022, OAK, { finish: 'wood' }).ring(0.017, 0.007, GOLD, [0, 0.77, 0], { turn: FLAT, finish: 'metal' }).ball(0.024, GOLD, [0.126, 0.825, 0], { finish: 'metal' });
        else if (handle === 'ball') k.lathe([[0.016, 0], [0.03, 0.015], [0.018, 0.03]], GOLD, [0, 0.77, 0], { finish: 'metal' }).ball(0.052, '#8fd6dc', [0, 0.845, 0], { finish: 'china' }).ring(0.052, 0.006, GOLD, [0, 0.845, 0], { finish: 'metal' });
        else {
          k.wire([[0, 0.76, 0], [0.01, 0.83, 0], [-0.01, 0.89, 0]], 0.026, '#e8ddc4', { finish: 'china' }).ball(0.05, '#2f7a58', [-0.02, 0.92, 0], { finish: 'china' }).ball(0.03, '#f0a030', [-0.085, 0.908, 0], { finish: 'china', scale: [1.5, 0.42, 0.9] }).ring(0.028, 0.008, '#fff', [0.002, 0.872, 0], { turn: FLAT, finish: 'china' });
          for (const s of [-1, 1]) k.ball(0.009, INK, [-0.042, 0.935, s * 0.038], { finish: 'china' });
        }
      });
    umbrella(-0.09, 0.05, 0.27, '#cf3f3c', '#a32a30', 'hook');
    umbrella(0.1, 0.06, -0.25, '#edb544', '#c98a28', 'duck');
    if (!twin) umbrella(0, -0.1, 0.01, '#3f9f86', '#2a7564', 'ball');
  },
  // 피아노
  (k) => {
    const LACQUER = '#4a2230';
    k.box([1.16, 0.84, 0.3], LACQUER, [0, 0.48, -0.16], { finish: 'china', r: 0.015 }).box([1.24, 0.045, 0.4], '#612f3c', [0, 0.925, -0.13], { finish: 'china', r: 0.015 }).box([1.22, 0.06, 0.62], '#612f3c', [0, 0.03, 0.02], { finish: 'china', r: 0.015 });
    k.box([1.2, 0.075, 0.36], LACQUER, [0, 0.5, 0.12], { finish: 'china', r: 0.015 });
    // 조각한 앞판
    for (const x of [-0.4, 0.4]) {
      k.box([0.26, 0.24, 0.014], '#6e3644', [x, 0.755, -0.005], { finish: 'china', r: 0.006 });
      for (const [bx, by, w, h] of [[0, 0.115, 0.25, 0.01], [0, -0.115, 0.25, 0.01], [-0.12, 0, 0.01, 0.23], [0.12, 0, 0.01, 0.23]]) k.box([w, h, 0.01], GOLD, [x + bx, 0.755 + by, 0.004], { finish: 'metal', r: 0.003 });
    }
    k.box([0.96, 0.28, 0.014], '#6e3644', [0, 0.25, -0.004], { finish: 'china', r: 0.006 });
    for (const s of [-1, 1]) scroll(k, [s * 0.12, 0.25, 0.008], 0.07, GOLD, [0, s > 0 ? 0 : Math.PI, 0], 0.14), scroll(k, [s * 0.32, 0.25, 0.008], 0.05, GOLD, [0, s > 0 ? Math.PI : 0, 0], 0.14);
    k.ball(0.03, GOLD, [0, 0.25, 0.01], { finish: 'metal', scale: [1, 1.4, 0.4] });
    // 건반 두 옥타브
    for (let i = 0; i < 15; i++) k.box([0.067, 0.03, 0.2], '#fbf4e2', [(i - 7) * 0.07, 0.552, 0.195], { finish: 'china', r: 0.006 });
    for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) k.box([0.036, 0.034, 0.12], INK, [(i - 6.5) * 0.07, 0.577, 0.152], { finish: 'china', r: 0.006 });
    for (const x of [-1, 1]) {
      k.box([0.06, 0.09, 0.3], '#612f3c', [x * 0.565, 0.56, 0.14], { finish: 'china', r: 0.02 });
      k.lathe([[0.04, 0], [0.05, 0.03], [0.026, 0.07], [0.034, 0.18], [0.055, 0.27], [0.03, 0.33], [0.05, 0.38], [0.05, 0.41]], '#612f3c', [x * 0.53, 0.05, 0.25], { finish: 'china' }).ring(0.052, 0.008, GOLD, [x * 0.53, 0.32, 0.25], { turn: FLAT, finish: 'metal' });
      // 놋쇠 촛대
      k.wire([[x * 0.5, 0.74, 0], [x * 0.5, 0.72, 0.08], [x * 0.5, 0.79, 0.11]], 0.011, GOLD, { finish: 'metal' }).ball(0.026, GOLD, [x * 0.5, 0.74, 0.005], { finish: 'metal' }).lathe([[0.012, 0], [0.045, 0.02], [0.048, 0.028], [0, 0.02]], GOLD, [x * 0.5, 0.785, 0.11], { finish: 'metal' });
      candle(k, [x * 0.5, 0.805, 0.11], 0.022, 0.12);
      flame(k, [x * 0.5, 0.93, 0.11], 0.75);
    }
    k.box([0.5, 0.016, 0.05], '#612f3c', [0, 0.635, 0.035], { finish: 'china', r: 0.005 });
    k.group({ at: [0, 0.775, 0.02], turn: [-0.16, 0, 0] }, () => k.box([0.44, 0.28, 0.008], '#e8d8b4', [0, 0, -0.006], { r: 0.002 }).picture('score', 0.43, 0.27, pictures.score, [0, 0, 0.002]));
    for (const x of [-0.07, 0, 0.07]) k.box([0.034, 0.012, 0.1], GOLD, [x, 0.075, 0.1], { finish: 'metal', r: 0.005 });
    // 뚜껑 위의 레이스와 장미
    k.box([0.4, 0.006, 0.28], '#f4ecd8', [0, 0.951, -0.12], { finish: 'cloth', r: 0.002 });
    for (let i = 0; i < 11; i++) k.ball(0.017, '#f4ecd8', [-0.2 + i * 0.04, 0.95, 0.026], { finish: 'cloth', scale: [1, 0.35, 1] });
    k.lathe([[0, 0], [0.034, 0], [0.05, 0.05], [0.03, 0.09], [0.042, 0.11], [0.03, 0.105], [0, 0.09]], '#dfe9f2', [0, 0.955, -0.12], { finish: 'china' });
    for (const [x, y, z] of [[0, 1.16, -0.12], [-0.055, 1.12, -0.09], [0.058, 1.125, -0.1]]) {
      k.wire([[0, 1.05, -0.12], [x, y, z]], 0.005, '#4c8a3f').ball(0.03, '#c22c40', [x, y, z], { finish: 'cloth' });
      around(5, (px, pz, angle) => k.ball(0.026, '#e2566a', [x + px * 0.022, y - 0.004, z + pz * 0.022], { finish: 'cloth', scale: [0.9, 0.9, 0.35], turn: [0, Math.PI / 2 - angle, 0] }));
    }
  },
  // 지구본
  (k) => {
    k.lathe([[0.24, 0], [0.26, 0.02], [0.2, 0.05], [0.07, 0.085], [0.045, 0.14], [0.08, 0.19], [0.05, 0.24], [0.06, 0.29]], WALNUT, [0, 0.02, 0], { finish: 'wood', sides: 40 });
    around(3, (x, z) => k.wire([[x * 0.1, 0.08, z * 0.1], [x * 0.22, 0.07, z * 0.22], [x * 0.3, 0.025, z * 0.3]], 0.026, WALNUT, { finish: 'wood' }).ball(0.036, GOLD, [x * 0.31, 0.03, z * 0.31], { finish: 'metal' }));
    k.ring(0.23, 0.01, GOLD, [0, 0.045, 0], { turn: FLAT, finish: 'metal' }).ring(0.078, 0.009, GOLD, [0, 0.21, 0], { turn: FLAT, finish: 'metal' });
    k.group({ at: [0, 0.8, 0] }, () => {
      // 수평 고리와 받침 기둥
      k.lathe([[0.43, 0], [0.5, 0], [0.505, 0.02], [0.43, 0.02], [0.43, 0]], OAK, [0, -0.01, 0], { finish: 'wood', sides: 56 }).ring(0.5, 0.008, GOLD, [0, 0, 0], { turn: FLAT, finish: 'metal' });
      around(36, (x, z, angle, i) => k.box([i % 3 ? 0.02 : 0.045, 0.004, 0.005], INK, [x * 0.467, 0.011, z * 0.467], { turn: [0, -angle, 0], r: 0 }));
      around(4, (_x, _z, angle) => { const [x, z] = [Math.cos(angle + 0.78), Math.sin(angle + 0.78)]; k.wire([[x * 0.05, -0.5, z * 0.05], [x * 0.3, -0.42, z * 0.3], [x * 0.46, -0.2, z * 0.46], [x * 0.465, -0.01, z * 0.465]], 0.016, GOLD, { finish: 'metal' }); });
      k.group({ turn: [0.12, 0, 0.4] }, () => {
        k.picture('globe', 0.76, 0.76, pictures.globe, [0, 0, 0], { ball: true, gloss: 0.35, turn: [0, -0.5, 0] });
        k.wire(Array.from({ length: 48 }, (_, i) => [Math.cos((i / 48) * TAU) * 0.415, Math.sin((i / 48) * TAU) * 0.415, 0] as V3), 0.014, GOLD, { finish: 'metal', closed: true });
        around(36, (x, y, angle) => k.box([0.022, 0.004, 0.032], PALE_GOLD, [x * 0.415, y * 0.415, 0], { finish: 'metal', turn: [0, 0, angle], r: 0 }));
        for (const s of [-1, 1]) k.lathe([[0.02, 0], [0.032, 0.02], [0.014, 0.04], [0.024, 0.06], [0, 0.085]], GOLD, [0, s * 0.4, 0], { finish: 'metal', turn: [s > 0 ? 0 : Math.PI, 0, 0] });
      });
    });
  },
  // 인형의 집 (쌍둥이는 굴뚝이 없다)
  (k, twin) => {
    const WALL = '#eab4ac';
    k.box([1.0, 0.05, 0.72], '#79a65a', [0, 0.025, 0.03], { finish: 'cloth', r: 0.02 }).box([0.84, 0.04, 0.5], '#b8a8a0', [0, 0.065, 0], { r: 0.01 });
    k.box([0.8, 0.62, 0.46], WALL, [0, 0.39, 0], { r: 0.008 });
    for (let i = 0; i < 12; i++) k.box([0.808, 0.006, 0.468], '#d3958d', [0, 0.12 + i * 0.05, 0], { r: 0 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box([0.045, 0.63, 0.045], IVORY, [x * 0.39, 0.39, z * 0.22], { r: 0.008 });
    k.box([0.83, 0.028, 0.5], IVORY, [0, 0.4, 0], { r: 0.006 });
    // 박공과 비늘 지붕
    k.slab([[-0.4, 0], [0.4, 0], [0, 0.36]], 0.44, WALL, [0, 0.69, 0], { bevel: 0.002 });
    const pitch = Math.atan2(0.41, 0.52);
    for (const s of [-1, 1])
      k.group({ at: [s * 0.26, 0.905, 0], turn: [0, 0, -s * pitch] }, () => {
        k.box([0.665, 0.03, 0.62], '#4c3b72', [0, 0, 0], { r: 0.008 });
        for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) k.box([0.092, 0.012, 0.064], ['#6a5599', '#5b4888', '#7a66a8'][(r * 5 + c * 3) % 3], [s * (-0.29 + r * 0.083), 0.021, -0.276 + c * 0.069 + (r % 2) * 0.0], { r: 0, turn: [0, 0, s * 0.06] });
        k.box([0.67, 0.045, 0.02], IVORY, [0, -0.008, 0.315], { r: 0.006 });
        for (let i = 0; i < 9; i++) k.ball(0.02, IVORY, [-0.29 + i * 0.072, -0.036, 0.316], { scale: [1, 1, 0.5] });
      });
    k.box([0.05, 0.04, 0.64], '#7a66a8', [0, 1.118, 0], { r: 0.015 }).lathe([[0.018, 0], [0.026, 0.02], [0.01, 0.04], [0.018, 0.06], [0, 0.1]], GOLD, [0, 1.13, 0.3], { finish: 'metal' });
    if (!twin) {
      k.box([0.15, 0.44, 0.15], '#b5483a', [0.3, 1.06, -0.06], { r: 0.005 });
      for (let r = 0; r < 9; r++) for (let c = 0; c < 2; c++) k.box([0.066, 0.036, 0.008], r % 2 ? '#d0604c' : '#c05544', [0.266 + c * 0.07 - (r % 2) * 0.004, 0.94 + r * 0.045, 0.017], { r: 0 });
      k.box([0.2, 0.035, 0.2], IVORY, [0.3, 1.29, -0.06], { r: 0.01 });
      for (const x of [-0.04, 0.04]) k.tube(0.026, 0.03, 0.08, '#c97a4c', [0.3 + x, 1.34, -0.06]);
      [[0.35, 1.42, 0.03], [0.38, 1.47, 0.042], [0.36, 1.53, 0.05]].forEach(([x, y, r]) => k.ball(r, '#dcd8e4', [x, y, -0.06], { finish: 'cloth' }));
    }
    // 창: 덧문, 창살, 커튼, 꽃 상자
    for (const [x, y] of [[-0.21, 0.56], [0.21, 0.56], [-0.21, 0.24]]) {
      k.box([0.18, 0.2, 0.02], IVORY, [x, y, 0.236], { r: 0.005 }).box([0.14, 0.16, 0.01], '#ffdb84', [x, y, 0.247], { finish: 'glow', r: 0.002 }).box([0.01, 0.16, 0.012], IVORY, [x, y, 0.252], { r: 0 }).box([0.14, 0.01, 0.012], IVORY, [x, y, 0.252], { r: 0 });
      for (const s of [-1, 1]) {
        k.box([0.07, 0.2, 0.014], '#3f8a86', [x + s * 0.128, y, 0.24], { r: 0.004 });
        for (let i = 0; i < 6; i++) k.box([0.052, 0.012, 0.012], '#5fb0aa', [x + s * 0.128, y - 0.075 + i * 0.03, 0.246], { r: 0, turn: [0.4, 0, 0] });
        k.slab([[0, 0], [s * 0.05, 0], [s * 0.05, -0.11], [s * 0.03, -0.08]].map(([a, b]) => [a, b] as [number, number]), 0.004, '#f6c0c8', [x + s * 0.02, y + 0.08, 0.25], { bevel: 0.001, finish: 'cloth' });
      }
      k.box([0.2, 0.036, 0.05], OAK, [x, y - 0.115, 0.262], { finish: 'wood', r: 0.006 });
      for (let i = 0; i < 7; i++) k.ball(0.021, ['#e2435a', '#5b9a48', '#f3c33c', '#5b9a48'][i % 4], [x - 0.084 + i * 0.028, y - 0.088 + (i % 2) * 0.01, 0.266]);
    }
    // 현관
    k.box([0.17, 0.27, 0.02], IVORY, [0.21, 0.21, 0.236], { r: 0.005 }).box([0.13, 0.24, 0.02], '#2f7f86', [0.21, 0.205, 0.243], { r: 0.008 }).ball(0.012, GOLD, [0.255, 0.2, 0.258], { finish: 'metal' }).ring(0.022, 0.005, GOLD, [0.21, 0.255, 0.256], { finish: 'metal' });
    for (const y of [0.15, 0.24]) k.box([0.085, 0.066, 0.006], '#4fa3a8', [0.21, y, 0.254], { r: 0.002 });
    k.slab([[-0.13, 0], [0.13, 0], [0, 0.085]], 0.1, '#6a5599', [0.21, 0.36, 0.285], { bevel: 0.006 });
    for (const x of [-0.1, 0.1]) k.tube(0.011, 0.013, 0.27, IVORY, [0.21 + x, 0.22, 0.32]);
    for (const [y, z] of [[0.07, 0.3], [0.05, 0.35]]) k.box([0.24, 0.03, 0.09], '#d8ccc4', [0.21, y, z], { r: 0.006 });
    k.tube(0.075, 0.075, 0.016, IVORY, [0, 0.845, 0.226], { turn: FLAT }).tube(0.056, 0.056, 0.02, '#ffdb84', [0, 0.845, 0.23], { turn: FLAT, finish: 'glow' }).box([0.008, 0.11, 0.01], IVORY, [0, 0.845, 0.243], { r: 0 }).box([0.11, 0.008, 0.01], IVORY, [0, 0.845, 0.243], { r: 0 });
    // 울타리와 덤불
    for (let i = 0; i < 12; i++) if (i < 7 || i > 9) k.slab([[-0.014, 0], [0.014, 0], [0.014, 0.085], [0, 0.11], [-0.014, 0.085]], 0.01, '#ffffff', [-0.46 + i * 0.083, 0.05, 0.365], { bevel: 0.002 });
    k.box([0.53, 0.014, 0.008], '#ffffff', [-0.21, 0.11, 0.358], { r: 0 }).box([0.16, 0.014, 0.008], '#ffffff', [0.4, 0.11, 0.358], { r: 0 });
    for (const [x, z, s] of [[-0.36, 0.3, 0.06], [-0.28, 0.31, 0.045], [0.4, 0.29, 0.052], [-0.06, 0.29, 0.045]]) k.ball(s, '#4f8a42', [x, 0.05 + s * 0.8, z], { finish: 'cloth' }).ball(s * 0.7, '#6aa552', [x + s * 0.6, 0.05 + s * 0.6, z + 0.012], { finish: 'cloth' });
  },
  // 선인장 (팔이 둘, 쌍둥이는 하나)
  (k, twin) => {
    k.lathe([[0, 0], [0.24, 0], [0.27, 0.03], [0.255, 0.035], [0.22, 0.015], [0, 0.015]], '#a5532f', [0, 0, 0], { sides: 44 }).lathe([[0, 0], [0.17, 0], [0.245, 0.24], [0.28, 0.25], [0.285, 0.32], [0.255, 0.325], [0.235, 0.29], [0, 0.285]], '#c96f45', [0, 0.02, 0], { sides: 48 });
    around(14, (x, z, angle, i) => k.slab([[-0.034, 0], [0.034, 0], [0, 0.058]], 0.004, i % 2 ? '#3f8f8b' : IVORY, [x * 0.222, 0.14, z * 0.222], { turn: [0.29, Math.PI / 2 - angle, 0], bevel: 0.003 }));
    k.ring(0.212, 0.007, IVORY, [0, 0.13, 0], { turn: FLAT }).ring(0.236, 0.007, IVORY, [0, 0.215, 0], { turn: FLAT });
    around(18, (x, z) => k.ball(0.013, IVORY, [x * 0.286, 0.306, z * 0.286]));
    const rnd = seeded(31);
    for (let i = 0; i < 50; i++) {
      const [t, r] = [rnd() * TAU, 0.13 + rnd() * 0.1];
      k.ball(0.016 + rnd() * 0.012, ['#d8cbb4', '#a89a8a', '#f0e8d8'][i % 3], [Math.cos(t) * r, 0.312, Math.sin(t) * r], { scale: [1, 0.7, 1] });
    }
    // 골이 진 줄기와 별 모양 가시
    const stalk = (path: V3[], r: number, n: number) => {
      const half = path.length - 1;
      const width = (i: number) => r * [0.86, 1, 1, 0.94, 0.5][Math.round((i / half) * 4)];
      k.wire(path, r * 0.86, '#39804a').ball(r * 0.86, '#39804a', path[half]);
      around(n, (cx, cz, _, s) => {
        const rib = path.map(([x, y, z], i): V3 => [x + cx * width(i) * 0.86, y + (i === half ? r * 0.62 : 0), z + cz * width(i) * 0.86]);
        k.wire(rib, r * 0.23, s % 2 ? '#58a862' : '#4c9a58');
        if (cz < -0.3) return;
        for (let i = 0; i < half; i++)
          for (const f of [0.2, 0.7]) {
            const [x, y, z] = [0, 1, 2].map((c) => rib[i][c] + (rib[i + 1][c] - rib[i][c]) * f);
            k.ball(0.008, '#fff3d0', [x + cx * r * 0.22, y, z + cz * r * 0.22]);
            for (const a of [-0.7, 0.7]) k.tube(0.0006, 0.0026, 0.042, '#fff3d0', [x + cx * (r * 0.22 + 0.014), y + a * 0.014, z + cz * (r * 0.22 + 0.014)], { turn: [cz * 1.4 + a * 0.3, 0, -cx * 1.4], sides: 4 });
          }
      });
    };
    const flower = (x: number, y: number, z: number, s: number) =>
      k.group({ at: [x, y, z], scale: s }, () => {
        for (const [n, r, h, c] of [[8, 0.056, 0.012, '#f58ba4'], [6, 0.03, 0.032, '#e2476c']] as [number, number, number, string][]) around(n, (px, pz, angle) => k.ball(0.042, c, [px * r, h, pz * r], { scale: [0.95, 0.28, 0.5], turn: [0, -angle, 0.45] }));
        around(6, (px, pz) => k.ball(0.007, '#ffe07a', [px * 0.014, 0.066, pz * 0.014]));
      });
    stalk([[0, 0.3, 0], [0, 0.52, 0], [0, 0.76, 0], [0, 0.98, 0], [0, 1.14, 0]], 0.15, 12);
    flower(0, 1.25, 0.01, 1.15);
    stalk([[-0.12, 0.74, 0], [-0.24, 0.73, 0], [-0.33, 0.78, 0], [-0.345, 0.92, 0], [-0.345, 1.02, 0]], 0.076, 9);
    if (!twin) {
      stalk([[0.12, 0.56, 0], [0.26, 0.55, 0], [0.36, 0.61, 0], [0.37, 0.78, 0], [0.37, 0.9, 0]], 0.084, 9);
      flower(0.37, 0.975, 0.01, 0.8);
    }
  },
  // 기사 투구 (쌍둥이는 깃털 장식이 없다)
  (k, twin) => {
    k.box([0.56, 0.05, 0.56], WALNUT, [0, 0.025, 0], { finish: 'wood', r: 0.012 }).box([0.46, 0.27, 0.46], CHERRY, [0, 0.18, 0], { finish: 'wood', r: 0.01 }).box([0.54, 0.05, 0.54], WALNUT, [0, 0.335, 0], { finish: 'wood', r: 0.012 });
    k.box([0.34, 0.17, 0.012], OAK, [0, 0.18, 0.233], { finish: 'wood', r: 0.005 }).slab(smooth([[-0.05, 0.05], [0.05, 0.05], [0.045, -0.02], [0, -0.065], [-0.045, -0.02]], 4), 0.01, '#a82e36', [0, 0.19, 0.245], { finish: 'china', bevel: 0.004 }).box([0.014, 0.1, 0.008], GOLD, [0, 0.19, 0.256], { finish: 'metal', r: 0.002 }).box([0.08, 0.014, 0.008], GOLD, [0, 0.2, 0.256], { finish: 'metal', r: 0.002 });
    k.box([0.5, 0.1, 0.5], '#8c2438', [0, 0.4, 0], { finish: 'cloth', r: 0.045 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.ball(0.022, GOLD, [x * 0.24, 0.41, z * 0.24], { finish: 'metal' }).lathe([[0.022, -0.09], [0.012, -0.02], [0, 0]], PALE_GOLD, [x * 0.25, 0.4, z * 0.25], { finish: 'cloth' });
    // 사슬 목가리개
    for (let row = 0; row < 4; row++) around(26, (x, z, _, i) => k.ring(0.021, 0.0055, i % 2 ? '#8b95a3' : '#a4afbd', [x * (0.245 - row * 0.004), 0.47 + row * 0.028, z * (0.245 - row * 0.004)], { finish: 'metal', turn: [0, Math.PI / 2 - (i / 26) * TAU + (row % 2 ? 0.5 : -0.5), 0] }));
    // 투구
    k.lathe([[0.25, 0], [0.262, 0.03], [0.235, 0.09], [0.262, 0.24], [0.268, 0.36], [0.235, 0.49], [0.15, 0.59], [0.06, 0.635], [0, 0.645]], STEEL, [0, 0.56, 0], { finish: 'metal', sides: 52 });
    k.ring(0.258, 0.016, GOLD, [0, 0.585, 0], { turn: FLAT, finish: 'metal' });
    k.wire([[0, 0.93, 0.272], [0, 1.08, 0.222], [0, 1.19, 0.09], [0, 1.215, -0.02], [0, 1.14, -0.18], [0, 0.9, -0.268]], 0.024, GOLD, { finish: 'metal' });
    // 면갑: 눈구멍, 숨구멍, 옆 경첩
    const visor = (y: number, out: number, thick: number, color: string, reach = 1.15) => k.wire(Array.from({ length: 11 }, (_, i) => { const t = (i / 10 - 0.5) * 2 * reach; return [Math.sin(t) * (0.27 + out * 0.4), y - Math.abs(t) * 0.02, Math.cos(t) * (0.27 + out)] as V3; }), thick, color, { finish: 'metal' });
    visor(0.965, 0.012, 0.022, '#cdd6e0');
    visor(0.93, 0.004, 0.017, INK, 1.0);
    visor(0.893, 0.02, 0.022, '#cdd6e0');
    k.slab(smooth([[-0.2, 0.1], [0, 0.135], [0.2, 0.1], [0.17, -0.06], [0, -0.17], [-0.17, -0.06]], 5), 0.02, '#c1cad6', [0, 0.77, 0.262], { finish: 'metal', bevel: 0.012, turn: [0.06, 0, 0] });
    k.wire([[0, 0.915, 0.298], [0, 0.78, 0.3], [0, 0.62, 0.275]], 0.012, GOLD, { finish: 'metal' });
    for (const x of [-1, 1]) {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3 - (r > 2 ? 1 : 0); c++) k.box([0.011, 0.03, 0.01], INK, [x * (0.05 + c * 0.037), 0.835 - r * 0.043, 0.29 - r * 0.002], { r: 0.004, turn: [0, 0, x * 0.25] });
      k.tube(0.046, 0.046, 0.03, GOLD, [x * 0.272, 0.91, 0.02], { turn: [0, 0, Math.PI / 2], finish: 'metal' }).ball(0.022, PALE_GOLD, [x * 0.29, 0.91, 0.02], { finish: 'metal' });
      around(6, (cy, cz) => k.ball(0.008, PALE_GOLD, [x * 0.29, 0.91 + cy * 0.034, 0.02 + cz * 0.034], { finish: 'metal' }));
      scroll(k, [x * 0.13, 1.03, 0.225], 0.045, GOLD, [-0.45, x > 0 ? 0.4 : Math.PI - 0.4, 0], 0.12);
    }
    k.lathe([[0.03, 0], [0.036, 0.02], [0.024, 0.06], [0.034, 0.08], [0.018, 0.08]], GOLD, [0, 1.2, -0.02], { finish: 'metal' });
    if (twin) return;
    // 뒤로 늘어지는 붉은 깃털 다발
    for (let f = -2; f <= 2; f++) {
      const spine = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [f * 0.05 * (0.3 + t), 1.27 + Math.sin(t * 2.5) * (0.26 - Math.abs(f) * 0.03), -0.02 - t * t * 0.42 + 0.05 * t] as V3; });
      k.wire(spine, 0.008, '#f5c8b0', { finish: 'cloth' });
      spine.forEach(([x, y, z], i) => {
        for (const s of [-1, 1]) k.ball(0.052 - Math.abs(i - 5) * 0.004, (i + f) % 2 ? '#d23a3c' : '#b02632', [x + s * 0.028, y - 0.006, z], { finish: 'cloth', scale: [1, 0.35, 0.75], turn: [-0.6 - i * 0.16, s * 0.5, s * 0.5] });
      });
    }
  },
  // 망원경
  (k) => {
    k.lathe([[0.05, 0], [0.062, 0.02], [0.062, 0.06], [0.03, 0.09], [0.03, 0.15]], GOLD, [0, 0.58, 0], { finish: 'metal' });
    around(3, (_x, _z, angle) => {
      const [x, z] = [Math.cos(angle + 0.5), Math.sin(angle + 0.5)];
      for (const s of [-1, 1]) k.wire([[x * 0.05 - z * s * 0.022, 0.6, z * 0.05 + x * s * 0.022], [x * 0.2 - z * s * 0.018, 0.33, z * 0.2 + x * s * 0.018]], 0.014, OAK, { finish: 'wood' });
      k.wire([[x * 0.16, 0.4, z * 0.16], [x * 0.38, 0.03, z * 0.38]], 0.017, WALNUT, { finish: 'wood' }).box([0.07, 0.045, 0.05], GOLD, [x * 0.2, 0.335, z * 0.2], { finish: 'metal', turn: [0, -angle - 0.5, 0], r: 0.01 }).ball(0.015, PALE_GOLD, [x * 0.235, 0.335, z * 0.235], { finish: 'metal' }).lathe([[0, -0.03], [0.022, 0], [0.026, 0.03], [0.018, 0.05]], GOLD, [x * 0.385, 0.03, z * 0.385], { finish: 'metal' });
      k.wire([[0, 0.25, 0], [x * 0.13, 0.235, z * 0.13], [x * 0.245, 0.26, z * 0.245]], 0.006, GOLD, { finish: 'metal' });
    });
    k.tube(0.03, 0.03, 0.012, GOLD, [0, 0.25, 0], { finish: 'metal' });
    for (const s of [-1, 1]) k.box([0.05, 0.13, 0.016], GOLD, [0, 0.77, s * 0.1], { finish: 'metal', r: 0.007 }).tube(0.022, 0.022, 0.03, PALE_GOLD, [0, 0.81, s * 0.115], { turn: FLAT, finish: 'metal' });
    k.box([0.06, 0.02, 0.22], GOLD, [0, 0.715, 0], { finish: 'metal', r: 0.008 });
    k.group({ at: [0, 0.81, 0], turn: [0, 0.25, -0.98] }, () => {
      // 가죽을 감은 몸통과 놋쇠 경통
      k.lathe([[0.1, 0], [0.108, 0.02], [0.112, 0.3], [0.108, 0.32]], '#2f5478', [0, 0.02, 0], { finish: 'cloth', sides: 40 });
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.ball(0.005, IVORY, [Math.sin(s * 0.09) * 0.112, 0.05 + i * 0.031, Math.cos(s * 0.09) * 0.112]);
      for (const [y, r, h] of [[0.0, 0.112, 0.045], [0.34, 0.12, 0.045]]) k.tube(r, r, h, GOLD, [0, y, 0], { finish: 'metal', sides: 40 }).ring(r, 0.007, PALE_GOLD, [0, y, 0], { turn: FLAT, finish: 'metal' });
      k.lathe([[0.112, 0], [0.12, 0.05], [0.14, 0.11], [0.145, 0.13], [0.125, 0.13], [0.115, 0.08]], GOLD, [0, 0.36, 0], { finish: 'metal', sides: 40 }).ball(0.122, '#a8e2f2', [0, 0.455, 0], { finish: 'china', scale: [1, 0.22, 1] });
      k.tube(0.078, 0.078, 0.22, GOLD, [0, -0.12, 0], { finish: 'metal', sides: 36 }).ring(0.08, 0.009, PALE_GOLD, [0, -0.12, 0], { turn: FLAT, finish: 'metal' }).tube(0.058, 0.058, 0.18, PALE_GOLD, [0, -0.31, 0], { finish: 'metal', sides: 32 }).lathe([[0, -0.08], [0.04, -0.075], [0.066, -0.05], [0.05, -0.02], [0.054, 0]], INK, [0, -0.39, 0], { finish: 'china' });
      around(16, (x, z) => k.box([0.008, 0.03, 0.008], '#a8762a', [x * 0.08, -0.215, z * 0.08], { finish: 'metal', r: 0 }));
      // 별 문양, 초점 손잡이, 보조 망원경
      k.slab(Array.from({ length: 16 }, (_, i) => [Math.sin((i * Math.PI) / 8) * (i % 2 ? 0.015 : i % 4 ? 0.028 : 0.046), Math.cos((i * Math.PI) / 8) * (i % 2 ? 0.015 : i % 4 ? 0.028 : 0.046)] as [number, number]), 0.004, PALE_GOLD, [0, 0.18, 0.112], { finish: 'metal', bevel: 0.002 });
      for (const s of [-1, 1]) k.tube(0.03, 0.03, 0.02, GOLD, [s * 0.112, -0.1, 0], { turn: [0, 0, Math.PI / 2], finish: 'metal' });
      k.tube(0.01, 0.01, 0.22, GOLD, [0, -0.1, 0], { turn: [0, 0, Math.PI / 2], finish: 'metal' });
      k.tube(0.024, 0.02, 0.26, GOLD, [-0.155, 0.12, 0], { finish: 'metal' }).ring(0.025, 0.006, PALE_GOLD, [-0.155, 0.245, 0], { turn: FLAT, finish: 'metal' }).ball(0.021, '#a8e2f2', [-0.155, 0.246, 0], { finish: 'china', scale: [1, 0.3, 1] });
      for (const y of [0.05, 0.19]) k.box([0.05, 0.014, 0.018], GOLD, [-0.122, y, 0], { finish: 'metal', r: 0.004 });
    });
  },
  // 어항 (물고기가 하나, 쌍둥이는 둘)
  (k, twin) => {
    k.box([0.66, 0.04, 0.56], WALNUT, [0, 0.05, 0], { finish: 'wood', r: 0.012 }).box([0.58, 0.3, 0.48], CHERRY, [0, 0.21, 0], { finish: 'wood', r: 0.01 }).box([0.68, 0.04, 0.58], WALNUT, [0, 0.38, 0], { finish: 'wood', r: 0.014 });
    for (const x of [-1, 1]) {
      k.box([0.24, 0.23, 0.014], OAK, [x * 0.135, 0.21, 0.243], { finish: 'wood', r: 0.006 }).box([0.17, 0.16, 0.012], '#a0683c', [x * 0.135, 0.21, 0.251], { finish: 'wood', r: 0.012 }).ball(0.014, GOLD, [x * 0.03, 0.21, 0.264], { finish: 'metal' });
      for (const z of [-1, 1]) k.ball(0.04, GOLD, [x * 0.27, 0.022, z * 0.22], { finish: 'metal', scale: [1, 0.65, 1] });
    }
    // 자갈, 성, 물풀, 산호
    k.tube(0.255, 0.19, 0.07, '#ecd6a0', [0, 0.45, 0], { sides: 40 });
    const rnd = seeded(14);
    for (let i = 0; i < 70; i++) {
      const [t, r] = [rnd() * TAU, Math.sqrt(rnd()) * 0.24];
      k.ball(0.012 + rnd() * 0.012, ['#f0a0a8', '#8fc8d8', '#ffffff', '#e8c070'][i % 4], [Math.cos(t) * r, 0.488, Math.sin(t) * r], { finish: 'china', scale: [1, 0.7, 1] });
    }
    k.tube(0.048, 0.054, 0.15, '#c9bfd4', [0.12, 0.56, -0.06]).tube(0.034, 0.038, 0.1, '#b7abc6', [0.19, 0.53, -0.02]);
    for (const [x, z, y, r] of [[0.12, -0.06, 0.645, 0.048], [0.19, -0.02, 0.588, 0.034]]) around(6, (cx, cz) => k.box([0.018, 0.024, 0.018], '#d8d0e2', [x + cx * r * 0.85, y, z + cz * r * 0.85], { r: 0.003 }));
    k.box([0.024, 0.04, 0.01], INK, [0.12, 0.52, -0.006], { r: 0.008 }).box([0.012, 0.024, 0.01], INK, [0.12, 0.6, -0.01], { r: 0.004 });
    for (const [x, z, h, c] of [[-0.17, -0.06, 0.32, '#3f9a5c'], [-0.12, -0.12, 0.38, '#58b268'], [-0.21, 0.0, 0.22, '#2f8050'], [0.02, -0.17, 0.34, '#3f9a5c'], [0.23, -0.08, 0.24, '#58b268']] as [number, number, number, string][]) {
      k.wire(Array.from({ length: 6 }, (_, i) => [x + Math.sin(i * 1.3 + x * 9) * 0.018, 0.48 + (h * i) / 5, z] as V3), 0.007, c);
      for (let i = 1; i < 6; i++) for (const s of [-1, 1]) leaf(k, [x + s * 0.02 + Math.sin(i * 1.3 + x * 9) * 0.018, 0.48 + (h * i) / 5, z], [0, 0, s * -0.9], 0.028, c);
    }
    for (const [x, y] of [[-0.02, 0.05], [0.03, 0.075], [-0.055, 0.07]]) k.wire([[-0.05, 0.48, 0.14], [-0.05 + x * 0.6, 0.48 + y * 0.6, 0.14], [-0.05 + x * 1.3, 0.48 + y * 1.2, 0.14]], 0.011, '#f0625a', { finish: 'china' });
    fish(k, twin ? [-0.05, 0.65, 0.08] : [-0.03, 0.71, 0.07], 0.12, '#ff8a2e', '#ffb45e', 1.12);
    if (twin) fish(k, [0.07, 0.83, 0.03], Math.PI + 0.2, '#e8404a', '#ff8a80', 0.95);
    for (const [x, y, r] of [[-0.2, 0.79, 0.012], [-0.215, 0.84, 0.016], [-0.19, 0.885, 0.011], [0.2, 0.74, 0.012], [0.21, 0.8, 0.009]]) k.ball(r, '#eafaff', [x, y, 0.09], { finish: 'china' });
    k.lathe([[0.17, 0], [0.32, 0.13], [0.365, 0.28], [0.325, 0.44], [0.24, 0.53], [0.27, 0.57]], '#cdeef6', [0, 0.41, 0], { finish: 'glass', sides: 52 }).tube(0.318, 0.318, 0.006, '#8fd8ea', [0, 0.86, 0], { finish: 'glass', sides: 44 });
    k.ring(0.272, 0.013, '#e4f6fa', [0, 0.982, 0], { turn: FLAT, finish: 'china' }).ring(0.18, 0.02, GOLD, [0, 0.412, 0], { turn: FLAT, finish: 'metal' });
    k.wire([[-0.27, 0.82, 0.19], [-0.31, 0.7, 0.18], [-0.29, 0.58, 0.18]], 0.009, '#ffffff', { finish: 'glass' });
  },
  // 재봉틀
  (k) => {
    k.box([1.04, 0.045, 0.52], OAK, [0, 0.55, 0], { finish: 'wood', r: 0.015 }).box([0.94, 0.07, 0.42], WALNUT, [0, 0.5, 0], { finish: 'wood', r: 0.01 });
    for (const x of [-1, 1]) {
      k.box([0.19, 0.1, 0.03], CHERRY, [x * 0.36, 0.49, 0.215], { finish: 'wood', r: 0.006 }).ball(0.016, GOLD, [x * 0.36, 0.49, 0.24], { finish: 'metal' });
      // 당초무늬 주철 다리
      for (const z of [-1, 1]) k.wire([[x * 0.42, 0.47, z * 0.16], [x * 0.36, 0.33, z * 0.04], [x * 0.38, 0.16, z * 0.14], [x * 0.43, 0.02, z * 0.23]], 0.018, IRON, { finish: 'metal' }).ball(0.028, IRON, [x * 0.43, 0.025, z * 0.235], { finish: 'metal' });
      k.group({ at: [x * 0.39, 0.25, 0], turn: [0, Math.PI / 2, 0] }, () => { scroll(k, [0.06, 0.07, 0], 0.055, IRON); scroll(k, [-0.06, 0.07, 0], 0.055, IRON, [0, Math.PI, 0]); scroll(k, [0, -0.09, 0], 0.06, IRON); });
    }
    k.tube(0.013, 0.013, 0.78, IRON, [0, 0.13, 0], { turn: [0, 0, Math.PI / 2], finish: 'metal' }).box([0.36, 0.018, 0.22], IRON, [-0.02, 0.12, 0.08], { finish: 'metal', turn: [0.22, 0, 0], r: 0.006 });
    for (let i = 0; i < 6; i++) k.box([0.03, 0.01, 0.17], '#5c5866', [-0.145 + i * 0.05, 0.133, 0.081], { finish: 'metal', turn: [0.22, 0, 0], r: 0.002 });
    k.ring(0.15, 0.014, IRON, [0.3, 0.27, -0.06], { finish: 'metal' });
    around(6, (x, y) => k.wire([[0.3, 0.27, -0.06], [0.3 + x * 0.15, 0.27 + y * 0.15, -0.06]], 0.007, IRON, { finish: 'metal' }));
    // 검은 에나멜 몸통과 금박
    k.box([0.76, 0.055, 0.27], INK, [0.02, 0.6, -0.02], { finish: 'china', r: 0.018 }).box([0.7, 0.006, 0.21], '#3a3440', [0.02, 0.629, -0.02], { finish: 'china', r: 0.002 });
    k.lathe([[0.1, 0], [0.085, 0.05], [0.075, 0.17], [0.09, 0.3], [0.085, 0.36], [0, 0.38]], INK, [0.27, 0.62, -0.02], { finish: 'china', sides: 36 });
    k.wire([[0.27, 0.93, -0.02], [0.1, 0.94, -0.02], [-0.1, 0.93, -0.02], [-0.24, 0.92, -0.02]], 0.064, INK, { finish: 'china' }).lathe([[0, 0], [0.045, 0], [0.056, 0.03], [0.062, 0.2], [0.05, 0.25], [0, 0.26]], INK, [-0.27, 0.745, -0.02], { finish: 'china' });
    for (const x of [-0.12, 0.13]) for (const s of [-1, 1]) scroll(k, [x + s * 0.036, 0.935, 0.044], 0.027, GOLD, [0, s > 0 ? 0 : Math.PI, 0], 0.14);
    k.tube(0.026, 0.026, 0.01, '#c8402f', [0.005, 0.938, 0.044], { turn: FLAT, finish: 'china' }).ring(0.028, 0.005, GOLD, [0.005, 0.938, 0.047], { finish: 'metal' });
    for (const y of [0.7, 0.88]) k.ring(y === 0.7 ? 0.079 : 0.09, 0.006, GOLD, [0.27, y, -0.02], { turn: FLAT, finish: 'metal' });
    for (const [w, z] of [[0.66, 0.075], [0.66, -0.115]]) k.box([w, 0.004, 0.006], GOLD, [0.02, 0.634, z], { finish: 'metal', r: 0 });
    // 손바퀴
    k.group({ at: [0.41, 0.93, -0.02], turn: [0, Math.PI / 2, 0] }, () => {
      k.ring(0.1, 0.019, STEEL, [0, 0, 0], { finish: 'metal' }).tube(0.03, 0.03, 0.07, GOLD, [0, 0, 0], { turn: FLAT, finish: 'metal' });
      around(5, (x, y) => k.wire([[0, 0, 0], [x * 0.1, y * 0.1, 0]], 0.011, INK, { finish: 'china' }));
      k.lathe([[0.01, 0], [0.018, 0.02], [0.014, 0.05], [0, 0.055]], '#c8402f', [0, 0.07, 0.015], { turn: FLAT, finish: 'china' });
    });
    k.tube(0.013, 0.013, 0.1, STEEL, [0.345, 0.93, -0.02], { turn: [0, 0, Math.PI / 2], finish: 'metal' });
    // 바늘, 노루발, 실
    k.tube(0.009, 0.009, 0.09, STEEL, [-0.27, 0.71, -0.02], { finish: 'metal' }).tube(0.004, 0.002, 0.07, '#eef2f6', [-0.27, 0.665, -0.02], { finish: 'metal' }).box([0.035, 0.008, 0.06], STEEL, [-0.27, 0.643, -0.01], { finish: 'metal', r: 0.003 }).tube(0.013, 0.013, 0.02, GOLD, [-0.27, 0.8, 0.045], { turn: FLAT, finish: 'metal' });
    for (const [x, c, s] of [[0.1, '#d23f45', 1], [-0.08, '#3f8fb8', 0.8]] as [number, string, number][]) {
      k.tube(0.006, 0.006, 0.17, GOLD, [x, 1.07, -0.02], { finish: 'metal' });
      for (const y of [1.0, 1.0 + 0.105 * s]) k.tube(0.042 * s, 0.042 * s, 0.012, '#d8b27c', [x, y + 0.008, -0.02], { finish: 'wood' });
      for (let i = 0; i < 6; i++) k.ring(0.03 * s, 0.011 * s, c, [x, 1.02 + i * 0.0145 * s, -0.02], { turn: FLAT, finish: 'cloth' });
    }
    k.wire([[0.1, 1.09, 0.015], [-0.12, 1.02, 0.05], [-0.25, 0.97, 0.05], [-0.28, 0.84, 0.05], [-0.27, 0.69, 0]], 0.0025, '#d23f45');
    // 꿰매는 중인 천
    const cloth: V3[] = [[-0.5, 0.6, 0.22], [-0.42, 0.63, 0.12], [-0.3, 0.64, 0.04], [-0.18, 0.64, 0.0]];
    for (let r = 0; r < 7; r++) k.wire(cloth.map(([x, y, z], i) => [x + r * 0.03, y + Math.sin(r * 1.1 + i) * 0.004, z + r * 0.022 - 0.04] as V3), 0.0175, r % 2 ? '#e58ba2' : '#d9728c', { finish: 'cloth' });
    for (let i = 0; i < 8; i++) k.box([0.016, 0.004, 0.005], '#ffffff', [-0.43 + i * 0.026, 0.653 - Math.max(0, 3 - i) * 0.006, 0.16 - i * 0.017], { turn: [0, 0.6, 0], r: 0 });
    // 가위와 바늘꽂이
    for (const s of [-1, 1]) k.wire([[0.12, 0.58, 0.2], [0.2 + s * 0.01, 0.58, 0.2 + s * 0.012]], 0.005, STEEL, { finish: 'metal' }).ring(0.02, 0.006, GOLD, [0.095, 0.58, 0.2 + s * 0.024], { turn: FLAT, finish: 'metal' });
    k.ball(0.048, '#c8303a', [0.36, 0.6, 0.18], { finish: 'cloth', scale: [1, 0.7, 1] });
    around(6, (x, z, _, i) => k.tube(0.0025, 0.0025, 0.05, STEEL, [0.36 + x * 0.024, 0.645, 0.18 + z * 0.024], { finish: 'metal' }).ball(0.007, ['#ffd84a', '#5ab4e0', '#ffffff'][i % 3], [0.36 + x * 0.024, 0.672, 0.18 + z * 0.024], { finish: 'china' }));
  },
];
