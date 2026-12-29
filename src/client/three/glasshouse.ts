import * as THREE from 'three';
import { type Kit, seeded } from './kit';
import { around, type V3 } from './props-families';
import { floorTexture, petal, TILE } from './room';

const HALF = TILE / 2;
const WALL = 0.11;
const BRASS = '#d9a441';

export type Flora = 'lily' | 'fern' | 'orchid';
export interface GardenTheme {
  flora: Flora;
  stone: string;
  cap: string;
  iron: string;
  glass: string;
  base: string;
  sky: [string, string];
  greens: string[];
  blooms: string[];
  floor: () => THREE.CanvasTexture;
}

type C = CanvasRenderingContext2D;
const moss = (c: C, s: number, rnd: () => number, clumps: number, reach: number) => {
  for (let i = 0; i < clumps; i++) {
    const along = rnd() * s;
    const near = rnd() ** 2 * s * reach;
    const [x, y] = [[along, near], [along, s - near], [near, along], [s - near, along]][i % 4];
    const q = 6 + rnd() * 15;
    for (let j = 0; j < 30; j++) {
      const [a, d] = [rnd() * 6.28, Math.sqrt(rnd()) * q];
      c.fillStyle = `rgba(${50 + rnd() * 70},${100 + rnd() * 75},${50 + rnd() * 30},.72)`;
      c.beginPath();
      c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1 + rnd() * 2.6, 0, 7);
      c.fill();
    }
  }
};

/** 수련 온실: 물빛 부채 모자이크와 가운데의 수련 */
const lilyFloor = () =>
  floorTexture((c, s, rnd) => {
    c.fillStyle = '#1d4b52';
    c.fillRect(0, 0, s, s);
    const r = s / 9;
    for (let row = -1; row < 20; row++)
      for (let col = -1; col < 11; col++) {
        const x = col * r + (row % 2 ? r / 2 : 0);
        const y = row * r * 0.5;
        for (let k = 4; k > 0; k--) {
          c.fillStyle = k === 4 ? '#17393f' : `hsl(${178 + rnd() * 16},${34 + rnd() * 12}%,${[0, 74, 58, 45][k] + rnd() * 6}%)`;
          c.beginPath();
          c.arc(x, y, (r / 2) * (k / 4) * 1.02, 0, 7);
          c.fill();
        }
        c.fillStyle = rnd() < 0.2 ? '#e4bc68' : '#eef3e2';
        c.beginPath();
        c.arc(x, y - 2, 3.2, 0, 7);
        c.fill();
      }
    c.save();
    c.translate(s / 2, s / 2);
    c.fillStyle = '#123a44';
    c.beginPath();
    c.arc(0, 0, s * 0.215, 0, 7);
    c.fill();
    c.strokeStyle = '#d9b05a';
    c.lineWidth = 6;
    c.stroke();
    for (const [n, w, l, a, b] of [[10, 22, 96, '#d9788f', '#f0a9b4'], [8, 19, 70, '#f3c1c8', '#fbe2df'], [6, 13, 44, '#fff3e4', '#ffe2b8']] as [number, number, number, string, string][])
      for (let i = 0; i < n; i++) {
        c.rotate((Math.PI * 2) / n);
        c.fillStyle = i % 2 ? a : b;
        petal(c, w, l);
        c.fill();
        c.strokeStyle = 'rgba(90,30,50,.45)';
        c.lineWidth = 1.2;
        c.stroke();
      }
    c.fillStyle = '#f0c04c';
    c.beginPath();
    c.arc(0, 0, 11, 0, 7);
    c.fill();
    c.restore();
    moss(c, s, rnd, 44, 0.13);
  }, 21);

