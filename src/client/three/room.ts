import * as THREE from 'three';
import { Kit, paint, seeded } from './kit';

/** 방 하나의 크기. 모든 장면이 이 값을 쓴다. */
export const CELL = 2;
const TILE = 1.84;
const HALF = TILE / 2;
const WALL = 0.11;
const BRASS = '#d9a441';

export interface Theme {
  name: string;
  wall: string;
  wainscot: string;
  trim: string;
  base: string;
  runner: string;
  sky: [string, string];
  key: string;
  floor: () => THREE.CanvasTexture;
}

const shade = (c: CanvasRenderingContext2D, s: number) => {
  // 방 가장자리를 어둡게 눌러 구석이 깊어 보이게 한다.
  const g = c.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s * 0.74);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(12,4,24,.5)');
  c.fillStyle = g;
  c.fillRect(0, 0, s, s);
};

/** 응접실: 헤링본 마루와 붉은 양탄자 */
function parlorFloor(): THREE.CanvasTexture {
  return paint(512, (c, s) => {
    const rnd = seeded(3);
    c.fillStyle = '#7d4a2d';
    c.fillRect(0, 0, s, s);
    const [w, l] = [s / 16, s / 4];
    for (let y = -4; y < 24; y++)
      for (let x = -4; x < 8; x++) {
        c.save();
        c.translate(x * l * 0.707 * 2, y * w * 1.414);
        for (const a of [Math.PI / 4, -Math.PI / 4]) {
          c.save();
          c.rotate(a);
          const v = 100 + rnd() * 48;
          c.fillStyle = `rgb(${v + 36},${v * 0.72},${v * 0.42})`;
          c.fillRect(0, 0, a > 0 ? l : l, w - 2);
          c.strokeStyle = 'rgba(40,16,8,.35)';
          c.lineWidth = 1;
          for (let i = 0; i < 2; i++) {
            const yy = rnd() * w;
            c.beginPath();
            c.moveTo(0, yy);
            c.bezierCurveTo(l / 3, yy + 3, l / 2, yy - 3, l, yy);
            c.stroke();
          }
          c.restore();
        }
        c.restore();
      }
    const m = s * 0.17;
    const r = s - m * 2;
    c.fillStyle = '#e2b667';
    for (let i = 0; i < 30; i++) for (const y of [m - 11, s - m + 1]) c.fillRect(m + (i + 0.25) * (r / 30), y, r / 60, 11);
    c.fillStyle = '#93303a';
    c.fillRect(m, m, r, r);
    c.strokeStyle = '#e2b667';
    c.lineWidth = 6;
    c.strokeRect(m + 14, m + 14, r - 28, r - 28);
    c.lineWidth = 2;
    c.strokeRect(m + 25, m + 25, r - 50, r - 50);
    c.save();
    c.translate(s / 2, s / 2);
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      c.fillStyle = i % 2 ? '#d98a55' : '#2f6b70';
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(38, 34, 0, 104);
      c.quadraticCurveTo(-38, 34, 0, 0);
      c.fill();
    }
    c.fillStyle = '#e2b667';
    c.beginPath();
    c.arc(0, 0, 18, 0, 7);
    c.fill();
    c.restore();
    shade(c, s);
  });
}

