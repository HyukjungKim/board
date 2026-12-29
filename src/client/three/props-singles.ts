import { seeded, smooth, type Kit } from './kit';

/** 하나씩만 있는 가구. 순서는 shared/furniture.ts의 KINDS와 같다. */
const GOLD = '#d9a441';
const PALE_GOLD = '#f0cb7a';
const OAK = '#8a5530';
const WALNUT = '#573222';
const IVORY = '#f3e8cd';
const INK = '#1d1820';
const IRON = '#3a3742';
const TAU = Math.PI * 2;
const FLAT: [number, number, number] = [Math.PI / 2, 0, 0];
type V3 = [number, number, number];
const around = (n: number, draw: (x: number, z: number, angle: number, i: number) => void) => {
  for (let i = 0; i < n; i++) draw(Math.cos((i / n) * TAU), Math.sin((i / n) * TAU), (i / n) * TAU, i);
};

export const SINGLES: ((k: Kit) => void)[] = [
  // 태엽 로봇
  (k) => {
    const tin = '#5fa7b0';
    const red = '#cf4636';
    for (const x of [-1, 1]) {
      k.box([0.19, 0.1, 0.28], red, [x * 0.13, 0.05, 0.03], { finish: 'china', r: 0.04 }).box([0.15, 0.03, 0.05], PALE_GOLD, [x * 0.13, 0.045, 0.165], { finish: 'metal' });
      for (let i = 0; i < 4; i++) k.ring(0.05, 0.016, IRON, [x * 0.13, 0.12 + i * 0.032, 0], { turn: FLAT, finish: 'metal' });
      k.ball(0.068, GOLD, [x * 0.29, 0.66, 0], { finish: 'metal' });
      for (let i = 0; i < 6; i++) k.ring(0.042, 0.017, IRON, [x * (0.32 + i * 0.012), 0.61 - i * 0.036, i * 0.012], { turn: [Math.PI / 2 + 0.2, x * 0.3, 0], finish: 'metal' });
      k.tube(0.058, 0.05, 0.09, red, [x * 0.4, 0.38, 0.09], { finish: 'china', turn: [-0.4, 0, x * 0.2] });
      k.ring(0.05, 0.02, GOLD, [x * 0.41, 0.31, 0.12], { finish: 'metal', arc: Math.PI * 1.45, turn: [0, 0.3 * x, -0.65] });
      k.tube(0.062, 0.062, 0.03, INK, [x * 0.092, 0.945, 0.168], { turn: FLAT }).tube(0.048, 0.048, 0.034, '#ffe27a', [x * 0.092, 0.945, 0.172], { turn: FLAT, finish: 'glow' }).ring(0.062, 0.012, GOLD, [x * 0.092, 0.945, 0.182], { finish: 'metal' });
      k.tube(0.04, 0.04, 0.05, GOLD, [x * 0.215, 0.93, 0], { turn: [0, 0, Math.PI / 2], finish: 'metal' }).ball(0.03, red, [x * 0.25, 0.93, 0], { finish: 'china' });
    }
    k.box([0.46, 0.46, 0.32], tin, [0, 0.48, 0], { finish: 'china', r: 0.045 }).box([0.48, 0.035, 0.34], GOLD, [0, 0.27, 0], { finish: 'metal' }).box([0.48, 0.035, 0.34], GOLD, [0, 0.69, 0], { finish: 'metal' });
    for (const x of [-1, 1]) for (const y of [0.31, 0.65]) k.ball(0.015, PALE_GOLD, [x * 0.2, y, 0.162], { finish: 'metal' });
    // 가슴의 계기판
    k.box([0.3, 0.26, 0.02], IVORY, [0, 0.49, 0.162], { r: 0.012 }).ring(0.062, 0.009, GOLD, [-0.07, 0.53, 0.177], { finish: 'metal' }).tube(0.06, 0.06, 0.006, '#fff8e4', [-0.07, 0.53, 0.175], { turn: FLAT });
    around(9, (x, y) => k.box([0.004, 0.012, 0.004], INK, [-0.07 + x * 0.048, 0.53 + y * 0.048, 0.18], { r: 0.001 }));
    k.box([0.006, 0.052, 0.005], red, [-0.058, 0.55, 0.182], { turn: [0, 0, -0.5], r: 0.001 });
    [['#e0463a', 0.565], ['#f3b32e', 0.525], ['#5bbf5a', 0.485]].forEach(([c, y]) => k.ball(0.018, c as string, [0.055, y as number, 0.177], { finish: 'glow' }).ball(0.018, c as string, [0.105, y as number, 0.177], { finish: 'china' }));
    for (let i = 0; i < 6; i++) k.box([0.016, 0.045, 0.008], IRON, [-0.1 + i * 0.04, 0.415, 0.176], { r: 0.003 });
    for (let i = 0; i < 2; i++) k.ring(0.075, 0.02, IRON, [0, 0.72 + i * 0.035, 0], { turn: FLAT, finish: 'metal' });
    k.box([0.4, 0.28, 0.3], tin, [0, 0.92, 0], { finish: 'china', r: 0.06 }).box([0.42, 0.03, 0.32], GOLD, [0, 1.05, 0], { finish: 'metal' });
    k.box([0.2, 0.06, 0.02], INK, [0, 0.845, 0.152], { r: 0.01 });
    for (let i = 0; i < 6; i++) k.box([0.022, 0.044, 0.014], PALE_GOLD, [-0.077 + i * 0.031, 0.845, 0.16], { finish: 'metal', r: 0.004 });
    k.lathe([[0.075, 0], [0.06, 0.045], [0.022, 0.065], [0.012, 0.14]], GOLD, [0, 1.06, 0], { finish: 'metal' }).ball(0.036, '#ff5a45', [0, 1.225, 0], { finish: 'glow' }).ring(0.052, 0.007, GOLD, [0, 1.225, 0], { finish: 'metal' });
    // 등의 태엽 열쇠
    k.tube(0.018, 0.018, 0.14, GOLD, [0.12, 0.55, -0.21], { turn: FLAT, finish: 'metal' });
    for (const s of [-1, 1]) k.ring(0.06, 0.018, GOLD, [0.12 + s * 0.068, 0.55, -0.28], { finish: 'metal' });
  },
  // 보물 상자
  (k) => {
    const rnd = seeded(4);
    for (let i = 0; i < 5; i++) k.box([0.88, 0.078, 0.54], i % 2 ? OAK : '#7a4826', [0, 0.075 + i * 0.079, 0], { finish: 'wood', r: 0.01 });
    k.box([0.8, 0.03, 0.46], INK, [0, 0.44, 0]);
    for (const x of [-0.4, 0, 0.4]) {
      k.box([0.075, 0.42, 0.57], GOLD, [x, 0.235, 0], { finish: 'metal', r: 0.01 });
      for (const y of [0.09, 0.2, 0.31, 0.41]) k.ball(0.016, PALE_GOLD, [x, y, 0.286], { finish: 'metal' });
    }
    k.box([0.92, 0.05, 0.58], GOLD, [0, 0.05, 0], { finish: 'metal', r: 0.012 });
    for (const x of [-1, 1]) k.ring(0.06, 0.014, IRON, [x * 0.47, 0.24, 0], { turn: [0, Math.PI / 2, 0], finish: 'metal' }).ball(0.05, GOLD, [x * 0.38, 0.02, 0.22], { finish: 'metal' });
    k.box([0.17, 0.2, 0.05], GOLD, [0, 0.35, 0.285], { finish: 'metal', r: 0.02 }).tube(0.024, 0.024, 0.02, INK, [0, 0.365, 0.306], { turn: FLAT }).box([0.02, 0.06, 0.02], INK, [0, 0.325, 0.306], { r: 0.004 });
    // 젖혀진 뚜껑
    k.group({ at: [0, 0.46, -0.27], turn: [-1.05, 0, 0] }, () => {
      for (let i = 0; i < 9; i++) {
        const t = (i / 8) * Math.PI;
        k.box([0.88, 0.05, 0.115], i % 2 ? OAK : '#7a4826', [0, Math.sin(t) * 0.21 + 0.03, 0.27 - Math.cos(t) * 0.26], { finish: 'wood', turn: [t - Math.PI / 2, 0, 0], r: 0.01 });
        for (const x of [-0.4, 0, 0.4]) k.box([0.075, 0.062, 0.12], GOLD, [x, Math.sin(t) * 0.215 + 0.03, 0.27 - Math.cos(t) * 0.265], { finish: 'metal', turn: [t - Math.PI / 2, 0, 0], r: 0.006 });
      }
      for (const x of [-0.42, 0.42]) k.slab([[-0.26, 0], [0.26, 0], [0.24, 0.1], [0.14, 0.2], [0, 0.225], [-0.14, 0.2], [-0.24, 0.1]], 0.03, OAK, [x, 0.03, 0.27], { turn: [0, Math.PI / 2, 0], finish: 'wood' });
    });
    // 넘치는 금화와 보석
    for (let i = 0; i < 130; i++) {
      const [x, z] = [(rnd() - 0.5) * 0.74, (rnd() - 0.5) * 0.42];
      const h = 0.45 + 0.15 * Math.cos(x * 3.4) * Math.cos(z * 4.6) * (0.7 + rnd() * 0.4);
      k.tube(0.036, 0.036, 0.011, i % 3 ? '#f5c13a' : '#ffdf7a', [x, h, z], { finish: 'metal', turn: [(rnd() - 0.5) * 1.5, 0, (rnd() - 0.5) * 1.5], sides: 14 });
    }
    for (const [x, y, z, c, s] of [[-0.2, 0.62, 0.1, '#e0304a', 0.055], [0.16, 0.61, 0.13, '#3a8ee0', 0.05], [0.02, 0.63, -0.03, '#3fbf74', 0.06], [0.28, 0.55, 0, '#b45ae0', 0.042]] as [number, number, number, string, number][])
      k.lathe([[0, 0], [s, s * 0.8], [s * 0.72, s * 1.25], [0, s * 1.3]], c, [x, y - s * 0.5, z], { finish: 'china', sides: 8, turn: [0.35, x * 4, 0.2] });
    k.wire([[-0.3, 0.52, 0.2], [-0.24, 0.49, 0.29], [-0.18, 0.4, 0.325], [-0.12, 0.47, 0.3], [-0.06, 0.55, 0.2]], 0.004, PALE_GOLD);
    for (let i = 0; i < 13; i++) k.ball(0.017, '#fbf3ea', [-0.3 + i * 0.02, 0.52 - Math.sin((i / 12) * Math.PI) * 0.11 + i * 0.002, 0.21 + Math.sin((i / 12) * Math.PI) * 0.115], { finish: 'china' });
    for (const [x, z] of [[0.3, 0.36], [0.22, 0.42], [-0.34, 0.39]]) k.tube(0.036, 0.036, 0.011, '#f5c13a', [x, 0.008, z], { finish: 'metal' });
  },
  // 타자기
  (k) => {
    const body = '#2c5a52';
    k.box([0.86, 0.05, 0.62], OAK, [0, 0.4, 0], { finish: 'wood' });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.lathe([[0.02, 0], [0.032, 0.04], [0.02, 0.12], [0.038, 0.24], [0.03, 0.38]], WALNUT, [x * 0.36, 0, z * 0.24], { finish: 'wood' });
    k.box([0.7, 0.06, 0.54], body, [0, 0.455, 0], { finish: 'china', r: 0.025 });
    k.slab([[-0.27, 0], [0.27, 0], [0.27, 0.045], [0.02, 0.17], [-0.05, 0.26], [-0.24, 0.28], [-0.27, 0.24]], 0.62, body, [0, 0.47, 0], { turn: [0, -Math.PI / 2, 0], finish: 'china', bevel: 0.02 });
    // 자판
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 10; i++) {
        const [x, y, z] = [(i - 4.5) * 0.057 + (row % 2) * 0.022 - 0.01, 0.652 - row * 0.03, 0.085 + row * 0.056] as V3;
        k.tube(0.006, 0.006, 0.05, IRON, [x, y - 0.02, z], { sides: 6 }).tube(0.0225, 0.0225, 0.01, PALE_GOLD, [x, y + 0.012, z], { finish: 'metal', turn: [0.3, 0, 0], sides: 16 }).tube(0.018, 0.018, 0.012, i % 9 ? IVORY : '#c8453a', [x, y + 0.0145, z], { turn: [0.3, 0, 0], sides: 16 });
        if (i % 9) k.box([0.009, 0.003, 0.012], INK, [x, y + 0.022, z + 0.003], { turn: [0.3, 0, 0], r: 0.001 });
      }
    k.box([0.32, 0.018, 0.03], INK, [0, 0.492, 0.32], { finish: 'china', r: 0.008 });
    // 부채꼴 활자대
    for (let i = -8; i <= 8; i++) k.wire([[Math.sin(i * 0.13) * 0.19, 0.715 + Math.cos(i * 0.13) * 0.045, 0.02], [Math.sin(i * 0.11) * 0.09, 0.78, -0.07]], 0.0045, '#cfd6de', { finish: 'metal' });
    k.box([0.3, 0.05, 0.01], GOLD, [0, 0.7, 0.045], { finish: 'metal', turn: [-0.9, 0, 0] });
    // 원통과 종이
    k.tube(0.052, 0.052, 0.7, INK, [0, 0.82, -0.14], { turn: [0, 0, Math.PI / 2], sides: 28 });
    for (const x of [-1, 1]) {
      k.tube(0.062, 0.062, 0.05, INK, [x * 0.4, 0.82, -0.14], { turn: [0, 0, Math.PI / 2] }).tube(0.064, 0.064, 0.012, GOLD, [x * 0.375, 0.82, -0.14], { turn: [0, 0, Math.PI / 2], finish: 'metal' });
      k.tube(0.095, 0.095, 0.035, INK, [x * 0.19, 0.785, -0.02], { sides: 30 }).tube(0.06, 0.06, 0.04, GOLD, [x * 0.19, 0.787, -0.02], { finish: 'metal' }).tube(0.02, 0.02, 0.05, INK, [x * 0.19, 0.79, -0.02]);
    }
    k.wire([[-0.4, 0.84, -0.12], [-0.46, 0.89, -0.06], [-0.48, 0.9, 0.03]], 0.012, '#dfe5ea', { finish: 'metal' }).ball(0.022, INK, [-0.48, 0.9, 0.04]);
    k.box([0.44, 0.4, 0.008], '#fdf6e4', [0, 1.02, -0.2], { turn: [-0.18, 0, 0], r: 0.002 });
    const rnd = seeded(2);
    for (let i = 0; i < 9; i++) {
      const w = i === 8 ? 0.12 : 0.24 + rnd() * 0.1;
      k.box([w, 0.009, 0.003], '#5a4a58', [-0.17 + w / 2, 1.17 - i * 0.034, -0.222 + i * 0.0061], { turn: [-0.18, 0, 0], r: 0.001 });
    }
    k.box([0.5, 0.014, 0.014], '#dfe5ea', [0, 0.885, -0.105], { finish: 'metal' });
  },
  // 하프
  (k) => {
    k.box([0.66, 0.07, 0.34], WALNUT, [0, 0.035, 0], { finish: 'wood' }).box([0.54, 0.07, 0.27], GOLD, [0, 0.1, 0], { finish: 'metal', r: 0.02 });
    // 기둥, 울림통, 굽은 목
    k.lathe([[0.055, 0], [0.06, 0.04], [0.035, 0.08], [0.032, 0.9], [0.055, 0.95], [0.06, 1.02], [0.03, 1.06]], GOLD, [-0.27, 0.13, 0], { finish: 'metal' });
    for (let i = 0; i < 20; i++) k.ball(0.013, PALE_GOLD, [-0.27 + Math.cos(i * 0.9) * 0.035, 0.24 + i * 0.038, Math.sin(i * 0.9) * 0.035], { finish: 'metal' });
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      k.box([0.075, 0.09, 0.27 - t * 0.17], i % 2 ? '#a0622e' : '#8f5426', [-0.1 + t * 0.44, 0.17 + t * 0.75, 0], { finish: 'wood', turn: [0, 0, -0.53], r: 0.02 });
    }
    k.wire([[0.35, 0.94, 0], [0.31, 1.08, 0], [0.16, 1.07, 0], [0.02, 0.99, 0], [-0.12, 1.05, 0], [-0.24, 1.2, 0]], 0.04, GOLD, { finish: 'metal' });
    // 소용돌이 머리 장식
    k.wire(Array.from({ length: 12 }, (_, i) => [-0.29 + Math.cos(1 + i * 0.6) * (0.095 - i * 0.0072), 1.235 + Math.sin(1 + i * 0.6) * (0.095 - i * 0.0072), 0] as V3), 0.021, PALE_GOLD, { finish: 'metal' });
    k.ball(0.022, '#d8344a', [-0.29, 1.235, 0.015], { finish: 'china' });
    for (let i = 0; i < 15; i++) {
      const t = i / 14;
      const top = 1.0 + Math.cos(t * 5.2 + 0.4) * 0.045 + (t < 0.15 ? 0.05 : 0);
      const x = -0.2 + t * 0.49;
      const foot = 0.23 + t * 0.7;
      k.wire([[x, top, 0.022], [x + 0.012, (top + foot) / 2, 0.012], [x + 0.02, Math.min(foot, top - 0.04), 0]], 0.0035, i % 7 === 0 ? '#d83a3a' : i % 7 === 3 ? '#3a5fc0' : '#fff6dc', { finish: 'metal' });
      k.ball(0.011, PALE_GOLD, [x, top + 0.012, 0.035], { finish: 'metal' });
    }
    for (const [x, y, s] of [[0.04, 0.35, 1], [0.15, 0.55, 0.85], [0.25, 0.73, 0.7]]) around(5, (cx, cy) => k.ball(0.017 * s, '#e9c25a', [x + cx * 0.026 * s, y + cy * 0.026 * s, 0.13 - (y - 0.3) * 0.1], { finish: 'metal' }));
    for (const x of [-0.22, 0.22]) k.ball(0.045, GOLD, [x, 0.06, 0.16], { finish: 'metal', scale: [1.2, 0.8, 1] });
  },
  // 술통
  (k) => {
    for (const x of [-0.3, 0.3]) k.slab([[-0.34, 0], [0.34, 0], [0.34, 0.1], [0.2, 0.19], [0, 0.12], [-0.2, 0.19], [-0.34, 0.1]], 0.09, WALNUT, [0, 0, x * 0.72], { finish: 'wood' });
    k.group({ at: [0, 0.52, 0], turn: FLAT }, () => {
      const profile = (t: number) => 0.39 - 0.075 * (t * 2 - 1) ** 2;
      const n = 22;
      around(n, (x, z, angle, i) => {
        for (let j = 0; j < 6; j++) {
          const [t0, t1] = [j / 6, (j + 1) / 6];
          const r = (profile(t0) + profile(t1)) / 2;
          k.box([(TAU * r) / n - 0.004, 0.128, 0.05], ['#9a5f34', '#8a5230', '#a86a3c'][i % 3], [x * (r - 0.025), -0.36 + (j + 0.5) * 0.12, z * (r - 0.025)], { finish: 'wood', turn: [0, Math.PI / 2 - angle, 0], r: 0.006 });
        }
      });
      for (const y of [-0.31, -0.17, 0.17, 0.31]) k.tube(profile(y / 0.72 + 0.5) + 0.012, profile(y / 0.72 + 0.5) + 0.012, 0.05, IRON, [0, y, 0], { finish: 'metal', sides: 44 });
      for (const y of [-0.31, -0.17, 0.17, 0.31]) around(8, (x, z) => k.ball(0.011, '#8d8a96', [x * (profile(y / 0.72 + 0.5) + 0.014), y, z * (profile(y / 0.72 + 0.5) + 0.014)], { finish: 'metal' }));
    });
    for (let i = -3; i <= 3; i++) k.box([0.083, Math.sqrt(0.31 ** 2 - (i * 0.086) ** 2) * 2, 0.03], i % 2 ? '#a86a3c' : '#94592f', [i * 0.086, 0.52, 0.34], { finish: 'wood', r: 0.006 });
    k.box([0.44, 0.06, 0.03], WALNUT, [0, 0.64, 0.362], { finish: 'wood' });
    // 꼭지와 불도장
    k.tube(0.028, 0.034, 0.16, GOLD, [0, 0.33, 0.42], { turn: FLAT, finish: 'metal' }).tube(0.02, 0.024, 0.08, GOLD, [0, 0.29, 0.48], { finish: 'metal' }).tube(0.012, 0.012, 0.08, GOLD, [0, 0.38, 0.44], { finish: 'metal' }).box([0.12, 0.024, 0.024], '#b03a30', [0, 0.42, 0.44], { finish: 'china', r: 0.01 });
    k.ring(0.085, 0.009, '#4a2614', [0, 0.52, 0.358]);
    for (const [x, y] of [[-0.03, 0.54], [0, 0.54], [0.03, 0.54], [-0.015, 0.515], [0.015, 0.515], [0, 0.49]]) k.ball(0.016, '#4a2614', [x, y, 0.356], { scale: [1, 1, 0.4] });
    k.tube(0.05, 0.05, 0.04, '#d8b27c', [0, 0.92, 0], { finish: 'wood' });
    k.lathe([[0, 0], [0.055, 0], [0.065, 0.02], [0.065, 0.1], [0.058, 0.1], [0.055, 0.03], [0, 0.03]], '#b9c0ca', [0.3, 0, 0.42], { finish: 'metal' }).ring(0.036, 0.009, '#b9c0ca', [0.375, 0.055, 0.42], { finish: 'metal' });
  },
  // 물레
  (k) => {
    k.box([0.92, 0.055, 0.2], OAK, [0, 0.4, 0], { finish: 'wood', turn: [0, 0, 0.09] });
    for (const [x, z, y] of [[0.38, 0.12, 0.42], [0.38, -0.12, 0.42], [-0.36, 0, 0.36]]) k.lathe([[0.018, 0], [0.03, 0.05], [0.018, 0.13], [0.034, 0.24], [0.026, 0.4]], WALNUT, [x * 1.08, 0, z * 1.3], { finish: 'wood', scale: [1, y / 0.4, 1] });
    for (const z of [-0.08, 0.08]) k.lathe([[0.026, 0], [0.034, 0.06], [0.02, 0.15], [0.034, 0.24], [0.022, 0.36], [0.03, 0.42]], WALNUT, [0.17, 0.42, z], { finish: 'wood' });
    // 바퀴
    k.group({ at: [0.17, 0.8, 0] }, () => {
      k.ring(0.37, 0.034, OAK, [0, 0, 0], { finish: 'wood' }).ring(0.37, 0.038, WALNUT, [0, 0, 0], { finish: 'wood', scale: [1, 1, 0.55] }).ring(0.408, 0.008, IVORY, [0, 0, 0]);
      around(12, (x, y, angle) => {
        k.group({ turn: [0, 0, angle - Math.PI / 2] }, () => k.lathe([[0.012, 0], [0.02, 0.06], [0.01, 0.1], [0.02, 0.17], [0.01, 0.23], [0.017, 0.3]], '#a86a3c', [0, 0.05, 0], { finish: 'wood', sides: 12 }));
        k.ball(0.016, GOLD, [x * 0.37, y * 0.37, 0.036], { finish: 'metal' });
      });
      k.tube(0.065, 0.065, 0.09, WALNUT, [0, 0, 0], { turn: FLAT, finish: 'wood' }).tube(0.03, 0.03, 0.2, GOLD, [0, 0, 0], { turn: FLAT, finish: 'metal' });
      k.wire([[0, 0, 0.1], [0.06, 0.03, 0.115], [0.08, 0.08, 0.12]], 0.011, IRON, { finish: 'metal' });
    });
    // 실타래와 줄
    for (const x of [-0.42, -0.24]) k.lathe([[0.02, 0], [0.028, 0.08], [0.016, 0.17], [0.026, 0.28]], WALNUT, [x, 0.38, 0], { finish: 'wood' });
    k.tube(0.012, 0.012, 0.3, IRON, [-0.33, 0.62, 0], { turn: [0, 0, Math.PI / 2], finish: 'metal' }).tube(0.05, 0.05, 0.13, '#d85a6a', [-0.33, 0.62, 0], { turn: [0, 0, Math.PI / 2], finish: 'cloth' });
    for (let i = 0; i < 8; i++) k.ring(0.05, 0.009, i % 2 ? '#e87a88' : '#c84a5a', [-0.385 + i * 0.0157, 0.62, 0], { turn: [0, Math.PI / 2, 0], finish: 'cloth' });
    k.wire([[0.12, 1.205, 0.01], [-0.12, 0.95, 0.01], [-0.31, 0.67, 0.01]], 0.0045, IVORY).wire([[0.02, 0.45, -0.01], [-0.15, 0.52, -0.01], [-0.33, 0.57, -0.01]], 0.0045, IVORY);
    // 솜뭉치를 감은 막대와 발판
    k.tube(0.012, 0.016, 0.62, WALNUT, [-0.42, 0.78, -0.08], { finish: 'wood' });
    for (let i = 0; i < 16; i++) k.ball(0.062 - Math.abs(i - 6) * 0.0036, i % 2 ? '#fdf6ea' : '#ece0d0', [-0.42 + Math.cos(i * 2.4) * 0.03, 0.88 + i * 0.016, -0.08 + Math.sin(i * 2.4) * 0.03], { finish: 'cloth' });
    k.ring(0.052, 0.012, '#4a8ac0', [-0.42, 0.97, -0.08], { turn: FLAT, finish: 'cloth' });
    k.box([0.26, 0.025, 0.14], OAK, [0.12, 0.09, 0.1], { finish: 'wood', turn: [0, 0, 0.14] }).wire([[0.2, 0.11, 0.1], [0.24, 0.45, 0.12], [0.25, 0.86, 0.12]], 0.007, IRON, { finish: 'metal' });
  },
  // 천체 모형
  (k) => {
    k.lathe([[0.26, 0], [0.27, 0.03], [0.2, 0.06], [0.07, 0.1], [0.04, 0.2], [0.07, 0.26], [0.03, 0.32], [0.028, 0.6]], WALNUT, [0, 0, 0], { finish: 'wood', sides: 40 });
    around(12, (x, z) => k.ball(0.014, GOLD, [x * 0.235, 0.05, z * 0.235], { finish: 'metal' }));
    k.tube(0.1, 0.1, 0.03, GOLD, [0, 0.6, 0], { finish: 'metal', sides: 36 });
    around(24, (x, z, angle) => k.box([0.018, 0.028, 0.016], GOLD, [x * 0.106, 0.6, z * 0.106], { finish: 'metal', turn: [0, -angle, 0], r: 0.003 }));
    k.tube(0.012, 0.012, 0.3, GOLD, [0, 0.74, 0], { finish: 'metal' });
    k.ball(0.125, '#ffc23a', [0, 0.92, 0], { finish: 'glow' });
    around(14, (x, y, angle, i) => k.slab([[-0.02, 0], [0.02, 0], [0, i % 2 ? 0.065 : 0.1]], 0.008, GOLD, [x * 0.125, 0.92 + y * 0.125, 0], { finish: 'metal', turn: [0, 0, angle - Math.PI / 2], bevel: 0.003 }));
    // 기울어진 궤도와 행성
    const orbit = (r: number, tilt: V3, body: () => void) => k.group({ at: [0, 0.92, 0], turn: tilt }, () => {
      k.ring(r, 0.008, PALE_GOLD, [0, 0, 0], { turn: FLAT, finish: 'metal' });
      body();
    });
    orbit(0.24, [0.3, 0, 0.15], () => k.ball(0.036, '#c9885a', [0.17, 0, 0.17], { finish: 'china' }));
    orbit(0.33, [-0.15, 0, -0.28], () => {
      k.ball(0.055, '#3a86c8', [-0.28, 0, 0.175], { finish: 'china' }).ball(0.03, '#6ab45a', [-0.3, 0.02, 0.208], { finish: 'china', scale: [1, 0.8, 0.6] }).ball(0.022, '#6ab45a', [-0.262, -0.022, 0.216], { finish: 'china', scale: [1, 0.8, 0.6] });
      k.ring(0.085, 0.004, PALE_GOLD, [-0.28, 0, 0.175], { turn: [1.2, 0, 0], finish: 'metal' }).ball(0.016, '#e8e8ee', [-0.205, 0.02, 0.2], { finish: 'china' });
    });
    orbit(0.43, [0.22, 0, 0.35], () => {
      k.ball(0.072, '#e0a860', [0.4, 0, 0.158], { finish: 'china' }).ring(0.105, 0.012, '#f3d8a0', [0.4, 0, 0.158], { turn: [1.25, 0.3, 0], finish: 'metal', scale: [1, 1, 0.3] }).ring(0.126, 0.006, '#c99a5a', [0.4, 0, 0.158], { turn: [1.25, 0.3, 0], finish: 'metal', scale: [1, 1, 0.3] });
      k.ball(0.043, '#c2483a', [-0.35, 0, -0.25], { finish: 'china' });
    });
    k.ring(0.47, 0.016, GOLD, [0, 0.92, 0], { finish: 'metal', turn: [0, 0.5, 0] });
    around(24, (x, y, angle) => k.group({ at: [0, 0.92, 0], turn: [0, 0.5, 0] }, () => k.box([0.004, 0.022, 0.006], INK, [x * 0.47, y * 0.47, 0.016], { turn: [0, 0, angle - Math.PI / 2], r: 0.001 })));
  },
  // 북
  (k) => {
    for (const s of [-1, 1]) {
      k.box([0.7, 0.045, 0.05], WALNUT, [0, 0.16, 0], { finish: 'wood', turn: [0, s * 0.75, 0] });
      for (const e of [-1, 1]) k.lathe([[0.02, 0], [0.03, 0.05], [0.02, 0.1], [0.032, 0.2]], WALNUT, [Math.cos(s * 0.75) * 0.33 * e, 0, -Math.sin(s * 0.75) * 0.33 * e], { finish: 'wood' });
    }
    k.group({ at: [0, 0.2, 0], turn: [0.12, 0, 0.05] }, () => {
      k.tube(0.36, 0.36, 0.52, '#c03a34', [0, 0.28, 0], { finish: 'china', sides: 56 });
      for (const y of [0.04, 0.52]) {
        k.tube(0.385, 0.385, 0.075, '#2f4a86', [0, y, 0], { finish: 'china', sides: 56 });
        for (const e of [-0.037, 0.037]) k.ring(0.384, 0.008, GOLD, [0, y + e, 0], { turn: FLAT, finish: 'metal' });
        around(16, (x, z) => k.ball(0.014, PALE_GOLD, [x * 0.388, y, z * 0.388], { finish: 'metal' }));
      }
      // 지그재그로 조인 끈
      const n = 12;
      around(n, (x, z, angle) => {
        const next = angle + Math.PI / n;
        const last = angle - Math.PI / n;
        for (const t of [next, last]) k.wire([[x * 0.374, 0.49, z * 0.374], [Math.cos((angle + t) / 2) * 0.372, 0.28, Math.sin((angle + t) / 2) * 0.372], [Math.cos(t) * 0.374, 0.075, Math.sin(t) * 0.374]], 0.009, '#f6ecd2', { finish: 'cloth' });
        k.box([0.03, 0.05, 0.02], '#7a4826', [x * 0.38, 0.4, z * 0.38], { turn: [0, Math.PI / 2 - angle, 0], finish: 'cloth' });
      });
      k.lathe([[0.365, -0.01], [0.365, 0], [0.3, 0.008], [0, 0.012]], '#f7ebcf', [0, 0.565, 0], { sides: 56 }).ring(0.25, 0.004, '#dcc69a', [0, 0.576, 0], { turn: FLAT });
      k.slab(Array.from({ length: 16 }, (_, i) => [Math.sin((i * Math.PI) / 8) * (i % 2 ? 0.05 : 0.105), Math.cos((i * Math.PI) / 8) * (i % 2 ? 0.05 : 0.105)] as [number, number]), 0.006, '#f0c04a', [0, 0.28, 0.366], { bevel: 0.004 });
      for (const [s, y] of [[-1, 0.595], [1, 0.63]]) k.group({ at: [s * 0.03, y, 0.06], turn: [0, s * 0.55 + 0.2, 0.03 * s] }, () => k.tube(0.013, 0.018, 0.56, '#c98a4c', [0, 0, 0], { turn: FLAT, finish: 'wood' }).ball(0.032, '#e0a868', [0, 0, -0.29], { finish: 'wood', scale: [1, 1, 1.3] }).tube(0.02, 0.02, 0.1, '#2f4a86', [0, 0, 0.22], { turn: FLAT, finish: 'cloth' }));
    });
  },
  // 바이올린
  (k) => {
    const varnish = '#b5562a';
    k.lathe([[0.25, 0], [0.26, 0.03], [0.18, 0.06], [0.05, 0.1], [0.03, 0.2]], WALNUT, [0, 0, 0], { finish: 'wood', sides: 36 });
    k.wire([[0, 0.18, -0.02], [0, 0.45, -0.12], [0, 0.86, -0.12]], 0.022, WALNUT, { finish: 'wood' });
    for (const x of [-1, 1]) k.wire([[0, 0.24, -0.06], [x * 0.14, 0.23, -0.02], [x * 0.16, 0.24, 0.09]], 0.017, GOLD, { finish: 'metal' });
    k.group({ at: [0, 0.48, 0], turn: [-0.13, 0, 0] }, () => {
      const outline: [number, number][] = [];
      const right: [number, number][] = [[0, -0.22], [0.1, -0.215], [0.17, -0.17], [0.19, -0.1], [0.165, -0.035], [0.115, 0], [0.1, 0.05], [0.12, 0.1], [0.15, 0.125], [0.155, 0.19], [0.125, 0.245], [0.06, 0.27], [0, 0.272]];
      outline.push(...right, ...right.slice(1, -1).reverse().map(([x, y]) => [-x, y] as [number, number]));
      k.slab(smooth(outline, 3), 0.075, '#8f3f1e', [0, 0, 0], { finish: 'wood', bevel: 0.012 }).slab(smooth(outline.map(([x, y]) => [x * 1.05, y * 1.04]), 3), 0.014, varnish, [0, 0, 0.045], { finish: 'china', bevel: 0.012 }).slab(smooth(outline.map(([x, y]) => [x * 0.9, y * 0.92]), 3), 0.014, '#cc6a34', [0, 0.002, 0.056], { finish: 'china', bevel: 0.012 });
      for (const x of [-1, 1]) {
        k.wire([[x * 0.062, 0.055, 0.076], [x * 0.052, 0.03, 0.077], [x * 0.075, -0.03, 0.077], [x * 0.066, -0.06, 0.076]], 0.0055, INK).ball(0.009, INK, [x * 0.056, 0.055, 0.076], { scale: [1, 1, 0.3] }).ball(0.01, INK, [x * 0.072, -0.06, 0.076], { scale: [1, 1, 0.3] });
        for (const y of [0.485, 0.53]) k.tube(0.007, 0.007, 0.07, INK, [x * 0.035, y + x * 0.01, 0.045], { turn: [0, 0, Math.PI / 2] }).ball(0.018, INK, [x * 0.078, y + x * 0.01, 0.045], { scale: [0.6, 1, 0.8], finish: 'china' });
      }
      k.box([0.042, 0.33, 0.026], INK, [0, 0.27, 0.088], { finish: 'china', r: 0.008 }).box([0.036, 0.19, 0.03], '#8f3f1e', [0, 0.36, 0.055], { finish: 'wood' }).box([0.044, 0.13, 0.05], '#8f3f1e', [0, 0.5, 0.045], { finish: 'wood', r: 0.01 });
      k.wire(Array.from({ length: 10 }, (_, i) => [0, 0.6 + Math.sin(-1.2 + i * 0.68) * (0.042 - i * 0.003), 0.045 + Math.cos(-1.2 + i * 0.68) * (0.042 - i * 0.003)] as V3), 0.017, '#8f3f1e', { finish: 'wood' });
      k.slab([[-0.045, 0], [0.045, 0], [0.032, 0.036], [0, 0.044], [-0.032, 0.036]], 0.01, '#e2b878', [0, -0.012, 0.09], { turn: [Math.PI / 2 - 0.1, 0, 0], finish: 'wood', bevel: 0.002 });
      k.slab([[-0.018, -0.13], [0.018, -0.13], [0.03, 0], [-0.03, 0]], 0.014, INK, [0, -0.065, 0.085], { finish: 'china', bevel: 0.005 });
      for (const x of [-0.0135, -0.0045, 0.0045, 0.0135]) k.wire([[x * 1.5, -0.07, 0.1], [x * 1.4, 0, 0.122], [x, 0.25, 0.108], [x, 0.44, 0.098]], 0.0018, '#f5f0e0', { finish: 'metal' });
      k.ball(0.05, INK, [-0.075, -0.19, 0.085], { finish: 'china', scale: [1.1, 0.75, 0.35] });
    });
    // 활
    k.group({ at: [0.27, 0.6, 0.04], turn: [-0.1, 0, -0.2] }, () => k.wire([[0, -0.5, 0], [-0.012, 0, 0], [0, 0.5, 0]], 0.011, '#7c3a1e', { finish: 'wood' }).box([0.004, 0.94, 0.012], '#fbf4e2', [0.042, 0, 0], { r: 0.001 }).box([0.05, 0.07, 0.02], INK, [0.024, -0.45, 0], { finish: 'china' }).box([0.05, 0.02, 0.016], IVORY, [0.022, 0.485, 0]).ball(0.013, GOLD, [0, -0.515, 0], { finish: 'metal' }));
    k.box([0.09, 0.05, 0.06], '#d8a030', [-0.17, 0.085, 0.1], { finish: 'glass' }).box([0.07, 0.035, 0.045], '#c8781e', [-0.17, 0.082, 0.1], { finish: 'china' });
  },
  // 석고 흉상
  (k) => {
    const stone = '#ece6da';
    const shade = '#d3cbbb';
    k.box([0.5, 0.06, 0.44], shade, [0, 0.03, 0], { r: 0.012 }).lathe([[0.2, 0], [0.17, 0.04], [0.165, 0.4], [0.2, 0.44], [0.22, 0.48], [0, 0.48]], stone, [0, 0.06, 0], { sides: 40 });
    around(16, (x, z) => k.tube(0.012, 0.012, 0.34, shade, [x * 0.166, 0.28, z * 0.166], { sides: 8 }));
    k.box([0.09, 0.05, 0.01], GOLD, [0, 0.3, 0.182], { finish: 'metal', r: 0.004 });
    k.group({ at: [0, 0.54, 0], scale: 1.05 }, () => {
      k.lathe([[0.1, 0], [0.11, 0.02], [0.07, 0.05], [0.09, 0.08]], stone, [0, 0, 0]);
      k.ball(0.17, stone, [0, 0.18, -0.01], { scale: [1.45, 0.8, 0.78] });
      // 어깨에 두른 천의 주름
      for (let i = 0; i < 7; i++) k.wire([[-0.23 + i * 0.012, 0.25 - i * 0.034, 0.02 + i * 0.008], [-0.06 + i * 0.012, 0.18 - i * 0.03, 0.145], [0.1, 0.17 - i * 0.018, 0.15], [0.23, 0.26 - i * 0.03, 0.02]], 0.018, i % 2 ? shade : stone);
      k.ball(0.036, GOLD, [-0.17, 0.27, 0.085], { finish: 'metal', scale: [1, 1, 0.6] });
      k.tube(0.062, 0.078, 0.14, stone, [0, 0.35, 0]);
      k.ball(0.118, stone, [0, 0.5, 0], { scale: [0.9, 1.15, 1] }).ball(0.075, stone, [0, 0.43, 0.045], { scale: [0.95, 0.85, 0.9] });
      k.slab([[0, 0.04], [0.022, -0.035], [-0.022, -0.035]], 0.03, stone, [0, 0.495, 0.118], { bevel: 0.008 }).ball(0.021, stone, [0, 0.468, 0.135]);
      k.wire([[-0.03, 0.434, 0.108], [0, 0.44, 0.118], [0.03, 0.434, 0.108]], 0.009, shade).wire([[-0.024, 0.422, 0.108], [0, 0.417, 0.116], [0.024, 0.422, 0.108]], 0.01, stone);
      for (const x of [-1, 1]) {
        k.ball(0.02, stone, [x * 0.043, 0.515, 0.098], { scale: [1.3, 0.75, 0.6] }).wire([[x * 0.075, 0.53, 0.082], [x * 0.045, 0.545, 0.11], [x * 0.016, 0.532, 0.115]], 0.009, shade).ball(0.03, stone, [x * 0.107, 0.49, 0], { scale: [0.4, 1, 0.7] });
      }
      // 곱슬머리와 월계관
      for (let i = 0; i < 64; i++) {
        const y = 1 - (i / 64) * 0.86;
        const t = i * 2.4;
        const r = Math.sqrt(1 - y * y);
        const [x, z] = [Math.cos(t) * r, Math.sin(t) * r];
        if (z > 0.62 && y < 0.62) continue;
        k.ball(0.031, i % 3 ? stone : shade, [x * 0.113, 0.53 + y * 0.115, z * 0.12 - 0.012]);
      }
      for (let i = 0; i < 18; i++) {
        const t = -0.25 + (i / 17) * (Math.PI + 0.5);
        k.ball(0.04, i % 2 ? '#e4b84a' : GOLD, [Math.cos(t) * 0.135, 0.598 + (i % 2) * 0.024, Math.sin(t) * 0.137 - 0.005], { finish: 'metal', scale: [0.36, 1, 0.2], turn: [0, Math.PI / 2 - t, (t < Math.PI / 2 ? 1 : -1) * 0.9] });
      }
    });
  },
  // 발 달린 욕조
  (k) => {
    k.group({ at: [0, 0.16, 0], scale: [1, 1, 0.66] }, () => {
      k.lathe([[0, 0], [0.3, 0.005], [0.41, 0.08], [0.46, 0.25], [0.485, 0.44], [0.51, 0.46], [0.5, 0.485], [0.47, 0.475], [0.44, 0.28], [0.38, 0.12], [0, 0.06]], '#f6f1e6', [0, 0, 0], { finish: 'china', sides: 56 });
      k.ring(0.5, 0.02, '#fffaf0', [0, 0.465, 0], { turn: FLAT, finish: 'china' }).ring(0.462, 0.009, GOLD, [0, 0.27, 0], { turn: FLAT, finish: 'metal' });
      k.tube(0.45, 0.45, 0.02, '#7fc4d8', [0, 0.4, 0], { finish: 'china', sides: 48 });
    });
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        k.wire([[x * 0.28, 0.25, z * 0.17], [x * 0.36, 0.17, z * 0.23], [x * 0.33, 0.07, z * 0.22], [x * 0.37, 0.03, z * 0.25]], 0.032, GOLD, { finish: 'metal' }).ball(0.042, GOLD, [x * 0.38, 0.035, z * 0.26], { finish: 'metal', scale: [1.1, 0.8, 1.1] });
        for (const t of [-0.5, 0, 0.5]) k.ball(0.016, PALE_GOLD, [x * 0.38 + Math.cos(t) * 0.038 * x, 0.022, z * 0.26 + Math.sin(t + z) * 0.036], { finish: 'metal' });
      }
    const rnd = seeded(8);
    for (let i = 0; i < 90; i++) {
      const [t, r] = [rnd() * TAU, Math.sqrt(rnd())];
      const s = 0.025 + rnd() * 0.045;
      k.ball(s, i % 4 ? '#ffffff' : '#e4f3fa', [Math.cos(t) * r * 0.4, 0.58 + rnd() * 0.09 * (1.2 - r), Math.sin(t) * r * 0.25], { finish: i % 5 ? 'matte' : 'china' });
    }
    // 고무 오리
    k.ball(0.075, '#ffd23a', [0.17, 0.72, 0.09], { finish: 'china', scale: [1.25, 0.85, 1] }).ball(0.052, '#ffd23a', [0.115, 0.815, 0.09], { finish: 'china' }).slab([[0, -0.012], [-0.05, 0], [0, 0.014]], 0.04, '#f0762e', [0.075, 0.81, 0.09], { finish: 'china' }).slab([[0, 0], [0.06, 0.05], [0.03, -0.02]], 0.04, '#ffd23a', [0.235, 0.73, 0.09], { finish: 'china' });
    k.ball(0.008, INK, [0.095, 0.83, 0.133], { finish: 'china' }).ball(0.034, '#f2b822', [0.19, 0.73, 0.155], { finish: 'china', scale: [1.2, 0.7, 0.4] });
    // 수도꼭지와 수건
    k.tube(0.022, 0.026, 0.42, GOLD, [-0.55, 0.62, 0], { finish: 'metal' }).wire([[-0.55, 0.82, 0], [-0.53, 0.94, 0], [-0.42, 0.95, 0], [-0.38, 0.86, 0]], 0.022, GOLD, { finish: 'metal' }).tube(0.028, 0.032, 0.04, GOLD, [-0.38, 0.85, 0], { finish: 'metal' });
    for (const z of [-1, 1]) {
      k.tube(0.014, 0.014, 0.1, GOLD, [-0.55, 0.77, z * 0.055], { turn: FLAT, finish: 'metal' });
      around(4, (x, y) => k.ball(0.018, '#f6f1e6', [-0.55 + x * 0.034, 0.77 + y * 0.034, z * 0.115], { finish: 'china' }));
      k.ball(0.014, z > 0 ? '#c8443a' : '#3a78c0', [-0.55, 0.77, z * 0.124], { finish: 'china' });
    }
    k.box([0.17, 0.3, 0.02], '#e27a8a', [0.3, 0.51, 0.315], { finish: 'cloth', turn: [0.1, 0.25, 0], r: 0.008 }).box([0.18, 0.03, 0.09], '#e27a8a', [0.3, 0.655, 0.27], { finish: 'cloth', turn: [0, 0.25, 0], r: 0.012 });
    for (const y of [0.4, 0.43]) k.box([0.172, 0.012, 0.024], IVORY, [0.303, y, 0.325], { finish: 'cloth', turn: [0.1, 0.25, 0], r: 0.004 });
  },
  // 무쇠 난로
  (k) => {
    const iron = '#4a4552';
    k.box([0.82, 0.04, 0.68], '#a6573c', [0, 0.02, 0]);
    for (let x = 0; x < 5; x++) for (let z = 0; z < 4; z++) k.box([0.15, 0.012, 0.155], (x + z) % 2 ? '#c06a48' : '#b45e40', [(x - 2) * 0.158, 0.045, (z - 1.5) * 0.163], { r: 0.004 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.wire([[x * 0.2, 0.24, z * 0.17], [x * 0.28, 0.17, z * 0.23], [x * 0.25, 0.08, z * 0.21], [x * 0.29, 0.06, z * 0.24]], 0.026, iron, { finish: 'metal' });
    k.lathe([[0, 0], [0.27, 0], [0.31, 0.03], [0.29, 0.07], [0.32, 0.18], [0.32, 0.36], [0.285, 0.46], [0.31, 0.49], [0.28, 0.53], [0, 0.55]], iron, [0, 0.21, 0], { sides: 48 });
    for (const y of [0.25, 0.695]) k.ring(0.306, 0.014, GOLD, [0, y, 0], { turn: FLAT, finish: 'metal' });
    around(18, (x, z, angle, i) => {
      if (z > 0.62) return;
      k.box([0.05, 0.22, 0.02], '#5a5464', [x * 0.32, 0.47, z * 0.32], { turn: [0, Math.PI / 2 - angle, 0], r: 0.008 });
      k.ball(0.014, GOLD, [x * 0.332, 0.47, z * 0.332], { finish: 'metal' });
    });
    // 불이 보이는 문
    k.box([0.32, 0.25, 0.05], '#383340', [0, 0.47, 0.3], { r: 0.02 }).box([0.25, 0.18, 0.02], '#ff8a2a', [0, 0.47, 0.322], { finish: 'glow', r: 0.01 });
    for (const [x, h, c] of [[-0.075, 0.1, '#ffb63a'], [-0.03, 0.14, '#ffd65a'], [0.02, 0.12, '#ffb63a'], [0.07, 0.15, '#ffe28a']] as [number, number, string][]) k.slab([[-0.026, 0], [0.026, 0], [0.012, h * 0.5], [0, h], [-0.018, h * 0.45]], 0.006, c, [x, 0.39, 0.336], { finish: 'glow', bevel: 0.002 });
    for (const y of [0.4, 0.42]) k.tube(0.022, 0.022, 0.22, WALNUT, [0, y - 0.005, 0.337], { turn: [0, 0, Math.PI / 2 + (y - 0.41) * 14], finish: 'wood' });
    for (let i = -2; i <= 2; i++) k.box([0.012, 0.19, 0.012], iron, [i * 0.05, 0.47, 0.35], { finish: 'metal', r: 0.004 });
    k.box([0.27, 0.014, 0.014], iron, [0, 0.47, 0.35], { finish: 'metal' }).wire([[0.15, 0.51, 0.33], [0.19, 0.5, 0.37], [0.19, 0.44, 0.37], [0.15, 0.43, 0.33]], 0.01, GOLD, { finish: 'metal' });
    k.box([0.24, 0.06, 0.05], '#383340', [0, 0.29, 0.29], { r: 0.012 }).ball(0.016, GOLD, [0, 0.29, 0.325], { finish: 'metal' });
    // 연통과 주전자
    k.tube(0.072, 0.072, 0.54, iron, [-0.08, 1.01, -0.1], { sides: 28 });
    for (const y of [0.78, 1, 1.24]) k.ring(0.074, 0.013, GOLD, [-0.08, y, -0.1], { turn: FLAT, finish: 'metal' });
    k.lathe([[0.1, 0], [0.09, 0.03], [0.03, 0.07], [0, 0.08]], iron, [-0.08, 1.28, -0.1]);
    k.lathe([[0, 0], [0.095, 0], [0.108, 0.04], [0.08, 0.11], [0.04, 0.125], [0.018, 0.14], [0.022, 0.16], [0, 0.17]], '#c8483c', [0.12, 0.76, 0.08], { finish: 'china' }).wire([[0.2, 0.8, 0.08], [0.25, 0.84, 0.08], [0.265, 0.89, 0.08]], 0.016, '#c8483c', { finish: 'china' }).ring(0.075, 0.009, GOLD, [0.12, 0.87, 0.08], { arc: Math.PI, finish: 'metal' });
    for (const [z, y] of [[0.24, 0.075], [0.17, 0.075], [0.205, 0.13]]) k.tube(0.033, 0.033, 0.24, '#8a5530', [0.44, y, z - 0.2], { turn: [0, 0.15, Math.PI / 2], finish: 'wood' }).tube(0.027, 0.027, 0.244, '#dcb27c', [0.44, y, z - 0.2], { turn: [0, 0.15, Math.PI / 2], finish: 'wood' });
  },
  // 커피 그라인더
  (k) => {
    k.lathe([[0.3, 0], [0.32, 0.03], [0.3, 0.05], [0.08, 0.08], [0.05, 0.16], [0.08, 0.24], [0.3, 0.28], [0.33, 0.3], [0.32, 0.33], [0, 0.33]], WALNUT, [0, 0, 0], { finish: 'wood', sides: 44 });
    k.group({ at: [0, 0.33, 0] }, () => {
      k.box([0.44, 0.045, 0.44], OAK, [0, 0.022, 0], { finish: 'wood', r: 0.012 }).box([0.36, 0.28, 0.36], '#a0622e', [0, 0.18, 0], { finish: 'wood', r: 0.012 }).box([0.42, 0.035, 0.42], OAK, [0, 0.33, 0], { finish: 'wood', r: 0.012 });
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.tube(0.018, 0.018, 0.28, GOLD, [x * 0.18, 0.18, z * 0.18], { finish: 'metal' });
      // 서랍
      k.box([0.28, 0.13, 0.03], OAK, [0, 0.13, 0.184], { finish: 'wood', r: 0.008 }).box([0.24, 0.09, 0.012], '#b87438', [0, 0.13, 0.198], { finish: 'wood', r: 0.004 }).ball(0.026, GOLD, [0, 0.13, 0.22], { finish: 'metal' });
      k.box([0.18, 0.055, 0.008], GOLD, [0, 0.25, 0.184], { finish: 'metal', r: 0.004 });
      for (const x of [-0.05, 0, 0.05]) k.ball(0.016, '#4a2a1a', [x, 0.25, 0.19], { scale: [0.75, 1.1, 0.4], turn: [0, 0, 0.5] });
      // 콩이 담긴 놋쇠 그릇
      k.lathe([[0.06, 0], [0.08, 0.03], [0.13, 0.08], [0.2, 0.19], [0.215, 0.195], [0.205, 0.205], [0.12, 0.1], [0, 0.07]], GOLD, [0, 0.345, 0], { finish: 'metal', sides: 44 });
      const rnd = seeded(6);
      for (let i = 0; i < 90; i++) {
        const [t, r] = [rnd() * TAU, Math.sqrt(rnd()) * 0.17];
        k.group({ at: [Math.cos(t) * r, 0.5 + (0.17 - r) * 0.28 + rnd() * 0.012, Math.sin(t) * r], turn: [rnd() * 2, rnd() * 3, rnd() * 2] }, () => k.ball(0.021, i % 3 ? '#5a3220' : '#70432a', [0, 0, 0], { finish: 'china', scale: [0.75, 0.55, 1.1] }).box([0.003, 0.004, 0.036], '#2e170e', [0, 0.0115, 0], { r: 0.001 }));
      }
      k.wire([[-0.2, 0.545, 0], [-0.13, 0.65, 0], [0.13, 0.65, 0], [0.2, 0.545, 0]], 0.014, GOLD, { finish: 'metal' }).tube(0.016, 0.016, 0.12, IRON, [0, 0.67, 0], { finish: 'metal' }).lathe([[0.034, 0], [0.04, 0.02], [0.02, 0.04], [0, 0.045]], GOLD, [0, 0.72, 0], { finish: 'metal' });
      k.wire([[0, 0.725, 0], [0.14, 0.745, 0.05], [0.27, 0.72, 0.1]], 0.015, IRON, { finish: 'metal' }).tube(0.01, 0.01, 0.09, IRON, [0.27, 0.75, 0.1], { finish: 'metal' }).lathe([[0.018, 0], [0.036, 0.03], [0.04, 0.06], [0.022, 0.09], [0, 0.095]], '#c23c32', [0.27, 0.755, 0.1], { finish: 'china' });
    });
    for (const [x, z] of [[0.25, 0.1], [0.21, 0.2], [-0.25, 0.14]]) k.ball(0.02, '#5a3220', [x, 0.342, z], { finish: 'china', scale: [0.8, 0.6, 1.2] });
  },
  // 열기구 모형
  (k) => {
    k.lathe([[0.22, 0], [0.23, 0.03], [0.17, 0.055], [0.04, 0.08]], WALNUT, [0, 0, 0], { finish: 'wood', sides: 40 });
    k.wire([[-0.12, 0.05, -0.04], [-0.42, 0.3, -0.06], [-0.44, 0.9, -0.05], [-0.22, 1.36, -0.02], [0, 1.4, 0]], 0.014, GOLD, { finish: 'metal' });
    k.group({ at: [0, 0.92, 0] }, () => {
      const n = 16;
      const colors = ['#d8453c', '#f6e6c0', '#2f7f9c', '#f0b23a'];
      const envelope: [number, number][] = [[0.075, -0.36], [0.12, -0.28], [0.21, -0.17], [0.295, -0.05], [0.335, 0.07], [0.325, 0.19], [0.265, 0.3], [0.17, 0.375], [0, 0.41]];
      const line = smooth([...envelope, ...envelope.slice(0, -1).reverse().map(([r, y]) => [-r, y] as [number, number])], 4).slice(0, 33);
      line[32] = [0, line[32][1]];
      const belt = line.filter(([, y]) => y > 0.015 && y < 0.12).map(([r, y]) => [r + 0.006, y] as [number, number]);
      const gore = TAU / n;
      for (let i = 0; i < n; i++) {
        // 불룩한 천 조각 하나. 가운데를 조금 부풀린다.
        for (const [part, puff] of [[0, 0], [1, 0.008], [2, 0]]) k.lathe(line.map(([r, y]) => [r + Math.min(r, puff), y]), colors[i % 4], [0, 0, 0], { finish: 'cloth', sides: 4, from: (i + part / 3) * gore, sweep: gore / 3 + 0.004 });
        const angle = i * gore;
        k.wire(line.filter((_, j) => j % 4 === 0).map(([r, y]) => [Math.sin(angle) * (r + 0.004), y, Math.cos(angle) * (r + 0.004)] as V3), 0.0055, GOLD, { finish: 'metal' });
        k.ball(0.02, i % 2 ? '#d8453c' : '#f0b23a', [Math.sin(angle) * 0.348, 0.068, Math.cos(angle) * 0.348], { finish: 'metal' });
      }
      k.lathe(belt, '#f6e6c0', [0, 0, 0], { finish: 'cloth', sides: 48 });
      for (const [r, y] of [belt[0], belt[belt.length - 1]]) k.ring(r, 0.008, GOLD, [0, y, 0], { turn: FLAT, finish: 'metal' });
      k.ball(0.1, '#d8453c', [0, 0.41, 0], { finish: 'cloth', scale: [1, 0.35, 1] }).ball(0.03, GOLD, [0, 0.455, 0], { finish: 'metal' });
      k.ring(0.125, 0.014, GOLD, [0, -0.37, 0], { turn: FLAT, finish: 'metal' }).ball(0.036, '#ffb43a', [0, -0.4, 0], { finish: 'glow', scale: [1, 1.7, 1] });
      around(4, (x, z) => k.wire([[x * 0.12, -0.37, z * 0.12], [x * 0.1, -0.52, z * 0.1]], 0.005, IVORY));
    });
    // 엮은 바구니
    for (let i = 0; i < 6; i++) k.ring(0.1 - (i < 2 ? 0.008 : 0), 0.013, i % 2 ? '#c98f4c' : '#a87036', [0, 0.26 + i * 0.021, 0], { turn: FLAT, finish: 'cloth' });
    around(14, (x, z) => k.box([0.012, 0.13, 0.012], '#e0ad66', [x * 0.104, 0.315, z * 0.104], { finish: 'cloth', r: 0.004 }));
    k.tube(0.09, 0.08, 0.05, '#8a5a2c', [0, 0.26, 0], { finish: 'cloth' }).ring(0.108, 0.016, WALNUT, [0, 0.385, 0], { turn: FLAT, finish: 'cloth' });
    around(4, (x, z) => k.ball(0.032, '#cdb48a', [x * 0.125, 0.31, z * 0.125], { finish: 'cloth', scale: [1, 1.3, 1] }));
    k.lathe([[0.05, 0], [0.03, 0.05], [0.02, 0.17]], GOLD, [0, 0.07, 0], { finish: 'metal' });
  },
  // 모래시계
  (k) => {
    for (const y of [0.05, 1.12]) {
      k.lathe([[0, 0], [0.3, 0], [0.32, 0.025], [0.3, 0.05], [0.26, 0.075], [0, 0.075]], WALNUT, [0, y === 0.05 ? 0 : 1.2, 0], { finish: 'wood', sides: 44, turn: [y === 0.05 ? 0 : Math.PI, 0, 0] });
      k.ring(0.312, 0.01, GOLD, [0, y === 0.05 ? 0.025 : 1.175, 0], { turn: FLAT, finish: 'metal' }).ring(0.19, 0.014, GOLD, [0, y === 0.05 ? 0.085 : 1.115, 0], { turn: FLAT, finish: 'metal' });
    }
    around(4, (x, z) => {
      const [px, pz] = [(x + z) * 0.175, (z - x) * 0.175];
      k.lathe([[0.03, 0], [0.036, 0.03], [0.018, 0.08], [0.017, 0.2], [0.034, 0.3], [0.036, 0.5], [0.034, 0.75], [0.017, 0.85], [0.018, 0.97], [0.036, 1.02], [0.03, 1.05]], OAK, [px, 0.075, pz], { finish: 'wood' });
      for (const y of [0.38, 0.82]) k.ring(0.036, 0.008, GOLD, [px, y, pz], { turn: FLAT, finish: 'metal' });
    });
    k.lathe([[0.17, 0], [0.205, 0.08], [0.2, 0.2], [0.13, 0.36], [0.035, 0.47], [0.024, 0.515], [0.035, 0.56], [0.13, 0.67], [0.2, 0.83], [0.205, 0.95], [0.17, 1.03]], '#d8f0f6', [0, 0.085, 0], { finish: 'glass', sides: 48 });
    k.lathe([[0, 0.01], [0.165, 0.01], [0.19, 0.08], [0.18, 0.12], [0.08, 0.2], [0, 0.27]], '#f0b84a', [0, 0.085, 0], { sides: 40 }).lathe([[0, 0], [0.02, 0], [0.115, 0.1], [0.17, 0.2], [0.09, 0.17], [0, 0.14]], '#f0b84a', [0, 0.625, 0], { sides: 40 });
    k.tube(0.006, 0.006, 0.3, '#ffd884', [0, 0.49, 0]).ring(0.032, 0.013, GOLD, [0, 0.6, 0], { turn: FLAT, finish: 'metal' });
    const rnd = seeded(5);
    for (let i = 0; i < 40; i++) {
      const [t, r] = [rnd() * TAU, rnd() * 0.13];
      k.ball(0.007, i % 2 ? '#ffe2a0' : '#d8942c', [Math.cos(t) * r, 0.085 + 0.272 - r * 1.12, Math.sin(t) * r]);
    }
    k.lathe([[0.05, 0], [0.03, 0.03], [0.045, 0.06], [0, 0.1]], GOLD, [0, 1.2, 0], { finish: 'metal' });
  },
  // 수정 구슬
  (k) => {
    k.lathe([[0.27, 0], [0.29, 0.03], [0.24, 0.06], [0.09, 0.12], [0.07, 0.22], [0.12, 0.3], [0.3, 0.36], [0.32, 0.38], [0.31, 0.4], [0, 0.4]], WALNUT, [0, 0, 0], { finish: 'wood', sides: 44 });
    // 술 달린 벨벳 덮개
    k.lathe([[0.325, -0.02], [0.332, -0.085], [0.34, -0.08], [0.335, 0], [0.3, 0.012], [0, 0.012]], '#5f2f8c', [0, 0.4, 0], { finish: 'cloth', sides: 48 });
    around(28, (x, z, _, i) => k.tube(0.005, 0.011, 0.06, i % 2 ? GOLD : PALE_GOLD, [x * 0.337, 0.29, z * 0.337], { finish: 'cloth', sides: 8 }).ball(0.012, GOLD, [x * 0.338, 0.322, z * 0.338], { finish: 'metal' }));
    around(8, (x, z, angle) => k.slab([[-0.016, 0], [0, 0.02], [0.016, 0], [0, -0.02]], 0.004, PALE_GOLD, [x * 0.342, 0.36, z * 0.342], { finish: 'metal', turn: [0, Math.PI / 2 - angle, 0], bevel: 0.002 }));
    // 발톱 세 개가 받친 구슬
    k.lathe([[0.15, 0], [0.16, 0.02], [0.12, 0.05], [0.14, 0.08], [0.17, 0.1]], GOLD, [0, 0.41, 0], { finish: 'metal', sides: 40 });
    around(3, (x, z, angle) => {
      const [cx, cz] = [Math.cos(angle + 0.52), Math.sin(angle + 0.52)];
      k.wire([[cx * 0.17, 0.42, cz * 0.17], [cx * 0.25, 0.48, cz * 0.25], [cx * 0.27, 0.6, cz * 0.27], [cx * 0.24, 0.69, cz * 0.24]], 0.021, GOLD, { finish: 'metal' }).ball(0.028, PALE_GOLD, [cx * 0.24, 0.695, cz * 0.24], { finish: 'metal' });
      k.ball(0.022, '#d8344a', [cx * 0.262, 0.5, cz * 0.262], { finish: 'china' });
    });
    k.group({ at: [0, 0.74, 0] }, () => {
      k.ball(0.27, '#c9b8ff', [0, 0, 0], { finish: 'glass' });
      // 안에서 소용돌이치는 안개와 별
      for (const [turn, c, r] of [[0, '#a06af0', 0.17], [1.1, '#5ac8f0', 0.14], [2.2, '#f08ad0', 0.12]] as [number, string, number][])
        k.wire(Array.from({ length: 11 }, (_, i) => [Math.cos(turn + i * 0.75) * r * Math.sin((i / 10) * Math.PI * 0.92 + 0.15), -0.17 + i * 0.034, Math.sin(turn + i * 0.75) * r * Math.sin((i / 10) * Math.PI * 0.92 + 0.15)] as V3), 0.022, c, { finish: 'glow' });
      k.ball(0.05, '#fff4c8', [0, 0.02, 0], { finish: 'glow' });
      const rnd = seeded(15);
      for (let i = 0; i < 26; i++) {
        const [t, p, r] = [rnd() * TAU, rnd() * 2.6 - 1.3, 0.16 + rnd() * 0.08];
        k.ball(0.0055 + rnd() * 0.004, '#fff8dc', [Math.cos(t) * Math.cos(p) * r, Math.sin(p) * r, Math.sin(t) * Math.cos(p) * r], { finish: 'glow' });
      }
    });
    for (const [x, z, t, c] of [[-0.24, 0.12, 0.4, '#f0d8a0'], [0.24, 0.13, -0.3, '#e8c890']] as [number, number, number, string][]) k.box([0.11, 0.008, 0.16], c, [x, 0.42, z], { turn: [0, t, 0], r: 0.003 }).box([0.08, 0.004, 0.12], '#4a3a8a', [x, 0.426, z], { turn: [0, t, 0], r: 0.001 }).ball(0.016, '#ffd84a', [x, 0.428, z], { scale: [1, 0.25, 1] });
  },
];