/** 고사리 온실: 울퉁불퉁한 판석 사이로 이끼와 잔풀 */
const fernFloor = () =>
  floorTexture((c, s, rnd) => {
    c.fillStyle = '#2a3b26';
    c.fillRect(0, 0, s, s);
    const n = 5;
    const w = s / n;
    for (let i = 0; i < 700; i++) {
      c.fillStyle = `rgba(${60 + rnd() * 60},${100 + rnd() * 70},${40 + rnd() * 30},.7)`;
      c.beginPath();
      c.arc(rnd() * s, rnd() * s, 1 + rnd() * 3.2, 0, 7);
      c.fill();
    }
    const jitter = Array.from({ length: (n + 1) ** 2 }, (_, i) => [(i % (n + 1)) * w + (rnd() - 0.5) * w * 0.34, Math.floor(i / (n + 1)) * w + (rnd() - 0.5) * w * 0.34]);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const q = [0, 1, n + 2, n + 1].map((d) => jitter[y * (n + 1) + x + d]);
        const mid = q.reduce((m, p) => [m[0] + p[0] / 4, m[1] + p[1] / 4], [0, 0]);
        const path = (shrink: number, dx = 0, dy = 0) => {
          const p = q.map(([a, b]) => [mid[0] + (a - mid[0]) * shrink + dx, mid[1] + (b - mid[1]) * shrink + dy]);
          c.beginPath();
          c.moveTo((p[3][0] + p[0][0]) / 2, (p[3][1] + p[0][1]) / 2);
          p.forEach((a, i) => c.quadraticCurveTo(a[0], a[1], (a[0] + p[(i + 1) % 4][0]) / 2, (a[1] + p[(i + 1) % 4][1]) / 2));
        };
        path(1.02, 2.5, 4);
        c.fillStyle = 'rgba(8,16,8,.6)';
        c.fill();
        const v = 112 + rnd() * 42;
        path(1);
        const g = c.createLinearGradient(mid[0] - w / 2, mid[1] - w / 2, mid[0] + w / 2, mid[1] + w / 2);
        g.addColorStop(0, `rgb(${v + 38},${v + 34},${v + 8})`);
        g.addColorStop(1, `rgb(${v - 28},${v - 22},${v - 34})`);
        c.fillStyle = g;
        c.fill();
        c.save();
        c.clip();
        for (let i = 0; i < 70; i++) {
          c.fillStyle = i % 2 ? 'rgba(255,250,220,.12)' : 'rgba(30,34,20,.16)';
          c.beginPath();
          c.ellipse(mid[0] + (rnd() - 0.5) * w * 1.2, mid[1] + (rnd() - 0.5) * w * 1.2, 1 + rnd() * 6, 1 + rnd() * 3, rnd() * 3, 0, 7);
          c.fill();
        }
        // 돌에 남은 고사리 화석
        if ((x + y * 2) % 4 === 1) {
          c.translate(mid[0], mid[1]);
          c.rotate(rnd() * 6);
          c.strokeStyle = 'rgba(52,58,34,.75)';
          c.lineWidth = 2.4;
          c.beginPath();
          c.moveTo(0, -30);
          c.lineTo(0, 30);
          for (let k = 0; k < 8; k++) for (const d of [-1, 1]) {
            c.moveTo(0, 26 - k * 7);
            c.lineTo(d * (17 - k * 1.8), 18 - k * 7);
          }
          c.stroke();
        }
        c.restore();
      }
    moss(c, s, rnd, 80, 0.2);
  }, 33);

/** 유리 돔: 흑백 대리석과 놋쇠 상감의 해시계 */
const domeFloor = () =>
  floorTexture((c, s, rnd) => {
    const n = 8;
    const w = s / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const light = (x + y) % 2 === 0;
        const v = rnd() * 12;
        c.fillStyle = light ? `rgb(${226 + v},${218 + v},${208 + v})` : `rgb(${58 + v},${54 + v},${84 + v})`;
        c.fillRect(x * w, y * w, w, w);
        c.save();
        c.beginPath();
        c.rect(x * w, y * w, w, w);
        c.clip();
        c.strokeStyle = light ? 'rgba(130,116,140,.35)' : 'rgba(200,196,230,.24)';
        for (let i = 0; i < 4; i++) {
          c.lineWidth = 0.6 + rnd() * 1.8;
          c.beginPath();
          const [a, b] = [x * w + rnd() * w, y * w];
          c.moveTo(a, b);
          c.bezierCurveTo(a + (rnd() - 0.5) * w, b + w * 0.3, a + (rnd() - 0.5) * w * 1.6, b + w * 0.6, a + (rnd() - 0.5) * w * 2, b + w);
          c.stroke();
        }
        c.restore();
        c.fillStyle = 'rgba(255,255,255,.25)';
        c.fillRect(x * w, y * w, w, 1.4);
        c.fillStyle = 'rgba(10,6,24,.4)';
        c.fillRect(x * w, y * w + w - 1.6, w, 1.6);
      }
    c.save();
    c.translate(s / 2, s / 2);
    c.fillStyle = '#2b2a50';
    c.beginPath();
    c.arc(0, 0, s * 0.27, 0, 7);
    c.fill();
    c.strokeStyle = c.fillStyle = '#dfb65e';
    for (const [q, l] of [[0.27, 6], [0.25, 1.6], [0.17, 2.4]]) {
      c.lineWidth = l;
      c.beginPath();
      c.arc(0, 0, s * q, 0, 7);
      c.stroke();
    }
    for (let i = 0; i < 24; i++) {
      c.rotate(Math.PI / 12);
      c.fillRect(-1.2, -s * 0.25, 2.4, i % 2 ? s * 0.07 : s * 0.03);
    }
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6);
      c.fillStyle = i % 2 ? '#c986c0' : '#f0d9f0';
      petal(c, i % 2 ? 15 : 10, i % 2 ? 82 : 60);
      c.fill();
    }
    c.fillStyle = '#ffe9ae';
    c.beginPath();
    c.arc(0, 0, 12, 0, 7);
    c.fill();
    c.restore();
    moss(c, s, rnd, 22, 0.07);
  }, 45);