/** 온실: 이끼 낀 육각 타일 */
function greenhouseFloor(): THREE.CanvasTexture {
  return paint(512, (c, s) => {
    const rnd = seeded(8);
    c.fillStyle = '#2d4a43';
    c.fillRect(0, 0, s, s);
    const r = s / 13;
    for (let row = -1; row < 12; row++)
      for (let col = -1; col < 9; col++) {
        const x = col * r * 1.732 + (row % 2 ? r * 0.866 : 0);
        const y = row * r * 1.5;
        const v = rnd();
        c.fillStyle = v < 0.16 ? '#e6dcb8' : v < 0.3 ? '#3f8578' : `hsl(${150 + rnd() * 22},${20 + rnd() * 14}%,${54 + rnd() * 13}%)`;
        c.beginPath();
        for (let i = 0; i < 6; i++) c.lineTo(x + Math.sin((i * Math.PI) / 3) * r * 0.92, y + Math.cos((i * Math.PI) / 3) * r * 0.92);
        c.fill();
      }
    for (let i = 0; i < 70; i++) {
      const edge = rnd() < 0.5;
      const near = rnd() ** 2 * s * 0.2;
      const far = rnd() * s;
      const side = rnd() < 0.5;
      c.fillStyle = `rgba(${70 + rnd() * 40},${115 + rnd() * 45},52,.6)`;
      c.beginPath();
      c.arc(edge ? (side ? near : s - near) : far, edge ? far : side ? near : s - near, 6 + rnd() * 17, 0, 7);
      c.fill();
    }
    shade(c, s);
  });
}

/** 시계 다락: 별자리를 새긴 푸른 널빤지 */
function atticFloor(): THREE.CanvasTexture {
  return paint(512, (c, s) => {
    const rnd = seeded(5);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const y = (i * s) / n;
      let x = -rnd() * s * 0.4;
      while (x < s) {
        const w = s * (0.35 + rnd() * 0.4);
        const v = 52 + rnd() * 24;
        c.fillStyle = `rgb(${v + 14},${v + 18},${v + 62})`;
        c.fillRect(x, y, w - 3, s / n - 3);
        c.fillStyle = 'rgba(10,10,35,.55)';
        c.fillRect(x + 6, y + 8, 4, 4);
        c.fillRect(x + w - 14, y + 8, 4, 4);
        x += w;
      }
    }
    c.strokeStyle = '#dcb45e';
    c.fillStyle = '#dcb45e';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(s / 2, s / 2, s * 0.32, 0, 7);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.arc(s / 2, s / 2, s * 0.27, 0, 7);
    c.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      c.beginPath();
      c.arc(s / 2 + Math.cos(a) * s * 0.295, s / 2 + Math.sin(a) * s * 0.295, i % 3 ? 4 : 8, 0, 7);
      c.fill();
    }
    c.save();
    c.translate(s / 2, s / 2);
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const rr = i % 2 ? 20 : i % 4 ? 54 : 100;
      c.lineTo(Math.sin((i * Math.PI) / 8) * rr, Math.cos((i * Math.PI) / 8) * rr);
    }
    c.fill();
    c.restore();
    shade(c, s);
  });
}

export const THEMES: Theme[] = [
  { name: '붉은 응접실', wall: '#a8525a', wainscot: '#5a2c2a', trim: '#e6bd74', base: '#5a3022', runner: '#c79a4c', sky: ['#2c1838', '#120b20'], key: '#ffd3a1', floor: parlorFloor },
  { name: '잠든 온실', wall: '#5f9f8b', wainscot: '#e2d9b6', trim: '#f1e7c4', base: '#3c5546', runner: '#c9d08a', sky: ['#17353c', '#0a1721'], key: '#e2ffd9', floor: greenhouseFloor },
  { name: '푸른 시계 다락', wall: '#4d5a9c', wainscot: '#2c2f5c', trim: '#d9b25d', base: '#2d2a4e', runner: '#d9b25d', sky: ['#232659', '#0c0c22'], key: '#cfdcff', floor: atticFloor },
];

const floors = new Map<number, THREE.MeshStandardMaterial>();
export function floorMaterial(section: number): THREE.MeshStandardMaterial {
  let m = floors.get(section);
  if (!m) {
    const map = THEMES[section].floor();
    m = new THREE.MeshStandardMaterial({ map, roughness: 0.62 });
    m.userData.shared = true;
    floors.set(section, m);
  }
  return m;
}
export const floorGeometry = new THREE.PlaneGeometry(TILE - 0.02, TILE - 0.02).rotateX(-Math.PI / 2);
floorGeometry.userData.shared = true;

