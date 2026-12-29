import { Box3, TorusGeometry as Torus, type BufferAttribute, type BufferGeometry, type ColorRepresentation } from 'three';
import { Kit, type Baked, type Finish } from './kit';
import { FAMILIES } from './props-families';
import { SINGLES } from './props-singles';

/**
 * 처음부터 있던 가구 16종. 순서는 shared/furniture.ts의 KINDS와 같다.
 * 바닥 중심이 원점이고, 키는 약 1, 앞면은 +z(보는 사람 쪽)를 향한다.
 */
const WOOD = '#7a4a2c';
const DARK = '#4b2b20';
const BRASS = '#d9a441';
const CREAM = '#f0e2c0';

/** twin이면 한 군데만 다르게 만든다. 어디가 다른지는 KINDS의 looks에 적혀 있다. */
const CLASSICS: ((k: Kit, twin: boolean) => void)[] = [
  // 괘종시계
  (k, twin) =>
    k
      .box([0.56, 0.14, 0.4], DARK, [0, 0.07, 0])
      .box([0.42, 0.72, 0.3], WOOD, [0, 0.48, 0])
      .box([0.56, 0.44, 0.38], WOOD, [0, 1.02, 0])
      .slab([[-0.32, 0], [0.32, 0], [0, 0.24]], 0.36, DARK, [0, 1.25, 0])
      .tube(0.175, 0.175, 0.04, CREAM, [0, 1.03, 0.2], { turn: [Math.PI / 2, 0, 0], sides: 28 })
      .ring(0.18, 0.022, BRASS, [0, 1.03, 0.215], { finish: 'metal' })
      .box([0.03, 0.15, 0.015], '#2a1c1a', [0, 1.09, 0.225])
      .box([0.12, 0.034, 0.015], '#b0302a', [twin ? -0.055 : 0.055, 1.03, 0.225])
      .box([0.26, 0.52, 0.02], '#23171b', [0, 0.48, 0.15])
      .tube(0.012, 0.012, 0.32, BRASS, [0.03, 0.55, 0.17], { finish: 'metal', turn: [0, 0, 0.1] })
      .tube(0.075, 0.075, 0.025, BRASS, [0.05, 0.36, 0.175], { finish: 'metal', turn: [Math.PI / 2, 0, 0] })
      .ball(0.05, BRASS, [0, 1.52, 0], { finish: 'metal' }),
  // 금 간 거울
  (k) =>
    k
      .group({ turn: [-0.12, 0.12, 0] }, () => {
        k.tube(0.4, 0.4, 0.05, '#b8d4dd', [0, 0.78, 0], { turn: [Math.PI / 2, 0, 0], scale: [1, 1, 1.45], finish: 'metal', sides: 36 });
        k.add(ringShape(), BRASS, { at: [0, 0.78, 0.02], scale: [1, 1.45, 1] }, 'metal');
        // 한 점에서 뻗어 나간 금
        const hit = [0.08, 0.86];
        for (const path of [[[-0.08, 0.98], [-0.2, 1.2]], [[0.16, 1.05], [0.12, 1.28]], [[0.22, 0.8], [0.35, 0.86]], [[0.12, 0.66], [0.02, 0.5], [0.1, 0.3]], [[-0.1, 0.76], [-0.22, 0.8], [-0.36, 0.68]], [[0.2, 0.68], [0.28, 0.5]]])
          [hit, ...path].reduce(([x, y], [u, v]) => {
            k.box([0.016, Math.hypot(u - x, v - y) + 0.01, 0.012], '#1f2f3a', [(x + u) / 2, (y + v) / 2, 0.035], { turn: [0, 0, Math.atan2(x - u, v - y)], r: 0.002 });
            return [u, v];
          });
        k.ball(0.07, BRASS, [0, 1.42, 0.02], { finish: 'metal' });
      })
      .box([0.62, 0.07, 0.3], DARK, [0, 0.05, 0])
      .box([0.07, 0.8, 0.07], DARK, [-0.46, 0.44, -0.04])
      .box([0.07, 0.8, 0.07], DARK, [0.46, 0.44, -0.04]),
  // 축음기
  (k) =>
    k
      .box([0.62, 0.3, 0.54], WOOD, [0, 0.2, 0.06])
      .box([0.7, 0.07, 0.62], DARK, [0, 0.04, 0.06])
      .tube(0.24, 0.24, 0.035, '#1b1a22', [0, 0.38, 0.06], { sides: 30 })
      .tube(0.08, 0.08, 0.04, '#c84a3f', [0, 0.385, 0.06])
      .wire([[0.02, 0.4, 0.05], [0.26, 0.5, -0.14], [0.2, 0.74, -0.2], [0.04, 0.88, -0.08]], 0.035, BRASS, { finish: 'metal' })
      .lathe([[0.035, 0], [0.07, 0.12], [0.15, 0.24], [0.32, 0.36], [0.43, 0.4], [0.41, 0.41], [0.29, 0.38], [0.13, 0.26], [0.03, 0.02]], BRASS, [0.06, 0.82, -0.12], { turn: [0.95, 0, 0.2], finish: 'metal' })
      .box([0.16, 0.025, 0.025], BRASS, [0.38, 0.2, 0.06], { finish: 'metal' })
      .ball(0.04, '#2a1c1a', [0.46, 0.2, 0.06]),
  // 빈 새장 (쌍둥이에는 새가 있다)
  (k, twin) => {
    if (twin) {
      k.ball(0.14, '#3f8fd0', [0, 0.82, 0.05], { scale: [1, 1.15, 0.9] }).ball(0.1, '#3f8fd0', [0.05, 1, 0.08]);
      k.ball(0.022, '#17131c', [0.08, 1.02, 0.17]).slab([[0, -0.03], [0.09, 0], [0, 0.03]], 0.03, '#ffb23e', [0.13, 0.99, 0.1]);
      k.slab([[0, 0], [-0.2, -0.2], [-0.06, -0.14]], 0.04, '#2a6aa5', [-0.08, 0.78, 0.04]);
    }
    k.tube(0.4, 0.42, 0.07, BRASS, [0, 0.36, 0], { finish: 'metal', sides: 26 });
    k.tube(0.03, 0.05, 0.3, DARK, [0, 0.17, 0]).tube(0.22, 0.26, 0.05, DARK, [0, 0.03, 0]);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const [x, z] = [Math.cos(a), Math.sin(a)];
      k.wire([[x * 0.38, 0.38, z * 0.38], [x * 0.39, 0.85, z * 0.39], [x * 0.28, 1.12, z * 0.28], [0, 1.25, 0]], 0.014, BRASS, { finish: 'metal' });
    }
    k.ring(0.39, 0.016, BRASS, [0, 0.7, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
    k.ring(0.07, 0.018, BRASS, [0, 1.33, 0], { finish: 'metal' });
    k.tube(0.015, 0.015, 0.5, WOOD, [0, 0.66, 0], { turn: [0, 0, Math.PI / 2] });
  },
  // 세 갈래 촛대 (쌍둥이는 가운데 초가 꺼져 있다)
  (k, twin) => {
    k.lathe([[0.27, 0], [0.24, 0.05], [0.08, 0.1], [0.045, 0.2], [0.09, 0.32], [0.04, 0.4], [0.04, 0.72], [0, 0.74]], BRASS, [0, 0, 0], { finish: 'metal' });
    k.wire([[-0.38, 0.8, 0], [-0.36, 0.62, 0], [-0.18, 0.55, 0], [0, 0.58, 0], [0.18, 0.55, 0], [0.36, 0.62, 0], [0.38, 0.8, 0]], 0.032, BRASS, { finish: 'metal' });
    for (const [x, y] of [[-0.38, 0.82], [0, 0.78], [0.38, 0.82]]) {
      k.tube(0.1, 0.06, 0.05, BRASS, [x, y, 0], { finish: 'metal' }).tube(0.055, 0.06, 0.26, CREAM, [x, y + 0.15, 0]);
      if (twin && x === 0) continue;
      k.ball(0.05, '#ffcf6b', [x, y + 0.36, 0], { scale: [1, 1.9, 1], finish: 'glow' }).ball(0.024, '#fff6d8', [x, y + 0.34, 0.03], { scale: [1, 1.8, 1], finish: 'glow' });
    }
  },
  // 찻주전자
  (k) =>
    k
      .tube(0.42, 0.42, 0.045, WOOD, [0, 0.4, 0], { sides: 28 })
      .tube(0.04, 0.05, 0.38, DARK, [0, 0.2, 0])
      .tube(0.2, 0.24, 0.04, DARK, [0, 0.02, 0])
      .lathe([[0, 0], [0.16, 0], [0.29, 0.13], [0.3, 0.24], [0.2, 0.37], [0.11, 0.4], [0, 0.4]], '#4f9aa0', [0, 0.43, 0])
      .lathe([[0.13, 0], [0.1, 0.05], [0.025, 0.07], [0.05, 0.12], [0, 0.15]], '#e9d9ae', [0, 0.83, 0])
      .wire([[0.24, 0.55, 0], [0.4, 0.62, 0], [0.46, 0.8, 0]], 0.045, '#4f9aa0')
      .ring(0.13, 0.03, '#4f9aa0', [-0.3, 0.65, 0], { arc: Math.PI * 1.3, turn: [0, 0, 1.9] })
      .ring(0.296, 0.014, '#e9d9ae', [0, 0.63, 0], { turn: [Math.PI / 2, 0, 0] }),
  // 흔들의자
  (k) => {
    for (const x of [-0.27, 0.27]) {
      k.wire([[x, 0.12, 0.5], [x, 0.03, 0.2], [x, 0.03, -0.15], [x, 0.16, -0.5]], 0.032, DARK);
      k.box([0.05, 0.42, 0.05], WOOD, [x, 0.24, 0.24]).box([0.05, 0.95, 0.05], WOOD, [x, 0.55, -0.26], { turn: [-0.18, 0, 0] });
      k.box([0.07, 0.045, 0.52], WOOD, [x, 0.65, 0]).box([0.04, 0.22, 0.04], WOOD, [x, 0.55, 0.2]);
    }
    k.box([0.6, 0.06, 0.56], WOOD, [0, 0.42, 0]).box([0.5, 0.08, 0.46], '#b4463f', [0, 0.48, 0.02], { r: 0.04 });
    for (const x of [-0.15, 0, 0.15]) k.box([0.045, 0.5, 0.03], WOOD, [x, 0.76, -0.31], { turn: [-0.18, 0, 0] });
    k.box([0.62, 0.13, 0.05], WOOD, [0, 1.02, -0.36], { turn: [-0.18, 0, 0], r: 0.025 });
  },
  // 우산꽂이 (우산이 셋, 쌍둥이는 둘)
  (k, twin) => {
    k.lathe([[0.2, 0], [0.24, 0.05], [0.22, 0.25], [0.28, 0.5], [0.3, 0.52], [0.24, 0.5], [0.2, 0.3], [0, 0.3]], '#476a9c', [0, 0, 0]);
    k.ring(0.232, 0.022, BRASS, [0, 0.16, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
    const umbrella = (x: number, z: number, tilt: number, color: string) =>
      k.group({ at: [x, 0.3, z], turn: [z * 1.2, 0, tilt] }, () => {
        k.lathe([[0.012, 0], [0.09, 0.42], [0.05, 0.52], [0.016, 0.55]], color, [0, 0, 0], { sides: 8 });
        k.wire([[0, 0.5, 0], [0, 0.82, 0], [0.05, 0.93, 0], [0.12, 0.9, 0], [0.13, 0.82, 0]], 0.022, DARK);
      });
    umbrella(-0.08, 0.05, 0.28, '#c8483f');
    umbrella(0.09, 0.06, -0.24, '#e2b04a');
    if (!twin) umbrella(0, -0.1, 0.02, '#3c9384');
  },
  // 피아노
  (k) => {
    k.box([1.12, 0.82, 0.36], '#33202a', [0, 0.5, -0.12]).box([1.18, 0.06, 0.44], '#4b2d38', [0, 0.94, -0.1]);
    k.box([1.12, 0.12, 0.34], '#33202a', [0, 0.5, 0.18]).box([1, 0.035, 0.2], CREAM, [0, 0.575, 0.22], { r: 0.008 });
    for (let i = 0; i < 9; i++) if (i % 7 !== 2 && i % 7 !== 6) k.box([0.05, 0.035, 0.12], '#18131c', [-0.42 + i * 0.105, 0.6, 0.18], { r: 0.006 });
    k.box([0.08, 0.46, 0.08], '#4b2d38', [-0.48, 0.23, 0.28]).box([0.08, 0.46, 0.08], '#4b2d38', [0.48, 0.23, 0.28]);
    k.box([0.44, 0.26, 0.02], CREAM, [0, 0.76, 0.08], { turn: [-0.2, 0, 0] });
    for (const x of [-0.44, 0.44]) k.tube(0.035, 0.04, 0.16, CREAM, [x, 1.04, -0.08]).ball(0.035, '#ffcf6b', [x, 1.16, -0.08], { scale: [1, 1.7, 1], finish: 'glow' });
  },
  // 지구본
  (k) => {
    k.lathe([[0.28, 0], [0.26, 0.05], [0.07, 0.1], [0.045, 0.3], [0, 0.32]], DARK, [0, 0, 0]);
    k.group({ at: [0, 0.75, 0], turn: [0, 0.4, 0.4] }, () => {
      k.ball(0.36, '#3f86a8');
      const land = (lat: number, lon: number, w: number, h: number) =>
        k.ball(0.18, '#c9b562', [Math.cos(lat) * Math.sin(lon) * 0.235, Math.sin(lat) * 0.235, Math.cos(lat) * Math.cos(lon) * 0.235], { scale: [w, h, 0.85], turn: [-lat, lon, 0] });
      land(0.5, -0.5, 1, 0.75);
      land(-0.4, -0.2, 0.62, 0.95);
      land(0.45, 0.9, 1.05, 0.7);
      land(-0.35, 1.2, 0.6, 0.55);
      land(0.3, 2.6, 1, 0.8);
      k.ring(0.42, 0.024, BRASS, [0, 0, 0], { finish: 'metal' }).ball(0.04, BRASS, [0, 0.42, 0], { finish: 'metal' });
    });
  },
  // 인형의 집 (쌍둥이는 굴뚝이 없다)
  (k, twin) => {
    k.box([0.86, 0.68, 0.5], '#e3a7a0', [0, 0.38, 0], { r: 0.015 }).box([0.96, 0.06, 0.6], CREAM, [0, 0.03, 0]);
    k.slab([[-0.56, 0], [0.56, 0], [0, 0.46]], 0.56, '#5c4a7d', [0, 0.72, 0]);
    if (!twin) k.box([0.16, 0.46, 0.16], '#c2503f', [0.32, 1.1, -0.04]).box([0.21, 0.06, 0.21], CREAM, [0.32, 1.34, -0.04]);
    for (const [x, y] of [[-0.24, 0.55], [0.24, 0.55], [-0.24, 0.24]]) {
      k.box([0.2, 0.2, 0.03], CREAM, [x, y, 0.25], { r: 0.008 }).box([0.14, 0.14, 0.03], '#ffd57c', [x, y, 0.258], { r: 0.004, finish: 'glow' });
      k.box([0.015, 0.14, 0.02], CREAM, [x, y, 0.272], { r: 0.002 });
    }
    k.box([0.18, 0.34, 0.04], '#3b7f86', [0.24, 0.23, 0.25], { r: 0.02 }).ball(0.018, BRASS, [0.29, 0.22, 0.28], { finish: 'metal' });
    k.tube(0.07, 0.07, 0.03, '#ffd57c', [0, 0.88, 0.29], { turn: [Math.PI / 2, 0, 0], finish: 'glow' });
  },
  // 선인장 (팔이 둘, 쌍둥이는 하나)
  (k, twin) => {
    k.lathe([[0.18, 0], [0.26, 0.3], [0.3, 0.31], [0.3, 0.38], [0.24, 0.38], [0.22, 0.33], [0, 0.33]], '#c56a43', [0, 0, 0]);
    const G = '#4f9a5b';
    const pillar = (x: number, y: number, r: number, h: number) =>
      k.lathe([[r * 0.85, 0], [r, h * 0.3], [r, h * 0.75], [r * 0.7, h * 0.94], [0, h]], G, [x, y, 0], { sides: 10 });
    pillar(0, 0.33, 0.16, 0.9);
    if (!twin) k.wire([[0.1, 0.62, 0], [0.32, 0.62, 0], [0.36, 0.72, 0]], 0.085, G);
    k.wire([[-0.1, 0.76, 0], [-0.29, 0.76, 0], [-0.33, 0.85, 0]], 0.075, G);
    if (!twin) pillar(0.36, 0.68, 0.09, 0.34);
    pillar(-0.33, 0.82, 0.08, 0.28);
    for (const [x, y] of twin ? [[0, 1.24]] : [[0, 1.24], [0.36, 1.03]]) for (let i = 0; i < 5; i++) k.ball(0.045, '#ef7d92', [x + Math.cos(i * 1.257) * 0.055, y, Math.sin(i * 1.257) * 0.055]);
    for (let i = 0; i < 14; i++) k.tube(0.002, 0.007, 0.06, CREAM, [Math.sin(i * 2.4) * 0.16, 0.45 + i * 0.045, Math.abs(Math.cos(i * 2.4)) * 0.16], { turn: [Math.PI / 2, 0, 0], sides: 4 });
  },
  // 기사 투구 (쌍둥이는 깃털 장식이 없다)
  (k, twin) => {
    k.box([0.48, 0.42, 0.48], DARK, [0, 0.21, 0]).box([0.56, 0.06, 0.56], WOOD, [0, 0.44, 0]);
    k.lathe([[0.27, 0], [0.24, 0.12], [0.29, 0.34], [0.27, 0.52], [0.16, 0.65], [0, 0.69]], '#aab6c6', [0, 0.47, 0], { finish: 'metal' });
    k.box([0.4, 0.055, 0.1], '#14121c', [0, 0.87, 0.235], { turn: [0.05, 0, 0] });
    k.box([0.045, 0.62, 0.05], BRASS, [0, 0.82, 0.265], { finish: 'metal', turn: [-0.05, 0, 0] });
    for (const x of [-0.13, 0.13]) for (const y of [0.62, 0.69, 0.76]) k.ball(0.02, '#14121c', [x, y, 0.255]);
    if (!twin) for (let i = 0; i < 6; i++) k.ball(0.1, '#cf463f', [0, 1.2 + Math.sin(i * 0.55) * 0.1, 0.12 - i * 0.09], { scale: [0.6, 1.2, 1] });
    k.ring(0.275, 0.025, BRASS, [0, 0.5, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
  },
  // 망원경
  (k) => {
    for (const a of [0.4, 2.5, 4.6]) k.wire([[0, 0.62, 0], [Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36]], 0.028, WOOD);
    k.ball(0.07, BRASS, [0, 0.64, 0], { finish: 'metal' });
    k.group({ at: [0, 0.78, 0], turn: [0, 0.25, -0.98] }, () => {
      k.tube(0.13, 0.11, 0.42, '#3d5f80', [0, 0.26, 0]).tube(0.09, 0.08, 0.34, BRASS, [0, -0.1, 0], { finish: 'metal' }).tube(0.055, 0.065, 0.2, '#2b1c20', [0, -0.34, 0]);
      k.ring(0.13, 0.025, BRASS, [0, 0.47, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' }).tube(0.115, 0.115, 0.01, '#bfeaf2', [0, 0.475, 0], { finish: 'glow' });
    });
  },
  // 어항 (물고기가 하나, 쌍둥이는 둘)
  (k, twin) => {
    if (twin) k.ball(0.085, '#ff5a4a', [0.08, 0.84, 0.1], { scale: [1.35, 0.95, 0.7] }).slab([[0, 0], [0.14, 0.09], [0.1, 0], [0.14, -0.09]], 0.02, '#ff8f7a', [0.18, 0.84, 0.1]);
    k.box([0.58, 0.36, 0.5], WOOD, [0, 0.18, 0]).box([0.68, 0.05, 0.6], DARK, [0, 0.38, 0]);
    k.lathe([[0.17, 0], [0.33, 0.14], [0.37, 0.3], [0.31, 0.47], [0.22, 0.55], [0.26, 0.59]], '#cdeef2', [0, 0.41, 0], { finish: 'glass' });
    k.lathe([[0, 0.02], [0.16, 0.02], [0.32, 0.14], [0.35, 0.3], [0.32, 0.4], [0, 0.4]], '#4aa3bd', [0, 0.41, 0], { finish: 'glass' });
    k.tube(0.2, 0.17, 0.06, '#e8cf94', [0, 0.46, 0]);
    k.ball(0.105, '#ff8a3c', [-0.02, 0.68, 0.06], { scale: [1.35, 0.95, 0.7] }).slab([[0, 0], [0.17, 0.1], [0.13, 0], [0.17, -0.1]], 0.02, '#ffab5e', [0.1, 0.68, 0.06]);
    k.ball(0.02, '#17131c', [-0.12, 0.71, 0.12]);
    k.wire([[0.14, 0.48, -0.1], [0.18, 0.6, -0.12], [0.12, 0.74, -0.1]], 0.02, '#3f9a62').wire([[-0.16, 0.48, -0.1], [-0.2, 0.58, -0.1], [-0.15, 0.68, -0.12]], 0.02, '#3f9a62');
  },
  // 재봉틀
  (k) => {
    k.box([0.98, 0.06, 0.5], WOOD, [0, 0.52, 0]);
    for (const x of [-0.38, 0.38]) k.wire([[x, 0.5, -0.18], [x * 0.7, 0.26, 0], [x, 0, 0.2]], 0.028, '#23202c').wire([[x, 0.5, 0.18], [x * 0.7, 0.26, 0], [x, 0, -0.2]], 0.028, '#23202c');
    k.box([0.72, 0.06, 0.26], '#23202c', [0, 0.58, 0]).box([0.15, 0.34, 0.2], '#23202c', [0.24, 0.76, 0], { r: 0.05 }).box([0.62, 0.14, 0.18], '#23202c', [0.02, 0.94, 0], { r: 0.06 });
    k.box([0.13, 0.22, 0.17], '#23202c', [-0.24, 0.86, 0], { r: 0.04 }).tube(0.012, 0.008, 0.16, '#dfe6ee', [-0.24, 0.68, 0], { finish: 'metal' });
    k.tube(0.14, 0.14, 0.05, BRASS, [0.4, 0.9, 0], { turn: [0, 0, Math.PI / 2], finish: 'metal' }).ring(0.05, 0.012, BRASS, [0.05, 0.94, 0.1], { finish: 'metal' });
    k.tube(0.05, 0.05, 0.12, '#c8483f', [0.08, 1.07, 0]).box([0.34, 0.02, 0.36], '#d8748c', [-0.3, 0.62, 0.1], { turn: [0, 0.3, 0] });
  },
];

function ringShape(): BufferGeometry {
  return new Torus(0.41, 0.045, 10, 40);
}


/** 나무 색이면 나뭇결이 있는 재질로 만든다. */
class PropKit extends Kit {
  protected finishOf(color: ColorRepresentation): Finish {
    return color === WOOD || color === DARK ? 'wood' : 'matte';
  }
}

const baked = new Map<string, Baked>();
/** 가구 하나를 만들어 굳힌다. 한 번 만든 것은 다시 쓴다. */
function bake(id: number, detail: 'high' | 'low'): Baked {
  const key = `${id}:${detail}`;
  let model = baked.get(key);
  if (!model) {
    const k = new PropKit(detail);
    const [kind, look] = [id >> 2, id & 3];
    if (kind < CLASSICS.length) CLASSICS[kind](k, look === 1);
    else if (kind < CLASSICS.length + FAMILIES.length) FAMILIES[kind - CLASSICS.length](k, (look & 1) === 1, look > 1);
    else SINGLES[kind - CLASSICS.length - FAMILIES.length](k);
    model = k.bake(detail === 'high');
    baked.set(key, model);
  }
  return model;
}

/** 가구를 방 크기에 맞출 때 쓰는 원래 크기 */
export function propBox(id: number): Box3 {
  const box = new Box3();
  for (const g of bake(id, 'high').parts.values()) box.union(new Box3().setFromBufferAttribute(g.attributes.position as BufferAttribute));
  return box;
}

/** 여러 가구를 한 묶음에 넣을 수 있도록 모형을 kit에 더하기만 한다. */
export function addProp(k: Kit, id: number, at: [number, number, number] = [0, 0, 0], scale = 1, turn = 0, detail: 'high' | 'low' = 'high'): void {
  k.absorb(bake(id, detail), { at, scale, turn: [0, turn, 0] });
}