export const GARDENS: GardenTheme[] = [
  { flora: 'lily', stone: '#6f958e', cap: '#b9c9b4', iron: '#2f6f6a', glass: '#8fe0dc', base: '#35564f', sky: ['#1c4a58', '#081a26'], greens: ['#4f9a62', '#74b86a', '#357a56'], blooms: ['#f2a7b8', '#fff0ea', '#e56f8f'], floor: lilyFloor },
  { flora: 'fern', stone: '#7f8262', cap: '#b3b184', iron: '#4b5a34', glass: '#c8e6a0', base: '#4a4b32', sky: ['#24452f', '#08170f'], greens: ['#5e9a3c', '#86b94c', '#3e7634'], blooms: ['#ffd36b', '#ff9a4c', '#fff1c0'], floor: fernFloor },
  { flora: 'orchid', stone: '#877c9e', cap: '#c3b4cf', iron: '#4a4480', glass: '#c9b8f4', base: '#433c62', sky: ['#33306e', '#0c0a20'], greens: ['#4c9478', '#6fb58c', '#36745f'], blooms: ['#c77fd6', '#f2d6f7', '#7f8bf0'], floor: domeFloor },
];

const floors = new Map<number, THREE.MeshStandardMaterial>();
export function gardenFloor(section: number): THREE.MeshStandardMaterial {
  let m = floors.get(section);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ map: GARDENS[section].floor(), roughness: 0.42 });
    m.userData.shared = true;
    floors.set(section, m);
  }
  return m;
}

/** 앞뒤가 모두 보이는, 살짝 휜 잎 */
const blades = new Map<number, THREE.BufferGeometry>();
function bladeShape(bend: number): THREE.BufferGeometry {
  let g = blades.get(bend);
  if (g) return g;
  const rows = [[0, 0.12], [0.25, 0.85], [0.55, 1], [0.8, 0.6], [1, 0]];
  const at = (t: number, w: number, s: number): V3 => [s * w * 0.5, t * Math.cos(bend * t), t * Math.sin(bend * t) + Math.abs(s) * w * 0.1];
  const p: number[] = [];
  const tri = (a: V3, b: V3, c: V3) => p.push(...a, ...b, ...c, ...a, ...c, ...b);
  for (let i = 0; i < rows.length - 1; i++)
    for (const s of [-1, 1]) {
      const [a, b, c, d] = [at(rows[i][0], 0, 0), at(rows[i][0], rows[i][1], s), at(rows[i + 1][0], 0, 0), at(rows[i + 1][0], rows[i + 1][1], s)];
      tri(a, b, c);
      tri(b, d, c);
    }
  g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  blades.set(bend, g);
  return g;
}
/** 뿌리가 at에 있고 +y로 자라 turn만큼 기운 잎 */
export const blade = (k: Kit, at: V3, turn: V3, length: number, width: number, color: string, bend = 0.8) => k.add(bladeShape(bend), color, { at, turn, scale: [width, length, length] }, 'cloth');

/** 고사리 한 포기 */
export function fern(k: Kit, at: V3, size: number, greens: string[], fronds = 7, seed = 1): void {
  const rnd = seeded(seed);
  for (let f = 0; f < fronds; f++) {
    const a = (f / fronds) * Math.PI * 2 + rnd() * 0.5;
    const long = size * (0.8 + rnd() * 0.4);
    const path = [0, 0.25, 0.5, 0.75, 1].map((t): V3 => [at[0] + Math.sin(a) * long * t * 0.8, at[1] + long * (0.95 * t - 0.75 * t * t) * 1.5, at[2] + Math.cos(a) * long * t * 0.8]);
    k.wire(path, size * 0.022, greens[2]);
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      const j = Math.min(3, Math.floor(t * 4));
      const u = t * 4 - j;
      const p = path[j].map((v, d) => v + (path[j + 1][d] - v) * u) as V3;
      const w = size * 0.34 * Math.sin(Math.PI * (0.18 + t * 0.78));
      for (const s of [-1, 1]) blade(k, p, [1.35, a + s * 1.15, 0], w, w * 0.42, greens[(f + i) % 2], 0.5);
    }
    blade(k, path[4], [1.9, a, 0], size * 0.14, size * 0.05, greens[1], 0.4);
  }
}