export interface RoomShape {
  /** 열린 방향의 비트 */
  exits: number;
  /** 위, 오른쪽, 아래, 왼쪽 벽의 높이 */
  heights: [number, number, number, number];
  seed: number;
  /** 지도용: 벽은 짙게, 통로는 밝게 칠해 길이 한눈에 보이게 한다. */
  chart?: boolean;
  /** 벽 장식을 걸지 */
  decorate: boolean;
}

/** 나무 받침 위에 벽을 두른 방 타일. 바닥 윗면이 y=0이다. */
export function addRoom(k: Kit, theme: Theme, at: [number, number, number], shape: RoomShape): void {
  const rnd = seeded(shape.seed + 11);
  if (shape.chart) theme = { ...theme, trim: '#3b2130', runner: '#ffd76a' };
  k.group({ at }, () => {
    k.box([TILE, 0.26, TILE], theme.base, [0, -0.145, 0], { r: 0.05 });
    k.box([TILE + 0.05, 0.05, TILE + 0.05], theme.trim, [0, -0.06, 0], { r: 0.02 });
    for (let side = 0; side < 4; side++) {
      const open = (shape.exits & (1 << side)) !== 0;
      const h = shape.heights[side];
      // 각 벽을 북쪽 벽 기준으로 만들고 돌려 붙인다.
      k.group({ turn: [0, [0, -Math.PI / 2, Math.PI, Math.PI / 2][side], 0] }, () => {
        const z = -HALF + WALL / 2;
        const panel = (x: number, w: number) => {
          const low = Math.min(0.24, h * 0.42);
          k.box([w, h, WALL], theme.wall, [x, h / 2, z], { r: 0.012 });
          if (h > 0.3) {
            k.box([w, low, WALL + 0.035], theme.wainscot, [x, low / 2, z], { r: 0.012 });
            k.box([w, 0.028, WALL + 0.06], theme.trim, [x, low, z], { r: 0.01 });
          }
          k.box([w + 0.015, 0.05, WALL + 0.055], theme.trim, [x, h, z], { r: 0.018 });
        };
        if (!open) {
          panel(0, TILE);
          if (h > 0.6 && shape.decorate) decorate(k, theme, rnd, z + WALL / 2, h);
          return;
        }
        const gap = 0.72;
        const w = (TILE - gap) / 2;
        panel(-(gap + w) / 2, w);
        panel((gap + w) / 2, w);
        for (const x of [-gap / 2, gap / 2]) {
          k.box([0.085, h + 0.1, WALL + 0.07], theme.trim, [x, (h + 0.1) / 2, z], { r: 0.02 });
          k.ball(0.052, BRASS, [x, h + 0.13, z], { finish: 'metal' });
        }
        if (h > 0.7) k.wire([[-gap / 2, h + 0.02, z], [-gap / 4, h + 0.24, z], [0, h + 0.3, z], [gap / 4, h + 0.24, z], [gap / 2, h + 0.02, z]], 0.05, theme.trim);
        // 옆 방으로 놓인 다리
        k.box([gap - 0.12, 0.045, shape.chart ? 0.62 : 0.34], theme.runner, [0, -0.005, -HALF + (shape.chart ? 0.14 : -0.02)], { r: 0.015, finish: shape.chart ? 'glow' : 'matte' });
        for (const x of [-0.25, 0.25]) k.box([0.03, 0.055, 0.34], BRASS, [x, 0, -HALF - 0.02], { r: 0.01, finish: 'metal' });
      });
    }
  });
}

