import { seeded, smooth, type Kit } from './kit';
import * as pictures from './pictures';

/**
 * 서로 닮은 가구. 종류마다 특징 두 가지가 두 값씩 있어 네 모양이 나온다.
 * a는 첫째 특징, b는 둘째 특징이 두 번째 값인지. 뜻은 shared/furniture.ts의 looks와 같다.
 */
const GOLD = '#d9a441';
const PALE_GOLD = '#f0cb7a';
const OAK = '#8a5530';
const WALNUT = '#573222';
const IVORY = '#f3e8cd';
const INK = '#1d1820';
const TAU = Math.PI * 2;
export const around = (n: number, draw: (x: number, z: number, angle: number, i: number) => void) => {
  for (let i = 0; i < n; i++) draw(Math.cos((i / n) * TAU), Math.sin((i / n) * TAU), (i / n) * TAU, i);
};

/** 돌려 깎은 다리와 금테가 있는 둥근 탁자 */
export function table(k: Kit, height: number, radius: number, cloth?: string): void {
  k.lathe([[radius - 0.03, 0], [radius, 0.015], [radius, 0.04], [radius - 0.025, 0.055], [0, 0.055]], OAK, [0, height - 0.055, 0], { sides: 40, finish: 'wood' });
  k.ring(radius - 0.004, 0.009, GOLD, [0, height - 0.028, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
  k.lathe([[0.06, 0], [0.085, 0.05], [0.04, 0.09], [0.035, 0.13], [0.07, 0.2], [0.045, 0.27], [0.055, 0.3], [0.11, 0.34]], WALNUT, [0, 0.02, 0], { finish: 'wood', scale: [1, (height - 0.07) / 0.34, 1] });
  around(3, (x, z) => {
    k.wire([[x * 0.03, 0.12, z * 0.03], [x * 0.15, 0.13, z * 0.15], [x * 0.24, 0.04, z * 0.24], [x * 0.3, 0.03, z * 0.3]], 0.026, WALNUT, { finish: 'wood' });
    k.ball(0.036, GOLD, [x * 0.31, 0.034, z * 0.31], { finish: 'metal' });
  });
  if (!cloth) return;
  k.tube(radius * 0.72, radius * 0.72, 0.008, cloth, [0, height + 0.004, 0], { sides: 40, finish: 'cloth' });
  around(26, (x, z) => k.ball(0.014, cloth, [x * radius * 0.73, height + 0.006, z * radius * 0.73], { scale: [1, 0.5, 1], finish: 'cloth' }));
}

/** 조각 장식이 있는 금빛 액자를 이젤에 올린다. 그림은 z = 0 평면에 놓인다. */
function easel(k: Kit, w: number, h: number, body: () => void): void {
  for (const x of [-1, 1]) {
    k.wire([[x * 0.4, 0.01, 0.18], [x * 0.24, 0.62, -0.01], [x * 0.07, 1.3, -0.16]], 0.026, OAK, { finish: 'wood' });
    k.tube(0.034, 0.04, 0.03, WALNUT, [x * 0.4, 0.016, 0.18], { finish: 'wood' });
  }
  k.wire([[0, 1.28, -0.17], [0, 0.6, -0.34], [0, 0.01, -0.46]], 0.024, OAK, { finish: 'wood' });
  k.box([0.88, 0.05, 0.13], OAK, [0, 0.4, 0.07], { finish: 'wood', r: 0.012 }).box([0.88, 0.035, 0.02], WALNUT, [0, 0.436, 0.13], { finish: 'wood', r: 0.008 });
  for (const x of [-0.34, 0.34]) k.ball(0.026, GOLD, [x, 0.4, 0.145], { finish: 'metal', scale: [1, 1, 0.6] });
  k.group({ at: [0, 0.43 + h / 2 + 0.07, 0.035], turn: [-0.15, 0, 0] }, () => {
    k.box([w + 0.08, h + 0.08, 0.03], WALNUT, [0, 0, -0.025], { finish: 'wood' });
    for (const [x, y, len, turn] of [[0, h / 2, w, 0], [0, -h / 2, w, 0], [-w / 2, 0, h, 1], [w / 2, 0, h, 1]]) {
      const out = 0.034;
      const [sx, sy] = [Math.sign(x) * out, Math.sign(y) * out];
      k.box(turn ? [0.075, len + 0.15, 0.05] : [len + 0.15, 0.075, 0.05], GOLD, [x + sx, y + sy, 0.004], { finish: 'metal', r: 0.022 });
      k.box(turn ? [0.018, len + 0.02, 0.03] : [len + 0.02, 0.018, 0.03], PALE_GOLD, [x + Math.sign(x) * 0.002, y + Math.sign(y) * 0.002, 0.02], { finish: 'metal', r: 0.008 });
      const beads = Math.round(len / 0.052);
      for (let i = 0; i < beads; i++) {
        const t = (i - (beads - 1) / 2) * 0.052;
        k.ball(0.0125, PALE_GOLD, turn ? [x + sx * 1.35, t, 0.031] : [t, y + sy * 1.35, 0.031], { finish: 'metal' });
      }
    }
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        const at: [number, number, number] = [x * (w / 2 + 0.035), y * (h / 2 + 0.035), 0.03];
        k.ball(0.052, GOLD, at, { finish: 'metal', scale: [1, 1, 0.6] });
        around(6, (cx, cy) => k.ball(0.024, PALE_GOLD, [at[0] + cx * 0.052, at[1] + cy * 0.052, 0.026], { finish: 'metal', scale: [1, 1, 0.6] }));
      }
    k.lathe([[0.03, 0], [0.09, 0.02], [0.05, 0.05], [0.02, 0.09], [0, 0.1]], GOLD, [0, h / 2 + 0.06, 0.005], { finish: 'metal', scale: [1.3, 1, 0.4] });
    body();
  });
}

export type V3 = [number, number, number];
export const leaf = (k: Kit, at: V3, turn: V3, size: number, color: string) => k.ball(size, color, at, { scale: [0.34, 1, 0.12], turn });

export const FAMILIES: ((k: Kit, a: boolean, b: boolean) => void)[] = [
  // 배 그림
  (k, a, b) => easel(k, 0.86, 0.64, () => k.picture(`ship${a}${b}`, 0.88, 0.66, pictures.ship(a ? 'blue' : 'red', b ? 'river' : 'sea'), [0, 0, 0.004])),
  // 달밤 그림
  (k, a, b) => easel(k, 0.62, 0.74, () => k.picture(`night${a}${b}`, 0.64, 0.76, pictures.night(a ? 'full' : 'crescent', b ? 'lighthouse' : 'castle'), [0, 0, 0.004])),
  // 고양이 도자기
  (k, a, b) => {
    const fur = a ? '#f4efe6' : '#26222b';
    const inner = a ? '#e9a9a2' : '#8a5a68';
    table(k, 0.36, 0.36, '#7c2f3d');
    k.group({ at: [0, 0.37, 0], scale: 1.12 }, () => {
      k.lathe([[0, 0], [0.2, 0], [0.225, 0.05], [0.21, 0.17], [0.155, 0.31], [0.11, 0.41], [0.09, 0.46], [0, 0.48]], fur, [0, 0, -0.03], { finish: 'china', sides: 40, scale: [1, 1, 0.92] });
      for (const x of [-1, 1]) {
        // 뒷다리와 앞다리
        k.ball(0.115, fur, [x * 0.145, 0.105, 0.03], { finish: 'china', scale: [0.8, 0.95, 1.1] }).ball(0.052, fur, [x * 0.15, 0.03, 0.17], { finish: 'china', scale: [0.9, 0.6, 1.35] });
        k.wire([[x * 0.07, 0.34, 0.09], [x * 0.068, 0.18, 0.165], [x * 0.062, 0.05, 0.165]], 0.042, fur, { finish: 'china' }).ball(0.05, fur, [x * 0.062, 0.03, 0.188], { finish: 'china', scale: [0.95, 0.62, 1.2] });
        for (const t of [-0.018, 0.004, 0.026]) k.box([0.004, 0.022, 0.012], inner, [x * 0.062 + t, 0.032, 0.245], { r: 0.002 });
        // 귀, 눈, 볼
        k.slab([[-0.075, 0], [0.075, 0], [0.012, 0.145]], 0.045, fur, [x * 0.1, 0.63, -0.005], { finish: 'china', turn: [0, 0, -x * 0.2], bevel: 0.02 });
        k.slab([[-0.045, 0], [0.045, 0], [0.008, 0.09]], 0.01, inner, [x * 0.1, 0.645, 0.036], { finish: 'china', turn: [0, 0, -x * 0.2], bevel: 0.006 });
        k.ball(0.044, a ? '#5cb8d8' : '#f2c12e', [x * 0.073, 0.592, 0.13], { finish: 'china', scale: [1, 1.05, 0.5] }).ball(0.03, INK, [x * 0.073, 0.592, 0.147], { finish: 'china', scale: [0.42, 1.08, 0.35] });
        k.ball(0.009, '#ffffff', [x * 0.073 + 0.012, 0.61, 0.158], { finish: 'glow' });
        k.ball(0.047, fur, [x * 0.033, 0.525, 0.14], { finish: 'china', scale: [1, 0.78, 0.8] });
        for (const t of [-0.16, 0.02, 0.2]) k.wire([[x * 0.06, 0.528, 0.165], [x * 0.14, 0.53 + t * 0.12, 0.17], [x * 0.215, 0.515 + t * 0.3, 0.14]], 0.0032, a ? '#7d7468' : '#d8d2dc');
      }
      k.ball(0.17, fur, [0, 0.575, 0], { finish: 'china', scale: [1.08, 0.94, 0.95] });
      k.ball(0.019, '#e8848a', [0, 0.548, 0.176], { finish: 'china', scale: [1.25, 0.8, 0.7] });
      k.wire([[-0.028, 0.515, 0.178], [-0.012, 0.506, 0.184], [0, 0.527, 0.184], [0.012, 0.506, 0.184], [0.028, 0.515, 0.178]], 0.004, a ? '#8a6a62' : '#0e0c11');
      k.wire([[0.12, 0.07, -0.18], [0.29, 0.06, -0.13], [0.33, 0.1, 0.04], [0.27, 0.13, 0.17], [0.21, 0.19, 0.18]], 0.04, fur, { finish: 'china' }).ball(0.042, fur, [0.21, 0.195, 0.18], { finish: 'china' });
      // 금빛 꽃무늬
      for (const [x, y, s] of [[0, 0.24, 1], [-0.03, 0.31, 0.6], [0.035, 0.32, 0.55]]) {
        const z = 0.152 - (y - 0.24) * 0.36;
        k.ball(0.012 * s, a ? '#c8483f' : GOLD, [x, y, z], { finish: 'metal' });
        around(5, (cx, cy) => k.ball(0.011 * s, a ? '#3b6fb0' : PALE_GOLD, [x + cx * 0.022 * s, y + cy * 0.022 * s, z - 0.004], { finish: a ? 'china' : 'metal' }));
      }
      if (b) {
        // 리본
        k.ring(0.112, 0.021, '#e2435a', [0, 0.435, 0.01], { turn: [Math.PI / 2 - 0.12, 0, 0], finish: 'cloth' });
        for (const x of [-1, 1]) {
          k.ball(0.075, '#e2435a', [x * 0.082, 0.425, 0.155], { finish: 'cloth', scale: [1.12, 0.72, 0.42], turn: [0, 0, x * 0.28] });
          k.ball(0.036, '#b12a42', [x * 0.088, 0.425, 0.178], { finish: 'cloth', scale: [1, 0.55, 0.3], turn: [0, 0, x * 0.28] });
          k.slab([[-0.02, 0], [0.02, 0], [0.035, -0.12], [0.003, -0.1], [-0.03, -0.125]], 0.008, '#d03a50', [x * 0.03, 0.41, 0.17], { turn: [0.1, 0, x * 0.3], finish: 'cloth', bevel: 0.004 });
        }
        k.ball(0.032, '#c5304a', [0, 0.425, 0.18], { finish: 'cloth', scale: [0.9, 1, 0.7] });
      } else {
        // 방울
        k.ring(0.112, 0.016, '#2f8f84', [0, 0.435, 0.01], { turn: [Math.PI / 2 - 0.12, 0, 0], finish: 'cloth' });
        k.ball(0.06, '#f5b92e', [0, 0.385, 0.165], { finish: 'metal' }).ring(0.06, 0.006, '#c98a1a', [0, 0.385, 0.165], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
        k.ball(0.013, INK, [0, 0.362, 0.218]).box([0.007, 0.034, 0.01], INK, [0, 0.345, 0.212], { r: 0.002 }).ring(0.015, 0.005, '#f5b92e', [0, 0.45, 0.145], { finish: 'metal' });
      }
    });
  },
  // 꽃병
  (k, a, b) => {
    table(k, 0.34, 0.36, '#e9dcc0');
    k.group({ at: [0, 0.35, 0] }, () => {
      const profile: [number, number][] = [[0, 0], [0.1, 0], [0.105, 0.02], [0.085, 0.045], [0.14, 0.11], [0.178, 0.2], [0.168, 0.29], [0.105, 0.37], [0.078, 0.42], [0.112, 0.475], [0.1, 0.48], [0.066, 0.43], [0, 0.42]];
      k.lathe(profile, IVORY, [0, 0, 0], { finish: 'china', sides: 48 });
      const radiusAt = (y: number) => {
        const i = profile.findIndex(([, h], n) => n > 3 && h >= y);
        const [[r0, y0], [r1, y1]] = [profile[i - 1], profile[i]];
        return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
      };
      if (b) around(9, (x, z, angle, i) => [0.12, 0.2, 0.28].forEach((y, row) => {
        const r = radiusAt(y) + 0.001;
        const t = angle + row * 0.35;
        k.ball(0.028, ['#2d6fb7', '#2d6fb7', '#2d6fb7'][i % 3], [Math.cos(t) * r, y, Math.sin(t) * r], { finish: 'china', scale: [Math.abs(Math.sin(t)) * 0.75 + 0.25, 1, Math.abs(Math.cos(t)) * 0.75 + 0.25] });
      }));
      else around(12, (x, z) => k.wire([0.05, 0.11, 0.16, 0.2, 0.25, 0.29, 0.33, 0.37].map((y) => [x * (radiusAt(y) - 0.002), y, z * (radiusAt(y) - 0.002)] as V3), 0.013, '#2d6fb7', { finish: 'china' }));
      for (const [r, y] of [[0.108, 0.02], [0.082, 0.412], [0.108, 0.476]]) k.ring(r, 0.008, GOLD, [0, y, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
      const stems: V3[] = [[0, 0.98, 0.02], [-0.2, 0.86, 0.06], [0.2, 0.87, 0.05], [-0.1, 0.83, 0.2], [0.11, 0.82, 0.2], [-0.13, 0.95, -0.12], [0.13, 0.96, -0.12]];
      stems.forEach(([x, y, z], i) => {
        k.wire([[x * 0.1, 0.4, z * 0.1], [x * 0.4, 0.6, z * 0.4], [x, y - 0.06, z]], 0.01, '#4c8a3f');
        const lean: V3 = [z * 1.8, 0, -x * 1.8];
        leaf(k, [x * 0.55, 0.63, z * 0.55 + 0.02], [0.3, i, x > 0 ? -0.9 : 0.9], a ? 0.14 : 0.085, i % 2 ? '#5b9a48' : '#3f7d3c');
        k.group({ at: [x, y - 0.05, z], turn: lean }, () => {
          if (a) {
            // 튤립: 오므린 꽃잎 여섯 장
            const c = ['#f3c33c', '#f08a3c', '#f3c33c'][i % 3];
            k.ball(0.056, c, [0, 0.055, 0], { scale: [1, 1.25, 1] });
            around(6, (px, pz, angle, n) => k.ball(0.052, n % 2 ? c : '#f9dc7a', [px * 0.032, 0.07 + (n % 2) * 0.008, pz * 0.032], { scale: [0.62, 1.5, 0.3], turn: [0, Math.PI / 2 - angle, 0] }));
          } else {
            // 장미: 안쪽부터 겹겹이 말린 꽃잎
            const c = ['#d63a4a', '#c22c40', '#e2566a'][i % 3];
            k.ball(0.042, '#9c1c30', [0, 0.06, 0]);
            for (const [n, r, y, s] of [[3, 0.022, 0.078, 0.04], [5, 0.042, 0.064, 0.05], [6, 0.064, 0.046, 0.056]])
              around(n, (px, pz, angle, j) => {
                const t = angle + n * 0.4;
                k.group({ at: [Math.cos(t) * r, y, Math.sin(t) * r], turn: [0, Math.PI / 2 - t, 0] }, () => k.ball(s, j % 2 ? c : '#e8707c', [0, 0, 0], { scale: [0.95, 0.92, 0.24], turn: [r * 6, 0, 0] }));
              });
            around(5, (px, pz, angle) => k.ball(0.03, '#4c8a3f', [px * 0.04, 0.004, pz * 0.04], { scale: [0.4, 0.2, 1], turn: [0, Math.PI / 2 - angle, 0] }));
          }
        });
      });
    });
  },
  // 책 더미
  (k, a, b) => {
    k.lathe([[0.3, 0], [0.32, 0.03], [0.3, 0.05], [0.24, 0.07]], WALNUT, [0, 0.16, 0], { finish: 'wood', sides: 40 });
    k.tube(0.3, 0.3, 0.04, '#7a5aa0', [0, 0.25, 0], { finish: 'cloth', sides: 40 });
    around(4, (x, z) => k.lathe([[0.02, 0], [0.034, 0.03], [0.022, 0.08], [0.04, 0.17]], WALNUT, [x * 0.21, 0, z * 0.21], { finish: 'wood' }));
    const top = a ? '#2f7d4f' : '#c0392f';
    const books: [number, number, number, number, string][] = [[0.6, 0.12, 0.44, 0.1, '#2f4a7a'], [0.54, 0.09, 0.4, -0.22, '#c79a3a'], [0.5, 0.13, 0.38, 0.16, '#5a3a68'], [0.48, 0.08, 0.35, -0.1, '#3f8a8c'], [0.46, 0.115, 0.34, 0.14, top]];
    let y = 0.272;
    for (const [w, h, d, turn, color] of books) {
      k.group({ at: [0, y, 0], turn: [0, turn, 0] }, () => {
        k.box([w - 0.03, h - 0.03, d - 0.02], '#efe2c0', [0, h / 2, 0.004], { r: 0.004 });
        for (let i = 1; i < 6; i++) k.box([w - 0.026, 0.0025, d - 0.016], '#c6b48a', [0, 0.012 + (i * (h - 0.024)) / 6, 0.004], { r: 0.001 });
        for (const s of [0.008, h - 0.008]) k.box([w, 0.017, d], color, [0, s, 0], { finish: 'cloth', r: 0.006 });
        k.box([0.03, h, d], color, [-w / 2 + 0.01, h / 2, 0], { finish: 'cloth', r: 0.012 });
        // 앞으로 보이는 책등에 금박 띠와 제목
        k.box([w, h, 0.022], color, [0, h / 2, d / 2 - 0.004], { finish: 'cloth', r: 0.01 });
        for (const x of [-0.42, -0.34, 0.34, 0.42]) k.box([0.012, h + 0.004, 0.026], GOLD, [x * w, h / 2, d / 2 - 0.003], { finish: 'metal', r: 0.003 });
        k.box([w * 0.34, h * 0.46, 0.006], '#2a1a20', [0, h / 2, d / 2 + 0.006], { r: 0.002 }).box([w * 0.24, 0.008, 0.004], PALE_GOLD, [0, h * 0.58, d / 2 + 0.01], { finish: 'metal', r: 0.001 }).box([w * 0.16, 0.006, 0.004], PALE_GOLD, [0, h * 0.42, d / 2 + 0.01], { finish: 'metal', r: 0.001 });
        for (const x of [-1, 1]) for (const z of [-1, 1]) k.box([0.05, 0.02, 0.05], GOLD, [x * (w / 2 - 0.025), h - 0.007, z * (d / 2 - 0.025)], { finish: 'metal', r: 0.008 });
      });
      y += h;
    }
    k.slab([[-0.018, 0], [0.018, 0], [0.018, -0.2], [0, -0.17], [-0.018, -0.2]], 0.006, '#f0d35a', [0.11, 0.6, 0.215], { finish: 'cloth', bevel: 0.002 });
    k.ring(0.1, 0.008, GOLD, [0, y + 0.002, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
    if (b) {
      // 사과
      k.lathe([[0, 0.025], [0.05, 0], [0.1, 0.03], [0.128, 0.1], [0.115, 0.17], [0.06, 0.205], [0, 0.175]], '#d8322f', [0, y, 0.02], { finish: 'china', sides: 36 });
      k.wire([[0, y + 0.17, 0.02], [0.005, y + 0.23, 0.02], [0.03, y + 0.27, 0.02]], 0.009, WALNUT);
      leaf(k, [0.07, y + 0.255, 0.02], [0.3, 0, -1.1], 0.062, '#5fae4a');
      k.ball(0.022, '#ffd9c8', [-0.055, y + 0.15, 0.105], { finish: 'china', scale: [0.7, 1.2, 0.4] });
    } else {
      // 둥근 안경
      for (const x of [-0.1, 0.1]) {
        k.ring(0.083, 0.013, INK, [x, y + 0.09, 0.1], { turn: [-0.35, 0, 0], finish: 'china' }).tube(0.078, 0.078, 0.004, '#bfe6f2', [x, y + 0.09, 0.1], { turn: [Math.PI / 2 - 0.35, 0, 0], finish: 'glass' });
        k.wire([[x * 1.8, y + 0.11, 0.09], [x * 1.85, y + 0.09, -0.08], [x * 1.7, y + 0.02, -0.14]], 0.009, INK, { finish: 'china' });
      }
      k.wire([[-0.022, y + 0.1, 0.1], [0, y + 0.118, 0.095], [0.022, y + 0.1, 0.1]], 0.011, INK, { finish: 'china' });
    }
  },
  // 모자걸이
  (k, a, b) => {
    k.lathe([[0.27, 0], [0.28, 0.03], [0.2, 0.06], [0.08, 0.1], [0.045, 0.16]], WALNUT, [0, 0, 0], { finish: 'wood', sides: 36 });
    k.lathe([[0.035, 0], [0.03, 0.2], [0.05, 0.25], [0.03, 0.3], [0.028, 0.62], [0.05, 0.67], [0.036, 0.72], [0.034, 0.86]], OAK, [0, 0.14, 0], { finish: 'wood' });
    k.ring(0.05, 0.01, GOLD, [0, 0.39, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' }).ring(0.05, 0.01, GOLD, [0, 0.81, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
    for (const x of [-1, 1]) k.wire([[0, 0.78, 0.01], [x * 0.17, 0.76, 0.04], [x * 0.27, 0.86, 0.06]], 0.02, OAK, { finish: 'wood' }).ball(0.036, GOLD, [x * 0.275, 0.875, 0.06], { finish: 'metal' });
    k.group({ at: [0, 0.98, 0.02], turn: [0.16, 0, -0.06] }, () => {
      if (a) {
        // 밀짚모자: 돌려 엮은 짚
        for (let i = 0; i < 9; i++) k.ring(0.145 + i * 0.022, 0.0135, i % 2 ? '#e6c36a' : '#f2d88c', [0, 0.012 + Math.sin(i * 0.5) * 0.008, 0], { turn: [Math.PI / 2, 0, 0], finish: 'cloth' });
        for (let i = 0; i < 9; i++) k.ring(Math.max(0.03, 0.146 * Math.sqrt(Math.max(0.04, 1 - (i / 9) ** 2.6))), 0.0145, i % 2 ? '#e6c36a' : '#f2d88c', [0, 0.02 + i * 0.019, 0], { turn: [Math.PI / 2, 0, 0], finish: 'cloth' });
        k.tube(0.1, 0.1, 0.02, '#f2d88c', [0, 0.182, 0], { finish: 'cloth' }).tube(0.168, 0.172, 0.055, '#2f6fae', [0, 0.05, 0], { finish: 'cloth' });
        for (const s of [-1, 1]) k.slab([[0, 0], [0.09, 0.035], [0.075, 0], [0.09, -0.035]], 0.014, '#2f6fae', [0.012 * s, 0.05, 0.178], { turn: [0, 0, s > 0 ? -0.2 : Math.PI + 0.2], finish: 'cloth', bevel: 0.005 });
      } else {
        // 높은 신사 모자
        k.lathe([[0, -0.004], [0.16, -0.004], [0.255, 0.008], [0.292, 0.044], [0.285, 0.05], [0.25, 0.022], [0.16, 0.012], [0, 0.012]], INK, [0, 0, 0], { finish: 'cloth', sides: 44, scale: [1.05, 1, 0.92] });
        k.lathe([[0.16, 0], [0.152, 0.12], [0.158, 0.27], [0.172, 0.34], [0.165, 0.35], [0, 0.352]], INK, [0, 0.008, 0], { finish: 'cloth', sides: 44 });
        k.tube(0.158, 0.164, 0.07, '#b0303c', [0, 0.05, 0], { finish: 'cloth', sides: 44 }).box([0.06, 0.05, 0.016], GOLD, [0.03, 0.05, 0.162], { finish: 'metal' });
        k.wire([[-0.13, 0.05, 0.1], [-0.2, 0.2, 0.09], [-0.17, 0.36, 0.05]], 0.012, '#e8e0d0', { finish: 'cloth' });
        for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.ball(0.045 - i * 0.002, i % 2 ? '#f3ede0' : '#dcd2c0', [-0.155 - Math.sin(i * 0.36) * 0.042 + s * 0.02, 0.09 + i * 0.033, 0.12 - i * 0.007], { scale: [1.05, 0.42, 0.2], turn: [0, 0, s * 0.75], finish: 'cloth' });
      }
    });
    // 목에 걸린 목도리
    const colors = b ? ['#d0713a', '#d0713a'] : ['#c8383c', '#f0e6d0'];
    const strip = (points: V3[]) => {
      const n = points.length - 1;
      for (let i = 0; i < n * 5; i++) {
        const t = i / 5;
        const [p, q] = [points[Math.floor(t)], points[Math.floor(t) + 1]];
        const f = t % 1;
        const at = p.map((v, c) => v + (q[c] - v) * f) as V3;
        k.box([0.135, 0.062, 0.05], colors[Math.floor(i / 2) % 2], at, { finish: 'cloth', r: 0.02, turn: [0, 0, Math.atan2(q[0] - p[0], p[1] - q[1])] });
      }
    };
    k.ring(0.075, 0.042, colors[0], [0, 0.72, 0.02], { turn: [Math.PI / 2 - 0.2, 0, 0], finish: 'cloth', scale: [1.15, 1, 1] });
    strip([[0.08, 0.7, 0.09], [0.12, 0.52, 0.1], [0.13, 0.3, 0.12]]);
    strip([[-0.07, 0.7, 0.1], [-0.1, 0.55, 0.11], [-0.11, 0.42, 0.12]]);
    for (const [x, y] of [[0.13, 0.27], [-0.11, 0.39]]) for (let i = -3; i <= 3; i++) k.tube(0.005, 0.007, 0.07, colors[i % 2 ? 1 : 0], [x + i * 0.019, y - 0.02, 0.12], { finish: 'cloth' });
  },
  // 장식 접시
  (k, a, b) => {
    const rim = b ? '#b83a36' : '#2b5fa8';
    k.lathe([[0.22, 0], [0.24, 0.04], [0.2, 0.07], [0.06, 0.12], [0.045, 0.22], [0.075, 0.27], [0.045, 0.32], [0.08, 0.4], [0.16, 0.42], [0.16, 0.45], [0, 0.45]], WALNUT, [0, 0, 0], { finish: 'wood', sides: 36 });
    for (const x of [-1, 1]) k.wire([[x * 0.1, 0.45, 0.15], [x * 0.13, 0.47, 0.06], [x * 0.14, 0.62, -0.05], [x * 0.06, 0.82, -0.12]], 0.013, GOLD, { finish: 'metal' }).wire([[x * 0.1, 0.45, 0.15], [x * 0.1, 0.5, 0.17], [x * 0.09, 0.52, 0.15]], 0.013, GOLD, { finish: 'metal' });
    k.group({ at: [0, 0.89, 0.03], turn: [-0.2, 0, 0] }, () => {
      k.lathe([[0, -0.022], [0.27, -0.018], [0.33, 0.012], [0.424, 0.042], [0.415, 0.05], [0.32, 0.028], [0.26, 0], [0, 0]], IVORY, [0, 0, 0], { finish: 'china', sides: 64, turn: [Math.PI / 2, 0, 0] });
      k.ring(0.419, 0.009, GOLD, [0, 0, 0.047], { finish: 'metal' }).ring(0.306, 0.008, rim, [0, 0, 0.025], { finish: 'china' });
      k.ring(0.386, 0.014, rim, [0, 0, 0.041], { finish: 'china', scale: [1, 1, 0.5] });
      around(20, (x, y, angle, i) => {
        k.ball(0.022, i % 2 ? rim : GOLD, [x * 0.348, y * 0.348, 0.036], { finish: i % 2 ? 'china' : 'metal', scale: [i % 2 ? 1.3 : 0.7, i % 2 ? 0.6 : 0.7, 0.3], turn: [0, 0, angle] });
      });
      k.picture(`plate${a}${b}`, 0.54, 0.54, pictures.plate(a ? 'bird' : 'fish', rim), [0, 0, 0.006], { round: true, gloss: 0.2 });
    });
  },
  // 갓등
  (k, a, b) => {
    const shade = b ? '#f0893a' : '#3f9d6a';
    const deep = b ? '#b8541c' : '#226a44';
    k.lathe([[0.21, 0], [0.22, 0.03], [0.17, 0.055], [0.06, 0.09], [0.04, 0.16], [0.1, 0.26], [0.115, 0.34], [0.05, 0.44], [0.03, 0.5], [0.05, 0.53], [0.022, 0.56], [0.02, 0.74]], GOLD, [0, 0, 0], { finish: 'metal', sides: 40 });
    around(8, (x, z) => k.wire([[x * 0.09, 0.23, z * 0.09], [x * 0.122, 0.33, z * 0.122], [x * 0.062, 0.43, z * 0.062]], 0.01, PALE_GOLD, { finish: 'metal' }));
    k.ball(0.085, '#fff0b8', [0, 0.82, 0], { finish: 'glow', scale: [1, 1.2, 1] });
    const profile: [number, number][] = a ? [[0.36, 0], [0.365, 0.07], [0.33, 0.19], [0.245, 0.295], [0.13, 0.36], [0.05, 0.38]] : [[0.38, 0], [0.3, 0.12], [0.215, 0.25], [0.13, 0.37], [0.062, 0.46]];
    k.lathe(profile, shade, [0, 0.72, 0], { finish: 'cloth', sides: a ? 48 : 10 });
    k.lathe(profile.map(([r, y]) => [r - 0.012, y] as [number, number]).reverse(), '#ffe3a0', [0, 0.72, 0], { finish: 'glow', sides: a ? 48 : 10 });
    around(10, (x, z) => k.wire(profile.map(([r, y]) => [x * (r + 0.002), 0.72 + y, z * (r + 0.002)] as V3), 0.008, deep, { finish: 'cloth' }));
    const [rim, height] = [profile[0][0], profile[profile.length - 1][1]];
    k.ring(rim, 0.013, GOLD, [0, 0.722, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' }).ring(profile[profile.length - 1][0], 0.012, GOLD, [0, 0.72 + height, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
    k.lathe([[0.03, 0], [0.045, 0.03], [0.015, 0.06], [0.026, 0.085], [0, 0.11]], GOLD, [0, 0.72 + height, 0], { finish: 'metal' });
    around(34, (x, z, _, i) => k.tube(0.005, 0.009, 0.075 + (i % 2) * 0.014, i % 2 ? PALE_GOLD : deep, [x * rim, 0.676, z * rim], { finish: 'cloth', sides: 6 }).ball(0.011, GOLD, [x * rim, 0.63 - (i % 2) * 0.007, z * rim], { finish: 'metal' }));
    k.wire([[0.09, 0.8, 0.06], [0.1, 0.62, 0.09], [0.1, 0.52, 0.095]], 0.005, PALE_GOLD, { finish: 'metal' }).ball(0.018, PALE_GOLD, [0.1, 0.505, 0.095], { finish: 'metal' });
  },
  // 흔들목마
  (k, a, b) => {
    const coat = a ? '#a9afba' : '#a0602f';
    const mane = a ? '#f2efe8' : '#3c2018';
    const saddle = b ? '#2f62b4' : '#cc3636';
    for (const z of [-0.15, 0.15]) {
      k.wire([[-0.55, 0.17, z], [-0.35, 0.055, z], [0, 0.025, z], [0.35, 0.055, z], [0.55, 0.17, z]], 0.028, saddle);
      for (const x of [-0.55, 0.55]) k.ball(0.04, GOLD, [x, 0.17, z], { finish: 'metal' });
      for (const x of [-0.28, 0, 0.28]) k.ball(0.014, GOLD, [x, 0.045, z + Math.sign(z) * 0.026], { finish: 'metal' });
    }
    for (const x of [-0.3, 0.3]) k.box([0.07, 0.03, 0.36], OAK, [x, 0.085, 0], { finish: 'wood' });
    k.ball(0.19, coat, [0, 0.6, 0], { scale: [1.62, 0.92, 0.88], finish: 'wood' });
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        k.wire([[x * 0.18, 0.55, z * 0.1], [x * 0.24, 0.35, z * 0.13], [x * 0.3, 0.13, z * 0.15]], 0.046, coat, { finish: 'wood' });
        k.tube(0.05, 0.06, 0.07, INK, [x * 0.31, 0.115, z * 0.15], { turn: [0, 0, x * 0.2] }).ring(0.05, 0.012, mane, [x * 0.296, 0.16, z * 0.15], { turn: [Math.PI / 2, 0, 0], finish: 'cloth' });
      }
    // 목과 머리는 왼쪽을 본다
    k.wire([[-0.2, 0.62, 0], [-0.31, 0.78, 0], [-0.36, 0.96, 0]], 0.1, coat, { finish: 'wood' });
    k.group({ at: [-0.4, 1, 0], turn: [0, 0, 0.42] }, () => {
      k.ball(0.115, coat, [0.02, 0, 0], { finish: 'wood', scale: [1.05, 0.95, 0.85] }).ball(0.082, coat, [-0.14, -0.012, 0], { finish: 'wood', scale: [1.35, 0.82, 0.84] });
      k.ball(0.058, a ? '#8b919d' : '#7c4520', [-0.225, -0.018, 0], { finish: 'wood', scale: [0.75, 0.95, 1] });
      for (const z of [-1, 1]) {
        k.slab([[-0.032, 0], [0.032, 0], [0, 0.1]], 0.02, coat, [0.05, 0.085, z * 0.055], { finish: 'wood' });
        k.ball(0.022, INK, [-0.05, 0.03, z * 0.09], { finish: 'china' }).ball(0.007, '#fff', [-0.057, 0.038, z * 0.108], { finish: 'glow' });
        k.ball(0.009, INK, [-0.25, 0, z * 0.034]);
        k.wire([[-0.17, 0.05, z * 0.066], [-0.18, -0.02, z * 0.076], [-0.165, -0.07, z * 0.05]], 0.009, saddle, { finish: 'cloth' });
        k.wire([[-0.175, -0.015, z * 0.078], [-0.03, -0.02, z * 0.1], [0.12, -0.03, z * 0.115]], 0.008, saddle, { finish: 'cloth' }).ball(0.016, GOLD, [-0.176, -0.016, z * 0.08], { finish: 'metal' });
      }
    });
    for (let i = 0; i < 9; i++) for (const z of [-0.03, 0.035]) k.ball(0.06, mane, [-0.33 + i * 0.022 + (i < 2 ? -0.05 : 0), 1.12 - i * 0.05, z], { scale: [0.75, 1.05, 0.6], turn: [0, 0, -0.5], finish: 'cloth' });
    k.wire([[0.29, 0.65, 0], [0.42, 0.66, 0], [0.47, 0.5, 0.02], [0.44, 0.34, 0.02]], 0.05, mane, { finish: 'cloth' }).wire([[0.3, 0.66, 0.02], [0.46, 0.62, 0.05], [0.5, 0.42, 0.06]], 0.032, mane, { finish: 'cloth' });
    // 안장과 깔개
    k.ball(0.2, '#f0dfb6', [0.03, 0.605, 0], { scale: [0.98, 0.95, 0.93], finish: 'cloth' });
    k.ball(0.2, saddle, [0.03, 0.635, 0], { scale: [0.78, 0.86, 0.9], finish: 'cloth' });
    k.ball(0.07, saddle, [0.17, 0.81, 0], { scale: [0.5, 0.8, 1.5], finish: 'cloth' }).ball(0.04, GOLD, [-0.11, 0.81, 0], { finish: 'metal' });
    for (const z of [-1, 1]) k.wire([[0.03, 0.62, z * 0.18], [0.02, 0.5, z * 0.205], [0.02, 0.44, z * 0.2]], 0.01, WALNUT).ring(0.034, 0.009, GOLD, [0.02, 0.41, z * 0.2], { finish: 'metal' });
  },
  // 곰 인형
  (k, a, b) => {
    const fur = '#b97a42';
    const soft = '#e9c490';
    k.box([0.62, 0.06, 0.5], OAK, [0, 0.27, 0], { finish: 'wood' }).box([0.54, 0.06, 0.42], '#7a4a8c', [0, 0.325, 0], { finish: 'cloth', r: 0.03 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.lathe([[0.022, 0], [0.034, 0.03], [0.02, 0.1], [0.036, 0.16], [0.03, 0.25]], WALNUT, [x * 0.25, 0, z * 0.19], { finish: 'wood' });
    k.group({ at: [0, 0.35, 0], scale: 1.08 }, () => {
      k.ball(0.2, fur, [0, 0.19, -0.02], { finish: 'cloth', scale: [1, 1.05, 0.9] }).ball(0.14, soft, [0, 0.18, 0.09], { finish: 'cloth', scale: [0.95, 1.1, 0.6] });
      k.ball(0.175, fur, [0, 0.5, 0], { finish: 'cloth', scale: [1.08, 0.95, 0.95] }).ball(0.078, soft, [0, 0.455, 0.145], { finish: 'cloth', scale: [1.1, 0.82, 0.8] });
      k.ball(0.027, INK, [0, 0.483, 0.207], { finish: 'china', scale: [1.3, 0.85, 0.7] }).wire([[-0.03, 0.43, 0.203], [0, 0.418, 0.21], [0, 0.45, 0.212], [0, 0.418, 0.21], [0.03, 0.43, 0.203]], 0.004, INK);
      k.wire([[0, 0.62, 0.105], [0, 0.55, 0.163], [0, 0.505, 0.17]], 0.003, '#7d4c22');
      for (const x of [-1, 1]) {
        k.ball(0.07, fur, [x * 0.142, 0.635, -0.01], { finish: 'cloth', scale: [1, 1, 0.6] }).ball(0.044, soft, [x * 0.142, 0.633, 0.03], { finish: 'cloth', scale: [1, 1, 0.4] });
        k.ball(0.022, INK, [x * 0.068, 0.53, 0.15], { finish: 'china' }).ball(0.007, '#ffffff', [x * 0.068 + 0.007, 0.54, 0.17], { finish: 'glow' });
        k.wire([[x * 0.17, 0.31, 0], [x * 0.225, 0.2, 0.1], [x * 0.1, 0.16, 0.2]], 0.056, fur, { finish: 'cloth' }).ball(0.06, fur, [x * 0.1, 0.16, 0.205], { finish: 'cloth' });
        k.wire([[x * 0.1, 0.07, 0.05], [x * 0.15, 0.06, 0.18], [x * 0.17, 0.06, 0.26]], 0.07, fur, { finish: 'cloth' }).ball(0.078, fur, [x * 0.172, 0.08, 0.285], { finish: 'cloth', scale: [0.95, 1.15, 0.6] }).ball(0.05, soft, [x * 0.174, 0.08, 0.32], { finish: 'cloth', scale: [0.9, 1.1, 0.3] });
      }
      if (b) {
        // 꿀단지
        k.lathe([[0, 0], [0.075, 0], [0.105, 0.05], [0.1, 0.12], [0.07, 0.15], [0.085, 0.17], [0, 0.17]], '#d98f2e', [0, 0.085, 0.235], { finish: 'china' });
        k.lathe([[0.085, -0.03], [0.094, 0], [0.08, 0.02], [0, 0.03]], '#ffc93a', [0, 0.25, 0.235], { finish: 'china' });
        for (const [t, l] of [[-0.6, 0.05], [0.1, 0.08], [0.7, 0.04]]) k.ball(0.018, '#ffc93a', [Math.sin(t) * 0.085, 0.235 - l / 2, 0.235 + Math.cos(t) * 0.085], { finish: 'china', scale: [1, l * 32, 0.7] });
        k.box([0.1, 0.055, 0.01], IVORY, [0, 0.15, 0.338], { r: 0.004 }).ball(0.012, '#d98f2e', [0, 0.15, 0.345]);
      } else {
        const heart = Array.from({ length: 36 }, (_, i) => {
          const t = (i / 36) * TAU;
          return [Math.sin(t) ** 3 * 0.105, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.0066] as [number, number];
        });
        k.slab(heart, 0.05, '#e23a55', [0, 0.18, 0.25], { finish: 'cloth', bevel: 0.022 });
        k.wire([[-0.07, 0.21, 0.3], [-0.03, 0.18, 0.305], [0.03, 0.18, 0.305], [0.07, 0.21, 0.3]], 0.004, '#ffd9df');
      }
      if (a) {
        // 고깔모자
        k.tube(0.004, 0.105, 0.26, '#3f8fd0', [0.02, 0.77, -0.01], { finish: 'cloth', turn: [0, 0, -0.1] }).ball(0.04, '#ffe07a', [0.033, 0.905, -0.01], { finish: 'cloth' });
        around(12, (x, z) => k.ball(0.022, '#ffe07a', [0.007 + x * 0.103, 0.645, z * 0.103 - 0.01], { finish: 'cloth' }));
        for (const [x, y] of [[-0.03, 0.7], [0.045, 0.72], [0.012, 0.79]]) k.ball(0.017, '#ff7a8c', [x, y, 0.09 - (y - 0.66) * 0.36], { scale: [1, 1, 0.5] });
      } else {
        for (const x of [-1, 1]) k.ball(0.075, '#3f8fd0', [x * 0.078, 0.335, 0.165], { finish: 'cloth', scale: [1.1, 0.72, 0.4], turn: [0, 0, x * 0.22] }).ball(0.013, '#fff', [x * 0.095, 0.345, 0.196]).ball(0.011, '#fff', [x * 0.06, 0.32, 0.194]);
        k.ball(0.032, '#2a6aa8', [0, 0.335, 0.183], { finish: 'cloth' });
      }
    });
  },
  // 눈 구슬
  (k, a, b) => {
    const rnd = seeded(7);
    table(k, 0.36, 0.34, '#35507c');
    const base = b ? GOLD : OAK;
    k.lathe([[0, 0], [0.27, 0], [0.28, 0.03], [0.25, 0.06], [0.23, 0.13], [0.255, 0.16], [0.22, 0.18], [0, 0.18]], base, [0, 0.37, 0], { finish: b ? 'metal' : 'wood', sides: 44 });
    around(14, (x, z) => k.ball(0.022, b ? '#fff0c0' : WALNUT, [x * 0.24, 0.465, z * 0.24], { finish: b ? 'metal' : 'wood' }));
    k.box([0.2, 0.06, 0.012], b ? '#7d2f38' : GOLD, [0, 0.462, 0.246], { finish: b ? 'matte' : 'metal', r: 0.01 });
    k.group({ at: [0, 0.79, 0] }, () => {
      k.ball(0.31, '#d5f0fa', [0, 0, 0], { finish: 'glass' });
      k.lathe([[0, -0.17], [0.2, -0.13], [0.262, -0.03], [0.2, 0.015], [0.12, 0.045], [0, 0.05]], '#f5f8ff', [0, -0.13, 0], { sides: 36 });
      const tree = (x: number, z: number, s: number) => {
        k.tube(0.012, 0.016, 0.06, WALNUT, [x, -0.09, z]);
        for (let i = 0; i < 3; i++) k.tube(0.004, (0.072 - i * 0.016) * s, 0.09 * s, '#2f7a50', [x, -0.045 + i * 0.05 * s, z], { sides: 12 }).tube(0.003, (0.05 - i * 0.012) * s, 0.045 * s, '#f5f8ff', [x, -0.018 + i * 0.05 * s, z], { sides: 12 });
      };
      if (a) {
        for (const [y, r] of [[-0.035, 0.095], [0.085, 0.072], [0.18, 0.054]]) k.ball(r, '#fbfdff', [0, y, 0.03]);
        for (const x of [-1, 1]) k.ball(0.008, INK, [x * 0.02, 0.192, 0.079]).wire([[x * 0.06, 0.09, 0.03], [x * 0.12, 0.13, 0.04], [x * 0.16, 0.17, 0.05]], 0.007, WALNUT).wire([[x * 0.12, 0.13, 0.04], [x * 0.155, 0.125, 0.045]], 0.005, WALNUT);
        k.tube(0.001, 0.012, 0.06, '#f0863a', [0, 0.178, 0.108], { turn: [Math.PI / 2, 0, 0] });
        k.ring(0.052, 0.016, '#d63a3a', [0, 0.137, 0.03], { turn: [Math.PI / 2, 0, 0], finish: 'cloth' }).box([0.028, 0.08, 0.014], '#d63a3a', [0.03, 0.095, 0.1], { finish: 'cloth' });
        for (const y of [0.05, 0.085, 0.115]) k.ball(0.008, INK, [0, y, 0.1]);
        k.tube(0.06, 0.06, 0.01, INK, [0, 0.215, 0.03]).tube(0.038, 0.04, 0.055, INK, [0, 0.245, 0.03]).tube(0.041, 0.041, 0.012, '#d63a3a', [0, 0.226, 0.03]);
        tree(-0.17, -0.06, 0.9);
        tree(0.17, -0.08, 1.05);
      } else {
        k.box([0.22, 0.14, 0.17], '#c25a44', [0, -0.03, 0], { r: 0.01 }).slab([[-0.15, 0], [0.15, 0], [0, 0.12]], 0.21, '#4a3352', [0, 0.04, 0]).slab([[-0.155, 0.012], [0.155, 0.012], [0, 0.138]], 0.17, '#f7faff', [0, 0.045, 0]);
        k.box([0.04, 0.09, 0.04], '#8a4438', [0.065, 0.14, -0.02]).box([0.05, 0.018, 0.05], '#f7faff', [0.065, 0.19, -0.02]);
        for (const x of [-0.065, 0.065]) k.box([0.045, 0.05, 0.012], '#ffe28a', [x, -0.015, 0.087], { finish: 'glow', r: 0.004 }).box([0.005, 0.05, 0.016], IVORY, [x, -0.015, 0.089], { r: 0.001 }).box([0.054, 0.01, 0.024], '#f7faff', [x, -0.045, 0.09], { r: 0.003 });
        k.box([0.046, 0.085, 0.014], '#3a6a58', [0, -0.055, 0.087], { r: 0.006 }).ball(0.006, GOLD, [0.013, -0.055, 0.097], { finish: 'metal' });
        for (const [x, y] of [[0.075, 0.23], [0.09, 0.255], [0.082, 0.28]]) k.ball(0.017, '#dfe6f0', [x, y, -0.02]);
        tree(-0.18, 0.03, 0.9);
        tree(0.185, 0.01, 0.75);
      }
      for (let i = 0; i < 46; i++) {
        const [t, p, r] = [rnd() * TAU, rnd() * 1.9 - 0.7, 0.2 + rnd() * 0.08];
        k.ball(0.0065 + rnd() * 0.004, '#ffffff', [Math.cos(t) * Math.cos(p) * r, Math.sin(p) * r, Math.sin(t) * Math.cos(p) * r], { finish: 'glow' });
      }
    });
  },
  // 커다란 체스 말
  (k, a, b) => {
    const body = b ? '#efe3c8' : '#2c2630';
    const edge = b ? '#cdb88c' : '#75688a';
    k.box([0.72, 0.05, 0.72], WALNUT, [0, 0.025, 0], { finish: 'wood' });
    for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) k.box([0.155, 0.012, 0.155], (x + z) % 2 ? '#f0e2c0' : '#7c4a32', [(x - 1.5) * 0.158, 0.054, (z - 1.5) * 0.158], { finish: 'wood', r: 0.003 });
    k.group({ at: [0, 0.06, 0] }, () => {
      k.lathe([[0, 0], [0.26, 0], [0.275, 0.03], [0.265, 0.07], [0.215, 0.1], [0.225, 0.13], [0.16, 0.18], [0.125, 0.25]], body, [0, 0, 0], { finish: 'china', sides: 48 });
      k.ring(0.268, 0.012, edge, [0, 0.05, 0], { turn: [Math.PI / 2, 0, 0], finish: 'china' }).ring(0.222, 0.012, GOLD, [0, 0.115, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
      if (a) {
        // 성탑
        k.lathe([[0.125, 0], [0.115, 0.2], [0.13, 0.42], [0.19, 0.48], [0.2, 0.53], [0.17, 0.56], [0.2, 0.6], [0.2, 0.74], [0.13, 0.74], [0.13, 0.62], [0, 0.62]], body, [0, 0.25, 0], { finish: 'china', sides: 48 });
        around(6, (x, z, angle) => k.box([0.075, 0.1, 0.09], body, [x * 0.166, 1.03, z * 0.166], { finish: 'china', turn: [0, Math.PI / 2 - angle, 0], r: 0.014 }));
        around(24, (x, z, angle, i) => {
          for (let row = 0; row < 5; row++) if ((i + row) % 2) k.box([0.03, 0.05, 0.008], edge, [x * 0.122, 0.33 + row * 0.066, z * 0.122], { finish: 'china', turn: [0, Math.PI / 2 - angle, 0], r: 0.003 });
        });
        k.box([0.045, 0.1, 0.02], INK, [0, 0.52, 0.12], { r: 0.012 }).ring(0.196, 0.012, GOLD, [0, 0.765, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
      } else {
        // 말 머리: 옆모습에 두께를 주고 갈기와 눈을 새긴다
        k.lathe([[0.125, 0], [0.15, 0.03], [0.15, 0.06], [0, 0.07]], body, [0, 0.24, 0], { finish: 'china', sides: 40 });
        k.slab(smooth([[-0.13, 0], [0.15, 0], [0.175, 0.16], [0.15, 0.34], [0.09, 0.47], [0.05, 0.57], [0.005, 0.5], [-0.08, 0.45], [-0.17, 0.35], [-0.255, 0.245], [-0.245, 0.17], [-0.18, 0.15], [-0.1, 0.2], [-0.03, 0.2], [-0.09, 0.1]]), 0.13, body, [0, 0.29, 0], { finish: 'china', bevel: 0.035 });
        for (const z of [-1, 1]) {
          k.ball(0.075, body, [-0.03, 0.59, z * 0.075], { finish: 'china', scale: [1.2, 0.9, 0.5] }).ball(0.022, b ? '#6a4a34' : '#f0c04a', [-0.055, 0.655, z * 0.1], { finish: 'china' }).wire([[-0.09, 0.67, z * 0.1], [-0.055, 0.69, z * 0.105], [-0.02, 0.675, z * 0.1]], 0.009, edge, { finish: 'china' });
          k.ball(0.011, edge, [-0.225, 0.52, z * 0.085], { finish: 'china' }).wire([[-0.235, 0.475, z * 0.08], [-0.17, 0.485, z * 0.1], [-0.13, 0.51, z * 0.1]], 0.006, edge, { finish: 'china' });
          for (let i = 0; i < 7; i++) k.wire([[0.05 + i * 0.012, 0.8 - i * 0.07, z * 0.09], [0.115 + i * 0.008, 0.755 - i * 0.07, z * 0.095], [0.185, 0.76 - i * 0.073, z * 0.05]], 0.013, edge, { finish: 'china' });
          k.slab([[-0.03, 0], [0.035, 0], [0.015, 0.11]], 0.02, body, [0.035, 0.83, z * 0.06], { finish: 'china' });
        }
        for (let i = 0; i < 9; i++) k.ball(0.04, edge, [0.09 + Math.sin(i * 0.32) * 0.1, 0.86 - i * 0.063, 0], { finish: 'china', scale: [0.9, 0.95, 1.3] });
      }
    });
  },
  // 케이크
  (k, a, b) => {
    const rnd = seeded(3);
    k.lathe([[0.2, 0], [0.21, 0.02], [0.08, 0.06], [0.04, 0.12], [0.06, 0.2], [0.035, 0.27], [0.1, 0.32], [0.4, 0.34], [0.42, 0.365], [0.4, 0.36], [0, 0.355]], '#bfe0dc', [0, 0, 0], { finish: 'china', sides: 48 });
    around(20, (x, z) => k.ball(0.022, '#e8f6f4', [x * 0.41, 0.35, z * 0.41], { finish: 'china' }));
    const tiers: [number, number, string][] = b ? [[0.34, 0.2, '#f6c1cc'], [0.24, 0.18, '#fff3e0'], [0.145, 0.16, '#f6c1cc']] : [[0.34, 0.24, '#f6c1cc'], [0.22, 0.22, '#fff3e0']];
    let y = 0.36;
    tiers.forEach(([r, h, color], n) => {
      k.lathe([[0, 0], [r, 0], [r, h - 0.03], [r - 0.025, h], [0, h]], color, [0, y, 0], { sides: 48 });
      const beads = Math.round(r * 62);
      around(beads, (x, z) => k.lathe([[0.024, 0], [0.028, 0.012], [0.016, 0.03], [0, 0.042]], '#ffffff', [x * (r + 0.008), y, z * (r + 0.008)], { sides: 10 }));
      // 흘러내린 초콜릿과 크림 띠
      const drip = n % 2 ? '#e2607c' : '#6b3524';
      k.lathe([[r, -0.036], [r + 0.006, -0.036], [r + 0.009, -0.016], [r - 0.01, 0.008], [0, 0.008]], drip, [0, y + h, 0], { finish: 'china', sides: 48 });
      around(Math.round(r * 42), (x, z) => k.ball(0.019, drip, [x * (r + 0.002), y + h - 0.045 - rnd() * 0.035, z * (r + 0.002)], { finish: 'china', scale: [0.95, 1.8 + rnd(), 0.7] }));
      if (n === 0) around(10, (x, z, angle) => {
        k.wire([-1, -0.5, 0, 0.5, 1].map((t) => [Math.cos(angle + t * 0.31) * (r + 0.004), y + h * 0.36 + t * t * 0.035, Math.sin(angle + t * 0.31) * (r + 0.004)] as V3), 0.007, '#ffffff');
        k.ball(0.012, '#f0b429', [Math.cos(angle + 0.31) * (r + 0.006), y + h * 0.36 + 0.04, Math.sin(angle + 0.31) * (r + 0.006)], { finish: 'metal' });
      });
      for (let i = 0; i < 26; i++) {
        const [t, s] = [rnd() * TAU, Math.sqrt(rnd())];
        const inner = tiers[n + 1]?.[0] ?? 0;
        const d = inner + (r - 0.03 - inner) * s;
        k.box([0.022, 0.007, 0.007], ['#f0b429', '#5ab4e0', '#8ccf5a', '#ffffff'][i % 4], [Math.cos(t) * d, y + h + 0.012, Math.sin(t) * d], { turn: [0, rnd() * 3, 0], r: 0.003 });
      }
      y += h;
    });
    const last = tiers[tiers.length - 1][0];
    if (a) {
      const candle = (x: number, z: number, c: string) => {
        k.tube(0.017, 0.017, 0.16, '#fff8ec', [x, y + 0.085, z]);
        for (let i = 0; i < 4; i++) k.ring(0.017, 0.005, c, [x, y + 0.03 + i * 0.037, z], { turn: [Math.PI / 2 + 0.4, 0, 0] });
        k.tube(0.003, 0.003, 0.03, INK, [x, y + 0.178, z]).ball(0.021, '#ffb52e', [x, y + 0.215, z], { finish: 'glow', scale: [1, 1.8, 1] }).ball(0.011, '#fff6cc', [x, y + 0.206, z + 0.012], { finish: 'glow', scale: [1, 1.6, 1] });
      };
      around(5, (x, z, _, i) => candle(x * last * 0.6, z * last * 0.6, ['#4aa0d8', '#e2607c', '#6abf5a', '#f0b429', '#9a6ad0'][i]));
    } else {
      const berry = (x: number, z: number, h: number, s: number) => {
        k.lathe([[0, 0.1], [0.03, 0.082], [0.052, 0.04], [0.046, 0.01], [0, 0]], '#e0262f', [x, h, z], { finish: 'china', scale: s });
        around(9, (cx, cz, _, i) => k.ball(0.0045 * s, '#ffe28a', [x + cx * 0.047 * s * (i % 2 ? 0.8 : 1), h + (0.032 + (i % 2) * 0.032) * s, z + cz * 0.047 * s * (i % 2 ? 0.8 : 1)]));
        around(5, (cx, cz, angle) => k.ball(0.022 * s, '#4f9e46', [x + cx * 0.022 * s, h + 0.006, z + cz * 0.022 * s], { scale: [1.2, 0.3, 0.6], turn: [0, -angle, 0] }));
      };
      berry(0, 0, y + 0.006, 1.7);
      around(6, (x, z) => berry(x * last * 0.68, z * last * 0.68, y + 0.006, 0.95));
    }
  },
  // 무도회 가면
  (k, a, b) => {
    const plume = b ? ['#7a3fb0', '#a56ad8', '#5a2a8c'] : ['#2f9a62', '#62c98c', '#1f6e46'];
    k.lathe([[0.24, 0], [0.25, 0.03], [0.18, 0.06], [0.05, 0.1], [0.03, 0.18], [0.055, 0.25], [0.026, 0.32], [0.024, 0.52]], WALNUT, [0, 0, 0], { finish: 'wood', sides: 36 });
    k.ring(0.24, 0.01, GOLD, [0, 0.04, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' }).ball(0.04, GOLD, [0, 0.5, 0], { finish: 'metal' });
    k.group({ at: [0, 0.8, 0.02], turn: [-0.12, 0, 0] }, () => {
      // 깃털
      for (let i = -4; i <= 4; i++) {
        const t = i * 0.23;
        const len = 0.5 - Math.abs(i) * 0.035;
        k.group({ at: [Math.sin(t) * 0.2, 0.17 + Math.cos(t) * 0.06, -0.055], turn: [0.1, 0, -t * 1.05] }, () => {
          k.wire([[0, 0, 0], [0.01, len * 0.5, -0.01], [0.03, len, 0.02]], 0.006, '#f3e6c4');
          for (let j = 0; j < 11; j++) for (const s of [-1, 1]) k.ball(0.05, plume[(Math.abs(i) + (j % 2)) % 3], [0.012 + s * 0.024, 0.07 + j * (len / 12), 0], { finish: 'cloth', scale: [0.95 - j * 0.03, 0.42, 0.14], turn: [0, 0, s * 0.75] });
          k.ball(0.036, GOLD, [0.028, len * 0.92, 0.02], { finish: 'metal', scale: [0.8, 1.15, 0.25] }).ball(0.02, '#2a6ab0', [0.028, len * 0.92, 0.031], { finish: 'china', scale: [0.8, 1.15, 0.25] });
        });
      }
      // 얼굴
      k.ball(0.27, '#f7efe0', [0, -0.03, -0.06], { finish: 'china', scale: [0.93, 1.12, 0.56] });
      const z = (x: number, y: number) => -0.06 + 0.151 * Math.sqrt(Math.max(0.05, 1 - (x / 0.251) ** 2 - ((y + 0.03) / 0.302) ** 2));
      for (const x of [-1, 1]) {
        k.ball(0.062, INK, [x * 0.097, 0.03, z(0.097, 0.03) - 0.006], { scale: [1, a ? 0.55 : 0.5, 0.22], turn: [0, x * 0.35, x * (a ? -0.35 : 0.22)] });
        const lid = a ? [[0.165, 0], [0.1, 0.075], [0.035, 0.085]] : [[0.17, 0.03], [0.1, 0.085], [0.03, 0.05]];
        k.wire(lid.map(([px, py]) => [x * px, py, z(px, py) + 0.008] as V3), 0.013, GOLD, { finish: 'metal' });
        k.wire([[0.175, 0.1], [0.11, a ? 0.135 : 0.15], [0.04, a ? 0.17 : 0.115]].map(([px, py]) => [x * px, py, z(px, py) + 0.004] as V3), 0.011, INK);
        k.ball(0.04, a ? '#9ec3e0' : '#f0a0a0', [x * 0.145, -0.075, z(0.145, -0.075) - 0.008], { finish: 'china', scale: [1, 0.75, 0.3] });
        if (a) k.lathe([[0, 0], [0.018, 0.012], [0.02, 0.026], [0, 0.066]], '#4aa8e8', [x * 0.105, -0.1, z(0.105, -0.07) + 0.004], { finish: 'china' });
        for (let i = 0; i < 5; i++) k.ball(0.011, i % 2 ? '#c8344a' : GOLD, [x * (0.215 - i * 0.004), 0.11 - i * 0.062, z(0.205, 0.08 - i * 0.05)], { finish: 'metal' });
      }
      k.wire([[0, 0.08, z(0, 0.08)], [0, 0, z(0, 0) + 0.024], [0, -0.05, z(0, -0.05) + 0.04]], 0.021, '#f7efe0', { finish: 'china' }).ball(0.031, '#f7efe0', [0, -0.055, z(0, -0.05) + 0.026], { finish: 'china' });
      const curve = a ? [[-0.1, -0.225], [-0.055, -0.17], [0, -0.152], [0.055, -0.17], [0.1, -0.225]] : [[-0.115, -0.13], [-0.065, -0.185], [0, -0.206], [0.065, -0.185], [0.115, -0.13]];
      k.wire(curve.map(([x, y]) => [x, y, z(x, y) + 0.004] as V3), 0.025, '#c8344a', { finish: 'china' }).wire(curve.map(([x, y]) => [x * 0.86, y, z(x, y) + 0.026] as V3), 0.007, INK);
      k.ball(0.036, b ? '#5ad0a0' : '#d84a6a', [0, 0.18, z(0, 0.18) + 0.014], { finish: 'china', scale: [0.85, 1.25, 0.6] }).ring(0.036, 0.008, GOLD, [0, 0.18, z(0, 0.18) + 0.012], { finish: 'metal', scale: [0.9, 1.3, 1] });
      for (let i = -5; i <= 5; i++) k.ball(0.015, GOLD, [i * 0.036, 0.225 - i * i * 0.0035, z(i * 0.036, 0.215 - i * i * 0.0035) + 0.006], { finish: 'metal' });
    });
  },
  // 여행 가방
  (k, a, b) => {
    const hide = '#a4623a';
    k.box([0.9, 0.1, 0.42], OAK, [0, 0.05, 0], { finish: 'wood' }).box([0.94, 0.03, 0.46], WALNUT, [0, 0.105, 0], { finish: 'wood' });
    k.group({ at: [0, 0.12, 0], turn: [-0.06, 0, 0] }, () => {
      k.box([0.86, 0.62, 0.3], hide, [0, 0.31, 0], { finish: 'cloth', r: 0.055 });
      k.box([0.875, 0.635, 0.03], '#7c4526', [0, 0.31, 0.03], { finish: 'cloth', r: 0.02 }).box([0.868, 0.628, 0.008], GOLD, [0, 0.31, 0.05], { finish: 'metal', r: 0.003 });
      for (const x of [-1, 1])
        for (const y of [0.03, 0.59])
          for (const z of [-0.12, 0.12]) k.ball(0.075, '#6b3a20', [x * 0.395, y + (y < 0.3 ? 0.03 : -0.03), z], { finish: 'cloth', scale: [0.75, 0.85, 0.8] }).ball(0.011, GOLD, [x * 0.4, y + (y < 0.3 ? 0.045 : -0.045), z + Math.sign(z) * 0.06], { finish: 'metal' });
      for (const x of b ? [-0.22, 0.22] : [0]) {
        k.box([0.075, 0.645, 0.325], '#5c2f1c', [x, 0.31, 0], { finish: 'cloth', r: 0.02 });
        k.box([0.11, 0.085, 0.02], GOLD, [x, 0.46, 0.166], { finish: 'metal', r: 0.012 }).box([0.066, 0.045, 0.022], '#5c2f1c', [x, 0.46, 0.168], { r: 0.004 }).box([0.012, 0.06, 0.014], PALE_GOLD, [x, 0.46, 0.182], { finish: 'metal' });
        for (const y of [0.36, 0.31, 0.26]) k.ball(0.007, INK, [x, y, 0.163]);
      }
      for (let i = 0; i < 30; i++) for (const y of [0.052, 0.568]) k.box([0.014, 0.004, 0.004], '#e8c48c', [-0.38 + i * 0.0262, y, 0.151], { r: 0.001 });
      k.wire([[-0.12, 0.62, 0], [-0.1, 0.71, 0], [0.1, 0.71, 0], [0.12, 0.62, 0]], 0.024, '#5c2f1c', { finish: 'cloth' });
      for (const x of [-0.12, 0.12]) k.ring(0.026, 0.009, GOLD, [x, 0.635, 0], { finish: 'metal' });
      // 딱지. 큰 것이 구별점이고, 나머지는 어느 가방에나 있다.
      const x = b ? 0 : -0.24;
      k.tube(0.128, 0.128, 0.008, '#26386e', [x, 0.29, 0.154], { turn: [Math.PI / 2, 0, 0], sides: 40 }).ring(0.128, 0.008, IVORY, [x, 0.29, 0.156]);
      if (a) {
        const arc = (r: number, cx: number, from: number, to: number) => Array.from({ length: 18 }, (_, i) => [cx + Math.cos(from + ((to - from) * i) / 17) * r, Math.sin(from + ((to - from) * i) / 17) * r] as [number, number]);
        k.slab([...arc(0.092, 0, 0.9, TAU - 0.9), ...arc(0.076, 0.046, -1.25, 1.25 - TAU).slice(1, -1)], 0.008, '#ffd84a', [x - 0.012, 0.29, 0.162], { bevel: 0.003, turn: [0, 0, 0.35] });
      } else {
        k.slab(Array.from({ length: 10 }, (_, i) => [Math.sin((i * Math.PI) / 5) * (i % 2 ? 0.043 : 0.098), Math.cos((i * Math.PI) / 5) * (i % 2 ? 0.043 : 0.098)] as [number, number]), 0.008, '#ffd84a', [x, 0.29, 0.162], { bevel: 0.003 });
      }
      k.box([0.15, 0.09, 0.006], '#d8e6d0', [b ? 0.34 : 0.25, 0.18, 0.153], { turn: [0, 0, 0.18], r: 0.002, scale: b ? 0.75 : 1 }).box([0.11, 0.012, 0.004], '#b8403a', [b ? 0.34 : 0.245, 0.195, 0.157], { turn: [0, 0, 0.18], r: 0.001, scale: b ? 0.75 : 1 });
      k.tube(0.045, 0.045, 0.006, '#e8a23a', [b ? -0.33 : 0.27, b ? 0.33 : 0.5, 0.153], { turn: [Math.PI / 2, 0, 0] });
    });
  },
  // 버섯 화분
  (k, a, b) => {
    const cap = a ? '#3a74c8' : '#d83a32';
    const deep = a ? '#28569a' : '#a82824';
    k.lathe([[0, 0], [0.24, 0], [0.26, 0.03], [0.24, 0.07], [0.33, 0.27], [0.365, 0.29], [0.37, 0.35], [0.34, 0.365], [0.31, 0.34], [0, 0.34]], '#c97a4c', [0, 0, 0], { sides: 48 });
    around(16, (x, z) => k.ball(0.022, '#eab27e', [x * 0.366, 0.32, z * 0.366]));
    around(10, (x, z, angle) => k.wire([-1, 0, 1].map((t) => [Math.cos(angle + t * 0.3) * 0.297, 0.2 - (t ? 0 : 0.055), Math.sin(angle + t * 0.3) * 0.297] as V3), 0.009, '#f2d8b0'));
    const rnd = seeded(12);
    for (let i = 0; i < 60; i++) {
      const [t, r] = [rnd() * TAU, Math.sqrt(rnd()) * 0.3];
      k.ball(0.035 + rnd() * 0.03, ['#5f9a3c', '#4a8232', '#7ab04c'][i % 3], [Math.cos(t) * r, 0.345, Math.sin(t) * r], { finish: 'cloth', scale: [1, 0.6, 1] });
    }
    const mushroom = (x: number, z: number, h: number, r: number, lean: number) => {
      k.group({ at: [x, 0.34, z], turn: [0, 0, lean] }, () => {
        k.lathe([[0.06, 0], [0.07, 0.03], [0.045, h * 0.45], [0.04, h * 0.9], [0, h]], '#f6ead0', [0, 0, 0], { scale: [r * 4.6, 1, r * 4.6] });
        k.lathe([[0.04, 0.02], [0.085, -0.028], [0.078, -0.034], [0.04, 0]], '#efe0c0', [0, h * 0.68, 0], { scale: [r * 4.4, 1, r * 4.4] });
        k.lathe([[0, 0.012], [r * 0.2, 0.012], [r * 0.98, 0]], '#f3dcb8', [0, h - 0.02, 0]);
        around(26, (cx, cz, angle) => k.box([r * 0.74, 0.014, 0.004], '#d8b890', [cx * r * 0.58, h - 0.022, cz * r * 0.58], { turn: [0, -angle, 0], r: 0.001 }));
        k.lathe([[r * 0.97, -0.02], [r, 0.005], [r * 0.94, r * 0.32], [r * 0.7, r * 0.66], [r * 0.36, r * 0.86], [0, r * 0.92]], cap, [0, h, 0], { finish: 'china', sides: 44 });
        k.ring(r * 0.985, 0.009, deep, [0, h - 0.008, 0], { turn: [Math.PI / 2, 0, 0], finish: 'china' });
        const spots: [number, number, number][] = [[0, 1.5, 0.2], [0.5, 0.75, 0.17], [1.7, 0.7, 0.2], [2.9, 0.8, 0.16], [4.1, 0.7, 0.19], [5.3, 0.85, 0.15], [1.1, 0.25, 0.12], [2.3, 0.28, 0.13], [0, 0.3, 0.11], [3.5, 0.25, 0.12], [4.7, 0.28, 0.12]];
        for (const [t, up, s] of spots) k.ball(r * s, '#fff8ea', [Math.cos(t) * Math.cos(up) * r * 0.975, h + Math.sin(up) * r * 0.9, Math.sin(t) * Math.cos(up) * r * 0.975], { scale: [1, 0.55, 1], turn: [Math.sin(t) * (1.57 - up), 0, -Math.cos(t) * (1.57 - up)] });
      });
    };
    mushroom(-0.06, -0.06, 0.48, 0.25, 0.04);
    mushroom(0.18, 0.13, 0.24, 0.155, -0.16);
    if (b) mushroom(-0.2, 0.17, 0.15, 0.115, 0.2);
    // 고사리와 달팽이
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) leaf(k, [0.24 * s + i * 0.014 * s, 0.38 + i * 0.026, -0.16], [0, 0, i % 2 ? 1 : -1], 0.035, '#3f8a48');
    k.ball(0.028, '#c08a50', [0.02, 0.385, 0.25], { scale: [1, 1, 0.7] }).ring(0.016, 0.005, '#7a4c28', [0.02, 0.387, 0.272]).wire([[-0.035, 0.365, 0.25], [0.02, 0.36, 0.255], [0.06, 0.378, 0.255]], 0.011, '#ead0a0');
  },
];