export function lilyPad(k: Kit, at: V3, r: number, greens: string[], bloom?: string, turn = 0): void {
  k.group({ at, turn: [0, turn, 0] }, () => {
    k.lathe([[0, 0], [r * 0.94, 0.004], [r, 0.022], [r * 0.95, 0.018], [0, 0.011]], greens[0], [0, 0, 0], { sides: 22, from: 0.24, sweep: Math.PI * 2 - 0.48, finish: 'cloth' });
    for (let i = 0; i < 7; i++) {
      const a = 0.55 + i * 0.86;
      k.wire([[0, 0.013, 0], [Math.sin(a) * r * 0.86, 0.017, Math.cos(a) * r * 0.86]], 0.003, greens[1]);
    }
    if (bloom) flower(k, [0, 0.02, 0], r * 0.62, bloom);
  });
}
/** 겹꽃잎 수련 */
export function flower(k: Kit, at: V3, size: number, color: string, heart = '#ffd458'): void {
  k.group({ at }, () => {
    for (const [n, lean, len] of [[8, 1.15, 1], [7, 0.72, 0.86], [5, 0.34, 0.68]]) around(n, (_x, _z, a) => blade(k, [0, 0.005, 0], [lean, a + lean, 0], size * len, size * 0.36, color, -0.7));
    k.ball(size * 0.17, heart, [0, size * 0.18, 0], { finish: 'cloth' });
  });
}
/** 휜 줄기에 매달린 난초 */
export function orchid(k: Kit, at: V3, size: number, greens: string[], color: string, turn = 0): void {
  k.group({ at, turn: [0, turn, 0] }, () => {
    for (let i = 0; i < 5; i++) blade(k, [0, 0, 0], [0.9 + (i % 2) * 0.2, i * 1.26, 0], size * 0.55, size * 0.16, greens[i % 3], 0.9);
    const stem: V3[] = [[0, 0, 0], [size * 0.03, size * 0.45, 0], [size * 0.16, size * 0.82, 0], [size * 0.42, size * 0.92, 0], [size * 0.62, size * 0.76, 0]];
    k.wire(stem, size * 0.017, greens[2]);
    [[0.2, 0.86], [0.34, 0.93], [0.48, 0.89], [0.6, 0.78]].forEach(([x, y], i) => {
      const q = size * (0.15 - i * 0.017);
      k.group({ at: [x * size, (y - 0.05) * size, size * 0.03], turn: [0.2, 0.2, 0] }, () => {
        for (const a of [0, 2.09, 4.19]) blade(k, [0, 0, 0], [0.25, 0, a], q, q * 0.55, color, 0.4);
        for (const a of [1.2, -1.2]) blade(k, [0, 0, 0.004], [0.2, 0, a], q * 1.05, q * 0.95, color, 0.4);
        blade(k, [0, 0, 0.008], [0.6, 0, Math.PI], q * 0.55, q * 0.5, '#ffe9a0', 0.9);
        k.ball(q * 0.13, '#a8325c', [0, 0, q * 0.16]);
      });
    });
  });
}
export function pot(k: Kit, at: V3, r: number, color: string): void {
  k.lathe([[0, 0], [r * 0.68, 0], [r * 0.9, r * 1.1], [r * 1.05, r * 1.14], [r * 1.05, r * 1.42], [r * 0.9, r * 1.42], [r * 0.85, r * 1.2], [0, r * 1.2]], color, at, { finish: 'china', sides: 22 });
  k.ring(r * 0.86, r * 0.05, '#f1e6c8', [at[0], at[1] + r * 0.8, at[2]], { turn: [Math.PI / 2, 0, 0] });
}

export interface GlassRoom {
  exits: number;
  seed: number;
  /** 물때가 앉은 방인지 */
  stained: boolean;
  /** 도면용: 낮고 단순하게 */
  chart?: boolean;
}