/** 무너져 막힌 통로: 돌무더기와 부러진 널빤지 */
export function addRubble(k: Kit, at: [number, number, number], sideways: boolean, scale = 1): void {
  k.group({ at, scale, turn: [0, sideways ? Math.PI / 2 : 0, 0] }, () => {
    const stones: [number, number, number, number][] = [[-0.24, 0.12, 0.02, 0.27], [0.05, 0.13, 0.1, 0.3], [0.27, 0.1, -0.02, 0.24], [-0.1, 0.33, 0, 0.25], [0.16, 0.34, 0.03, 0.22], [0.02, 0.5, 0, 0.18]];
    stones.forEach(([x, y, z, s], i) => k.box([s, s * 0.8, s], ['#9a8f9e', '#7d7386', '#b0a5ac'][i % 3], [x, y, z], { turn: [i * 0.7, i * 1.3, i * 0.5], r: 0.04 }));
    k.box([0.86, 0.09, 0.05], '#a8663a', [0, 0.4, 0.2], { turn: [0, 0, 0.5] }).box([0.82, 0.09, 0.05], '#8a4f2c', [0, 0.38, 0.24], { turn: [0, 0, -0.42] });
  });
}

function decorate(k: Kit, theme: Theme, rnd: () => number, z: number, h: number): void {
  const pick = rnd();
  const y = h * 0.64;
  if (pick < 0.4) {
    // 그림 액자 두 개
    for (const x of [-0.45, 0.42]) {
      const [w, t] = [0.26 + rnd() * 0.14, 0.24 + rnd() * 0.1];
      k.box([w, t, 0.04], BRASS, [x, y, z + 0.015], { finish: 'metal', turn: [0, 0, (rnd() - 0.5) * 0.12] });
      k.box([w - 0.07, t - 0.07, 0.05], ['#35506b', '#6b3f55', '#4e6b4b'][Math.floor(rnd() * 3)], [x, y, z + 0.018]);
      k.ball(0.045, ['#f0d9a8', '#e9a988', '#c9d7e8'][Math.floor(rnd() * 3)], [x, y, z + 0.035], { scale: [1, 1.25, 0.4] });
    }
  } else if (pick < 0.75) {
    // 벽등
    for (const x of [-0.55, 0.55]) {
      k.box([0.07, 0.14, 0.03], BRASS, [x, y - 0.04, z + 0.01], { finish: 'metal' });
      k.ball(0.06, '#ffd98c', [x, y + 0.07, z + 0.07], { scale: [1, 1.35, 1], finish: 'glow' });
    }
  } else {
    // 밤하늘이 비치는 창
    k.box([0.46, 0.42, 0.04], theme.trim, [0, y, z + 0.005]).box([0.38, 0.34, 0.05], '#7fa7d8', [0, y, z + 0.006], { finish: 'glow' });
    k.box([0.03, 0.36, 0.06], theme.trim, [0, y, z + 0.01]).box([0.4, 0.03, 0.06], theme.trim, [0, y, z + 0.01]);
    for (const x of [-0.29, 0.29]) k.box([0.13, 0.5, 0.06], theme.wainscot, [x, y - 0.02, z + 0.03], { r: 0.03 });
  }
}

/** 톱니 덫. open이면 벌어져 있고 아니면 다물려 있다. */
export function addTrap(k: Kit, at: [number, number, number], open: boolean, scale = 1): void {
  k.group({ at, scale }, () => {
    const metal = open ? '#d5433a' : '#6b6675';
    k.tube(0.5, 0.54, 0.05, '#2b2230', [0, 0.03, 0], { sides: 26 });
    k.ring(0.45, 0.035, metal, [0, 0.07, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
    k.tube(0.13, 0.15, 0.05, open ? '#ffb24d' : '#4a4452', [0, 0.08, 0], { finish: open ? 'glow' : 'matte' });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const lean = open ? 0.35 : -0.75;
      k.group({ at: [Math.sin(a) * 0.44, 0.08, Math.cos(a) * 0.44], turn: [0, a, 0] }, () =>
        k.add(new THREE.ConeGeometry(0.065, open ? 0.26 : 0.36, 4), open ? '#ffdfd6' : '#8c8798', { at: [0, 0.12, open ? 0.05 : -0.1], turn: [lean, 0, 0] }, 'metal'),
      );
    }
  });
}