/** 무쇠 창살과 유리로 두른 온실 한 칸. 바닥 윗면이 y=0이다. */
export function addGlassRoom(k: Kit, theme: GardenTheme, at: V3, room: GlassRoom): void {
  const rnd = seeded(room.seed + 5);
  const heights = room.chart ? [0.34, 0.34, 0.34, 0.34] : [1.02, 0.66, 0.14, 0.66];
  k.group({ at }, () => {
    k.box([TILE, 0.26, TILE], theme.base, [0, -0.145, 0], { r: 0.05, finish: 'cloth' });
    k.box([TILE + 0.05, 0.05, TILE + 0.05], theme.cap, [0, -0.06, 0], { r: 0.02 });
    if (!room.chart) masonry(k, theme, rnd);
    for (let side = 0; side < 4; side++) {
      const open = (room.exits & (1 << side)) !== 0;
      const h = heights[side];
      k.group({ turn: [0, [0, -Math.PI / 2, Math.PI, Math.PI / 2][side], 0] }, () => {
        const z = -HALF + WALL / 2;
        if (!open) return panel(k, theme, 0, TILE, h, z, room);
        const gap = 0.72;
        const w = (TILE - gap) / 2;
        panel(k, theme, -(gap + w) / 2, w, h, z, room);
        panel(k, theme, (gap + w) / 2, w, h, z, room);
        archway(k, theme, gap, h, z, room);
      });
    }
    if (room.chart) return;
    for (const [x, z, h] of [[-1, -1, 1.1], [1, -1, 1.1], [-1, 1, 0.72], [1, 1, 0.72]]) {
      const [px, pz] = [x * (HALF - 0.055), z * (HALF - 0.055)];
      k.lathe([[0, 0], [0.085, 0], [0.09, 0.05], [0.05, 0.1], [0.038, 0.16], [0.034, h - 0.08], [0.06, h - 0.02], [0.07, h], [0.03, h + 0.03], [0, h + 0.03]], theme.iron, [px, 0, pz], { finish: 'metal', sides: 14 });
      k.ring(0.043, 0.012, BRASS, [px, 0.17, pz], { turn: [Math.PI / 2, 0, 0], finish: 'metal' }).lathe([[0.02, 0], [0.05, 0.035], [0.03, 0.08], [0.045, 0.1], [0, 0.17]], BRASS, [px, h + 0.02, pz], { finish: 'metal', sides: 12 });
    }
    greenery(k, theme, rnd, room);
  });
}

/** 받침 옆면의 돌쌓기 */
function masonry(k: Kit, theme: GardenTheme, rnd: () => number): void {
  for (let side = 0; side < 4; side++)
    k.group({ turn: [0, (side * Math.PI) / 2, 0] }, () => {
      for (const [row, n] of [[0, 6], [1, 5]])
        for (let i = 0; i < n; i++) {
          const w = (TILE - 0.06) / n;
          k.box([w - 0.018, 0.078, 0.03], new THREE.Color(theme.stone).offsetHSL(0, 0, (rnd() - 0.5) * 0.11), [-TILE / 2 + 0.03 + (i + 0.5) * w, -0.125 - row * 0.088, HALF + 0.004], { r: 0.012, finish: 'cloth' });
        }
      // 돌 틈으로 늘어진 풀
      for (let i = 0; i < 5; i++) blade(k, [(rnd() - 0.5) * 1.6, -0.05, HALF + 0.03], [2.7 + rnd() * 0.3, rnd() - 0.5, 0], 0.1 + rnd() * 0.12, 0.03, theme.greens[i % 3], 0.5);
    });
}

function panel(k: Kit, theme: GardenTheme, x: number, w: number, h: number, z: number, room: GlassRoom): void {
  const low = room.chart ? 0.12 : h < 0.3 ? h : 0.2;
  k.box([w, low, WALL], theme.stone, [x, low / 2, z], { r: 0.02, finish: 'cloth' }).box([w + 0.01, 0.035, WALL + 0.05], theme.cap, [x, low, z], { r: 0.012 });
  if (!room.chart) {
    const bricks = Math.max(2, Math.round(w / 0.23));
    for (let i = 0; i < bricks; i++) k.box([w / bricks - 0.024, low - 0.075, 0.016], theme.stone, [x - w / 2 + ((i + 0.5) * w) / bricks, low / 2, z + WALL / 2], { r: 0, finish: 'cloth' });
    if (room.stained) {
      // 물이 빠진 자리: 흙빛 띠와 흘러내린 이끼
      k.box([w - 0.02, 0.022, 0.012], '#5d5a3a', [x, Math.min(low - 0.03, 0.15), z + WALL / 2 + 0.01], { r: 0, finish: 'cloth' });
      for (let i = 0; i < Math.round(w / 0.1); i++) k.box([0.03 + (i % 3) * 0.013, 0.05 + ((i * 7) % 5) * 0.016, 0.01], i % 2 ? '#4a6a45' : '#6a7146', [x - w / 2 + 0.05 + i * 0.1, 0.07, z + WALL / 2 + 0.012], { r: 0, finish: 'cloth' });
    }
  }
  if (h < 0.3) return;
  const tall = h - low;
  const n = Math.max(1, Math.round(w / 0.3));
  k.box([w - 0.02, tall - 0.02, 0.012], theme.glass, [x, low + tall / 2, z], { r: 0, finish: 'glass' });
  k.box([w, 0.035, 0.05], theme.iron, [x, h, z], { finish: 'metal', r: 0.012 });
  for (let i = 0; i <= n; i++) k.box([0.022, tall, 0.034], theme.iron, [x - w / 2 + (i * w) / n, low + tall / 2, z], { finish: 'metal', r: 0 });
  if (room.chart) return;
  // 창살마다 뾰족 아치와 놋쇠 꽃
  const pane = w / n;
  for (let i = 0; i < n; i++) {
    const cx = x - w / 2 + (i + 0.5) * pane;
    for (const s of [-1, 1]) k.wire([[cx + (s * pane) / 2, h - pane * 0.62, z + 0.012], [cx + s * pane * 0.36, h - pane * 0.28, z + 0.012], [cx, h - 0.02, z + 0.012]], 0.0095, theme.iron, { finish: 'metal' });
    if (h > 0.8) {
      k.box([pane, 0.016, 0.026], theme.iron, [cx, low + tall * 0.42, z], { finish: 'metal', r: 0 }).ring(pane * 0.13, 0.007, BRASS, [cx, h - pane * 0.62, z + 0.014], { finish: 'metal' });
      around(4, (a, b) => k.ball(pane * 0.05, theme.blooms[i % 3], [cx + a * pane * 0.09, h - pane * 0.62 + b * pane * 0.09, z + 0.016], { finish: 'china' }));
    }
    // 유리에 비친 빛줄기
    k.slab([[-0.03, 0], [0.015, 0], [0.07, tall * 0.5], [0.025, tall * 0.5]], 0.001, '#ffffff', [cx - 0.02, low + tall * 0.24, z + 0.012], { bevel: 0, finish: 'glass' });
  }
  for (let i = 0; i <= n; i++) k.lathe([[0, 0], [0.016, 0], [0.022, 0.022], [0.006, 0.05], [0, 0.075]], BRASS, [x - w / 2 + (i * w) / n, h + 0.015, z], { finish: 'metal', sides: 8 });
}

function archway(k: Kit, theme: GardenTheme, gap: number, h: number, z: number, room: GlassRoom): void {
  if (room.chart) {
    for (const s of [-1, 1]) k.box([0.08, h + 0.08, 0.15], theme.iron, [(s * gap) / 2, (h + 0.08) / 2, z], { finish: 'metal' });
    k.box([gap - 0.12, 0.045, 0.62], '#ffe6a0', [0, -0.005, -HALF + 0.14], { finish: 'glow' });
    return;
  }
  for (const s of [-1, 1]) {
    const x = (s * gap) / 2;
    k.box([0.12, 0.09, WALL + 0.1], theme.cap, [x, 0.045, z], { r: 0.02 }).tube(0.03, 0.036, h, theme.iron, [x, h / 2 + 0.05, z], { finish: 'metal' }).ball(0.045, BRASS, [x, h + 0.09, z], { finish: 'metal' });
  }
  if (h > 0.6) {
    const arc = (r: number, thick: number, dz: number, color: string) =>
      k.wire(Array.from({ length: 9 }, (_, i): V3 => { const a = Math.PI * (1 - i / 8); return [Math.cos(a) * r, h + 0.08 + Math.sin(a) * r * 0.7, z + dz]; }), thick, color, { finish: 'metal' });
    arc(gap / 2, 0.028, 0, theme.iron);
    arc(gap / 2 - 0.07, 0.01, 0.01, BRASS);
    // 아치를 감은 덩굴
    for (let i = 0; i < 26; i++) {
      const a = (i / 25) * Math.PI;
      const p: V3 = [Math.cos(a) * (gap / 2) + Math.sin(i * 2.3) * 0.03, h + 0.09 + Math.sin(a) * gap * 0.35, z + 0.03 + Math.cos(i * 1.9) * 0.02];
      blade(k, p, [0.7 + Math.sin(i) * 0.6, i * 1.7, Math.cos(i * 1.3)], 0.085, 0.055, theme.greens[i % 3], 0.6);
      if (i % 6 === 3) flower(k, p, 0.045, theme.blooms[i % 3]);
    }
  }
  // 옆 칸으로 놓인 디딤돌
  k.box([gap - 0.14, 0.032, 0.36], theme.cap, [0, 0, -HALF - 0.02], { r: 0.014, finish: 'cloth' });
  for (const x of [-0.17, 0.17]) k.box([0.24, 0.008, 0.26], theme.stone, [x, 0.018, -HALF - 0.02], { r: 0, finish: 'cloth' });
}

/** 벽을 따라 자란 풀과 꽃. 가구 자리(왼쪽 뒤)와 길은 비워 둔다. */
function greenery(k: Kit, theme: GardenTheme, rnd: () => number, room: GlassRoom): void {
  const { greens, blooms, flora } = theme;
  const corner: V3 = [0.68, 0, -0.66];
  if (flora === 'lily') {
    k.lathe([[0, 0], [0.2, 0], [0.215, 0.07], [0.19, 0.09], [0.17, 0.06], [0, 0.05]], theme.cap, corner, { finish: 'china', sides: 30 }).lathe([[0, 0], [0.172, 0]], '#3f9aa0', [corner[0], 0.066, corner[2]], { finish: 'china', turn: [Math.PI, 0, 0] });
    lilyPad(k, [corner[0] - 0.05, 0.07, corner[2] + 0.04], 0.085, greens, blooms[Math.floor(rnd() * 3)], rnd() * 6);
    lilyPad(k, [corner[0] + 0.08, 0.07, corner[2] - 0.06], 0.06, greens, undefined, rnd() * 6);
    for (let i = 0; i < 7; i++) blade(k, [corner[0] + 0.05 + rnd() * 0.08, 0.05, corner[2] - 0.08 + rnd() * 0.05], [0.12 - rnd() * 0.24, rnd() * 6, (rnd() - 0.5) * 0.3], 0.3 + rnd() * 0.22, 0.022, greens[i % 3], 0.35);
  } else if (flora === 'fern') {
    fern(k, corner, 0.33, greens, 7, room.seed + 2);
    for (let i = 0; i < 5; i++) k.lathe([[0, 0], [0.013, 0], [0.011, 0.045], [0, 0.045]], '#f3ead0', [0.5 + rnd() * 0.12, 0, -0.76 + i * 0.022], { sides: 8 }).lathe([[0, 0], [0.034, -0.012], [0.028, 0.012], [0, 0.026]], ['#e0653c', '#f0a54a'][i % 2], [0.5 + rnd() * 0.12, 0.05 + rnd() * 0.02, -0.76 + i * 0.022], { sides: 12 });
  } else {
    pot(k, corner, 0.105, ['#5a5fae', '#a35a92', '#4f8f9c'][Math.floor(rnd() * 3)]);
    orchid(k, [corner[0], 0.14, corner[2]], 0.52, greens, blooms[Math.floor(rnd() * 3)], Math.PI - 0.5 + rnd() * 0.5);
  }
  // 오른쪽 앞 구석과 벽 밑의 잔풀
  for (const [x, z, n] of [[0.76, 0.74, 9], [-0.78, 0.76, 6]])
    for (let i = 0; i < n; i++) blade(k, [x + (rnd() - 0.5) * 0.12, 0, z + (rnd() - 0.5) * 0.1], [0.25 + rnd() * 0.5, rnd() * 6.28, 0], 0.13 + rnd() * 0.13, 0.035, greens[i % 3], 0.9);
  flower(k, [0.74, 0.1, 0.72], 0.05, blooms[Math.floor(rnd() * 3)]);
  // 뒤쪽 기둥을 타고 오른 담쟁이
  for (const x of [-1, 1])
    for (let i = 0; i < 22; i++) {
      const y = (i / 21) * 1.0;
      blade(k, [x * (HALF - 0.09) + Math.sin(i * 1.4) * 0.05 * -x, y, -HALF + 0.12 + Math.cos(i * 1.9) * 0.03], [0.9, x * -0.6 + Math.sin(i * 2.1), 0.3 - rnd() * 0.6], 0.09 + rnd() * 0.03, 0.065, greens[i % 3], 0.6);
    }
  if (!room.stained) return;
  // 물이 다녀간 방: 웅덩이와 조개, 젖은 물풀
  for (const [x, z, r] of [[0.32, 0.12, 0.16], [-0.42, 0.52, 0.12], [0.1, -0.2, 0.09]]) k.lathe([[0, 0], [r, 0]], '#4b8f98', [x, 0.006, z], { finish: 'china', turn: [Math.PI, 0, 0], scale: [1.35, 1, 0.8], sides: 26 });
  for (let i = 0; i < 4; i++) k.lathe([[0, 0], [0.03, 0.004], [0.024, 0.018], [0, 0.026]], ['#f0d9c0', '#e8b7a4'][i % 2], [0.05 + rnd() * 0.6, 0.004, 0.55 + rnd() * 0.24], { finish: 'china', sides: 12, scale: [1.2, 1, 0.85] });
  for (let i = 0; i < 6; i++) blade(k, [-0.7 + rnd() * 1.3, 0.008, 0.62 + rnd() * 0.16], [1.5, rnd() * 6, 0], 0.17, 0.02, '#3d6b48', 0.15);
}

/** 물길의 밸브: 굵은 관 위에 선 큰 손바퀴. 손바퀴는 따로 돌 수 있게 돌려준다. */
export function addValve(k: Kit, wheel: Kit, at: V3, scale = 1): void {
  k.group({ at, scale }, () => {
    k.lathe([[0, 0], [0.34, 0], [0.35, 0.04], [0.3, 0.07], [0.16, 0.09], [0.13, 0.16], [0.13, 0.42], [0.17, 0.45], [0.17, 0.5], [0, 0.5]], '#8a6a34', [0, 0, 0], { finish: 'metal', sides: 34 });
    around(8, (x, z) => k.tube(0.022, 0.022, 0.03, BRASS, [x * 0.29, 0.075, z * 0.29], { sides: 6, finish: 'metal' }));
    for (const s of [-1, 1]) {
      k.wire([[s * 0.1, 0.24, 0], [s * 0.34, 0.24, -0.02], [s * 0.46, 0.18, -0.06], [s * 0.48, -0.04, -0.08]], 0.066, '#a8763a', { finish: 'metal' });
      k.tube(0.092, 0.092, 0.05, BRASS, [s * 0.24, 0.24, -0.01], { turn: [0, 0, Math.PI / 2], finish: 'metal' }).tube(0.092, 0.092, 0.04, BRASS, [s * 0.485, 0.03, -0.08], { finish: 'metal' });
    }
    // 두 온실의 물 높이를 재는 유리관
    k.box([0.05, 0.42, 0.05], '#5c4424', [0.23, 0.56, -0.12], { finish: 'metal', r: 0.012 }).tube(0.018, 0.018, 0.34, '#bff2ff', [0.23, 0.56, -0.09], { finish: 'glass' });
    k.tube(0.035, 0.035, 0.2, BRASS, [0, 0.56, 0], { finish: 'metal' });
  });
  wheel.group({ scale }, () => {
    wheel.ring(0.33, 0.034, '#c8483c', [0, 0, 0], { finish: 'china' });
    around(6, (x, y, a) => wheel.wire([[x * 0.2, y * 0.2, 0], [x * 0.33, y * 0.33, 0]], 0.022, '#c8483c', { finish: 'china' }).ball(0.044, BRASS, [x * 0.33, y * 0.33, 0], { finish: 'metal', turn: [0, 0, a] }));
    wheel.tube(0.235, 0.235, 0.05, BRASS, [0, 0, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal', sides: 36 });
  });
}

/** 다음 온실로 가는 둥근 수문 */
export function addHatch(k: Kit, at: V3, scale = 1): void {
  k.group({ at, scale }, () => {
    k.box([1.02, 0.12, 0.3], '#6d6680', [0, 0.06, 0], { r: 0.03, finish: 'cloth' });
    k.group({ at: [0, 0.6, 0] }, () => {
      k.lathe([[0, 0], [0.5, 0], [0.52, 0.05], [0.5, 0.13], [0.42, 0.15], [0.4, 0.1], [0, 0.1]], '#4a5470', [0, 0, -0.06], { turn: [Math.PI / 2, 0, 0], finish: 'metal', sides: 48 });
      k.ring(0.455, 0.032, BRASS, [0, 0, 0.075], { finish: 'metal' }).ring(0.27, 0.02, BRASS, [0, 0, 0.055], { finish: 'metal' });
      around(12, (x, y) => k.ball(0.026, '#ffe08a', [x * 0.455, y * 0.455, 0.1], { finish: 'metal' }));
      around(8, (x, y, a) => k.slab([[-0.045, 0], [0.045, 0], [0.012, 0.14], [-0.012, 0.14]], 0.02, '#7c8bb0', [x * 0.27, y * 0.27, 0.05], { turn: [0, 0, -a], finish: 'metal' }));
      // 둥근 창 너머의 달빛
      k.tube(0.245, 0.245, 0.02, '#9fe6ff', [0, 0, 0.045], { turn: [Math.PI / 2, 0, 0], finish: 'glow', sides: 36 });
      k.ring(0.13, 0.016, '#c8483c', [0, 0, 0.1], { finish: 'china' });
      around(3, (x, y) => k.wire([[0, 0, 0.1], [x * 0.22, y * 0.22, 0.1]], 0.015, '#c8483c', { finish: 'china' }).ball(0.026, BRASS, [x * 0.22, y * 0.22, 0.1], { finish: 'metal' }));
      k.ball(0.04, BRASS, [0, 0, 0.11], { finish: 'metal' });
      for (const y of [-0.22, 0.22]) k.box([0.16, 0.09, 0.1], '#8a6a34', [-0.5, y, 0.03], { finish: 'metal' });
    });
    for (const s of [-1, 1]) k.lathe([[0, 0], [0.075, 0], [0.06, 0.05], [0.045, 0.1], [0.045, 0.62], [0.07, 0.66], [0.02, 0.72], [0, 0.78]], BRASS, [s * 0.52, 0.1, 0.04], { finish: 'metal', sides: 16 });
  });
}
