import * as THREE from 'three';
import { type Finish, Kit, paint, seeded, smooth } from './kit';
import { around, leaf, type V3 } from './props-families';
import { wallpaper, type Paper } from './wallpaper';

/** 방 하나의 크기. 모든 장면이 이 값을 쓴다. */
export const CELL = 2;
export const TILE = 1.84;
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
  paper: Paper;
}

const shade = (c: CanvasRenderingContext2D, s: number) => {
  // 방 가장자리를 어둡게 눌러 구석이 깊어 보이게 한다.
  const g = c.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s * 0.74);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(12,4,24,.5)');
  c.fillStyle = g;
  c.fillRect(0, 0, s, s);
};

/** 논리 크기 512로 그리고 두 배 해상도로 찍는다. */
export const floorTexture = (draw: (c: CanvasRenderingContext2D, s: number, rnd: () => number) => void, seed: number) =>
  paint(1024, (c) => {
    c.scale(2, 2);
    draw(c, 512, seeded(seed));
    // 오래 밟힌 자국과 티끌
    const rnd = seeded(seed + 50);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,240,210,.05)' : 'rgba(20,8,20,.07)';
      c.beginPath();
      c.ellipse(rnd() * 512, rnd() * 512, rnd() * 5 + 0.5, rnd() * 1.6 + 0.4, rnd() * 3, 0, 7);
      c.fill();
    }
    shade(c, 512);
  });
/** 널 하나: 결과 옹이, 모서리의 빛과 그늘 */
function plank(c: CanvasRenderingContext2D, rnd: () => number, w: number, h: number, color: string, grain: string): void {
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.strokeStyle = grain;
  const lines = Math.round(h / 3.2);
  const knot = rnd() < 0.22 ? w * (0.2 + rnd() * 0.6) : -99;
  for (let i = 0; i < lines; i++) {
    const y = (i + rnd() * 0.8) * (h / lines);
    c.lineWidth = 0.35 + rnd() * 0.7;
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(w * 0.3, y + (rnd() - 0.5) * 5, w * 0.6, y + (rnd() - 0.5) * 5, w, y + (rnd() - 0.5) * 3);
    c.stroke();
  }
  if (knot > 0)
    for (let r = 5; r > 0; r -= 1.6) {
      c.beginPath();
      c.ellipse(knot, h / 2, r * 1.6, r, 0, 0, 7);
      c.stroke();
    }
  c.restore();
  c.fillStyle = 'rgba(255,232,190,.2)';
  c.fillRect(0, 0, w, 1.1);
  c.fillRect(0, 0, 1.1, h);
  c.fillStyle = 'rgba(20,6,10,.38)';
  c.fillRect(0, h - 1.5, w, 1.5);
  c.fillRect(w - 1.5, 0, 1.5, h);
}
export const petal = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(w, h * 0.4, 0, h);
  c.quadraticCurveTo(-w, h * 0.4, 0, 0);
};

/** 응접실: 헤링본 마루와 붉은 페르시아 양탄자 */
const parlorFloor = () =>
  floorTexture((c, s, rnd) => {
    c.fillStyle = '#4a2818';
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
          plank(c, rnd, l, w - 1.2, `rgb(${v + 36},${v * 0.72},${v * 0.42})`, 'rgba(50,20,8,.3)');
          c.restore();
        }
        c.restore();
      }
    const m = s * 0.17;
    const r = s - m * 2;
    // 양탄자 그림자와 술
    c.fillStyle = 'rgba(20,6,14,.35)';
    c.fillRect(m - 4, m - 9, r + 11, r + 24);
    for (let i = 0; i < 74; i++)
      for (const [y, d] of [[m, -1], [s - m, 1]]) {
        c.strokeStyle = i % 2 ? '#f0d39a' : '#c99a50';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(m + (i + 0.5) * (r / 74), y);
        c.lineTo(m + (i + 0.5) * (r / 74) + (rnd() - 0.5) * 4, y + d * (10 + rnd() * 3));
        c.stroke();
      }
    const band = (inset: number, color: string) => {
      c.fillStyle = color;
      c.fillRect(m + inset, m + inset, r - inset * 2, r - inset * 2);
    };
    band(0, '#5f1a2a');
    band(4, '#d8aa5a');
    band(7, '#24525c');
    band(32, '#d8aa5a');
    band(35, '#8f2b38');
    // 띠 안의 꽃과 잎
    const n = 11;
    for (let side = 0; side < 4; side++) {
      c.save();
      c.translate(s / 2, s / 2);
      c.rotate((side * Math.PI) / 2);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * ((r - 39) / (n - 1));
        c.save();
        c.translate(x, -r / 2 + 19.5);
        for (let p = 0; p < 6; p++) {
          c.rotate(Math.PI / 3);
          c.fillStyle = i % 2 ? '#e8c27a' : '#d9694f';
          petal(c, 5.4, 9);
          c.fill();
        }
        c.fillStyle = '#fff0c8';
        c.beginPath();
        c.arc(0, 0, 2.4, 0, 7);
        c.fill();
        c.restore();
        if (i < n - 1) {
          c.strokeStyle = '#7fb0a0';
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(x + 9, -r / 2 + 19.5);
          c.quadraticCurveTo(x + 13, -r / 2 + (i % 2 ? 10 : 29), x + 18, -r / 2 + 19.5);
          c.stroke();
        }
      }
      // 모서리 부채꼴
      c.save();
      c.translate(-r / 2 + 39, -r / 2 + 39);
      for (let p = 0; p < 5; p++) {
        c.save();
        c.rotate(-Math.PI / 2 + (p * Math.PI) / 8);
        c.fillStyle = p % 2 ? '#e2b667' : '#24525c';
        petal(c, 15, 54);
        c.fill();
        c.strokeStyle = '#f0d39a';
        c.lineWidth = 1;
        c.stroke();
        c.restore();
      }
      c.restore();
      c.restore();
    }
    // 가운데 메달
    c.save();
    c.translate(s / 2, s / 2);
    for (const [count, size, len, a, b] of [[16, 15, 104, '#5f1a2a', '#e2b667'], [8, 32, 92, '#2f6b70', '#d98a55'], [8, 15, 62, '#f0d39a', '#93303a'], [8, 9, 38, '#5f1a2a', '#e2b667']] as [number, number, number, string, string][])
      for (let i = 0; i < count; i++) {
        c.rotate((Math.PI * 2) / count);
        c.fillStyle = i % 2 ? a : b;
        petal(c, size, len);
        c.fill();
        c.strokeStyle = 'rgba(255,226,160,.6)';
        c.lineWidth = 1;
        c.stroke();
      }
    c.fillStyle = '#e2b667';
    c.beginPath();
    c.arc(0, 0, 13, 0, 7);
    c.fill();
    c.fillStyle = '#93303a';
    c.beginPath();
    c.arc(0, 0, 7, 0, 7);
    c.fill();
    c.restore();
    // 짜임 결
    for (let i = 0; i < r; i += 2) {
      c.fillStyle = i % 4 ? 'rgba(0,0,0,.09)' : 'rgba(255,230,190,.05)';
      c.fillRect(m, m + i, r, 1);
      c.fillRect(m + i, m, 1, r);
    }
  }, 3);

/** 온실: 이끼 낀 육각 타일과 떨어진 잎 */
const greenhouseFloor = () =>
  floorTexture((c, s, rnd) => {
    c.fillStyle = '#2b4038';
    c.fillRect(0, 0, s, s);
    const r = s / 13;
    const hex = (x: number, y: number, q: number) => {
      c.beginPath();
      for (let i = 0; i < 6; i++) c.lineTo(x + Math.sin((i * Math.PI) / 3) * q, y + Math.cos((i * Math.PI) / 3) * q);
      c.closePath();
    };
    for (let row = -1; row < 12; row++)
      for (let col = -1; col < 9; col++) {
        const x = col * r * 1.732 + (row % 2 ? r * 0.866 : 0);
        const y = row * r * 1.5;
        const v = rnd();
        const color = v < 0.16 ? '#e6dcb8' : v < 0.3 ? '#3f8578' : `hsl(${150 + rnd() * 22},${20 + rnd() * 14}%,${54 + rnd() * 13}%)`;
        hex(x + 1.2, y + 1.6, r * 0.93);
        c.fillStyle = 'rgba(8,20,18,.6)';
        c.fill();
        hex(x, y, r * 0.92);
        c.fillStyle = color;
        c.fill();
        const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
        g.addColorStop(0, 'rgba(255,255,240,.3)');
        g.addColorStop(0.45, 'rgba(255,255,240,0)');
        g.addColorStop(1, 'rgba(10,40,36,.34)');
        c.fillStyle = g;
        c.fill();
        c.strokeStyle = 'rgba(255,255,235,.32)';
        c.lineWidth = 1.2;
        hex(x, y, r * 0.8);
        c.stroke();
        // 타일마다 새긴 꽃이나 금
        if (v < 0.3) {
          c.save();
          c.translate(x, y);
          for (let p = 0; p < 6; p++) {
            c.rotate(Math.PI / 3);
            c.fillStyle = v < 0.16 ? (p % 2 ? '#4f9a86' : '#c98a4c') : p % 2 ? '#e6dcb8' : '#a9cfa0';
            petal(c, 6, r * 0.6);
            c.fill();
          }
          c.fillStyle = '#e0b04a';
          c.beginPath();
          c.arc(0, 0, 3, 0, 7);
          c.fill();
          c.restore();
        } else if (v > 0.86) {
          c.strokeStyle = 'rgba(20,45,40,.6)';
          c.lineWidth = 1;
          c.beginPath();
          let [px, py] = [x - r * 0.7, y - r * 0.3];
          c.moveTo(px, py);
          for (let i = 0; i < 6; i++) c.lineTo((px += r * 0.25), (py += (rnd() - 0.4) * r * 0.3));
          c.stroke();
        }
      }
    // 이끼: 작은 점을 모아 도톰하게
    for (let i = 0; i < 74; i++) {
      const edge = rnd() < 0.5;
      const near = rnd() ** 2 * s * 0.18;
      const far = rnd() * s;
      const side = rnd() < 0.5;
      const [x, y, q] = [edge ? (side ? near : s - near) : far, edge ? far : side ? near : s - near, 5 + rnd() * 13];
      for (let j = 0; j < 26; j++) {
        const [a, d] = [rnd() * 6.28, Math.sqrt(rnd()) * q];
        c.fillStyle = `rgba(${60 + rnd() * 70},${105 + rnd() * 70},${40 + rnd() * 26},.75)`;
        c.beginPath();
        c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1 + rnd() * 2.6, 0, 7);
        c.fill();
      }
    }
    for (let i = 0; i < 12; i++) {
      c.save();
      c.translate(rnd() * s, rnd() * s);
      c.rotate(rnd() * 6.28);
      const len = 12 + rnd() * 9;
      c.fillStyle = 'rgba(10,20,16,.35)';
      c.translate(1.5, 2);
      petal(c, 6, len);
      c.fill();
      c.translate(-1.5, -2);
      c.fillStyle = ['#c98a3c', '#7fa84c', '#d9b04c', '#a8562f'][i % 4];
      petal(c, 6, len);
      c.fill();
      c.strokeStyle = 'rgba(50,30,10,.6)';
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, len);
      c.stroke();
      c.restore();
    }
  }, 8);

/** 시계 다락: 별자리와 달의 모습을 새긴 푸른 널빤지 */
const atticFloor = () =>
  floorTexture((c, s, rnd) => {
    c.fillStyle = '#16163a';
    c.fillRect(0, 0, s, s);
    const n = 11;
    for (let i = 0; i < n; i++) {
      const y = (i * s) / n;
      let x = -rnd() * s * 0.4;
      while (x < s) {
        const w = s * (0.35 + rnd() * 0.4);
        const v = 52 + rnd() * 26;
        c.save();
        c.translate(x, y);
        plank(c, rnd, w - 1.6, s / n - 1.6, `rgb(${v + 14},${v + 20},${v + 62})`, 'rgba(12,12,46,.42)');
        for (const px of [7, w - 11]) for (const py of [9, s / n - 11]) {
          c.fillStyle = 'rgba(8,8,30,.8)';
          c.beginPath();
          c.arc(px, py, 2.2, 0, 7);
          c.fill();
          c.fillStyle = '#c9a65a';
          c.beginPath();
          c.arc(px - 0.4, py - 0.5, 1.4, 0, 7);
          c.fill();
        }
        c.restore();
        x += w;
      }
    }
    c.strokeStyle = c.fillStyle = '#dcb45e';
    const ring = (q: number, width: number) => {
      c.lineWidth = width;
      c.beginPath();
      c.arc(s / 2, s / 2, q, 0, 7);
      c.stroke();
    };
    ring(s * 0.36, 5);
    ring(s * 0.345, 1.2);
    ring(s * 0.255, 2);
    ring(s * 0.24, 1);
    c.save();
    c.translate(s / 2, s / 2);
    // 둘레의 눈금과 차고 기우는 달
    for (let i = 0; i < 72; i++) {
      c.rotate(Math.PI / 36);
      c.fillRect(-0.7, -s * 0.345, 1.4, i % 6 === 5 ? 12 : 6);
    }
    for (let i = 0; i < 12; i++) {
      c.save();
      c.rotate((i * Math.PI) / 6);
      c.translate(0, -s * 0.295);
      c.fillStyle = '#20214e';
      c.beginPath();
      c.arc(0, 0, 11, 0, 7);
      c.fill();
      c.lineWidth = 1.3;
      c.stroke();
      c.fillStyle = '#f3dc9c';
      const phase = Math.cos((i * Math.PI) / 6);
      c.beginPath();
      c.arc(0, 0, 8.4, -Math.PI / 2, Math.PI / 2, i > 6);
      c.ellipse(0, 0, 8.4 * Math.abs(phase), 8.4, 0, Math.PI / 2, -Math.PI / 2, phase < 0 ? i > 6 : i <= 6);
      c.fill();
      c.restore();
    }
    // 나침반 별: 면마다 밝기를 달리해 돋워 보이게
    for (const [count, long, wide, off] of [[8, 74, 11, Math.PI / 8], [4, 92, 17, Math.PI / 4], [4, 116, 21, 0]]) {
      for (let i = 0; i < count; i++) {
        c.save();
        c.rotate(off + (i * Math.PI * 2) / count);
        for (const d of [-1, 1]) {
          c.fillStyle = d < 0 ? '#f3d38a' : '#9c7434';
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(d * wide * 0.72, -wide * 0.9);
          c.lineTo(0, -long);
          c.fill();
        }
        c.restore();
      }
    }
    c.fillStyle = '#2c2f66';
    c.beginPath();
    c.arc(0, 0, 13, 0, 7);
    c.fill();
    c.strokeStyle = '#f3d38a';
    c.lineWidth = 2.5;
    c.stroke();
    c.restore();
    // 구석의 별자리
    for (const [x, y] of [[0.02, 0.02], [0.8, 0.03], [0.03, 0.8], [0.8, 0.8]]) {
      const pts = Array.from({ length: 5 }, () => [s * (x + rnd() * 0.17), s * (y + rnd() * 0.17)]);
      c.strokeStyle = 'rgba(220,190,120,.55)';
      c.lineWidth = 1;
      c.beginPath();
      for (const [px, py] of pts) c.lineTo(px, py);
      c.stroke();
      c.fillStyle = '#ffe9b0';
      for (const [px, py] of pts) {
        c.beginPath();
        for (let i = 0; i < 8; i++) c.lineTo(px + Math.sin((i * Math.PI) / 4) * (i % 2 ? 1.6 : 5), py + Math.cos((i * Math.PI) / 4) * (i % 2 ? 1.6 : 5));
        c.fill();
      }
    }
  }, 5);

export const THEMES: Theme[] = [
  { name: '붉은 응접실', wall: '#a8525a', wainscot: '#5a2c2a', trim: '#dba95e', base: '#5a3022', runner: '#c79a4c', sky: ['#2c1838', '#120b20'], key: '#ffd3a1', floor: parlorFloor, paper: 'damask' },
  { name: '잠든 온실', wall: '#5f9f8b', wainscot: '#e2d9b6', trim: '#f1e7c4', base: '#3c5546', runner: '#c9d08a', sky: ['#17353c', '#0a1721'], key: '#e2ffd9', floor: greenhouseFloor, paper: 'garden' },
  { name: '푸른 시계 다락', wall: '#4d5a9c', wainscot: '#2c2f5c', trim: '#d9b25d', base: '#2d2a4e', runner: '#d9b25d', sky: ['#232659', '#0c0c22'], key: '#cfdcff', floor: atticFloor, paper: 'stars' },
];

const floors = new Map<number, THREE.MeshStandardMaterial>();
export function floorMaterial(section: number): THREE.MeshStandardMaterial {
  let m = floors.get(section);
  if (!m) {
    const map = THEMES[section].floor();
    m = new THREE.MeshStandardMaterial({ map, roughness: 0.55 });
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
  const carved: Finish = theme.paper === 'garden' ? 'matte' : 'wood';
  k.group({ at }, () => {
    k.box([TILE, 0.26, TILE], theme.base, [0, -0.145, 0], { r: 0.05, finish: shape.chart ? 'matte' : 'wood' });
    k.box([TILE + 0.05, 0.05, TILE + 0.05], theme.trim, [0, -0.06, 0], { r: 0.02 });
    if (!shape.chart) skirt(k, theme);
    for (let side = 0; side < 4; side++) {
      const open = (shape.exits & (1 << side)) !== 0;
      const h = shape.heights[side];
      // 각 벽을 북쪽 벽 기준으로 만들고 돌려 붙인다.
      k.group({ turn: [0, [0, -Math.PI / 2, Math.PI, Math.PI / 2][side], 0] }, () => {
        const z = -HALF + WALL / 2;
        const panel = (x: number, w: number) => {
          k.box([w, h, WALL], theme.wall, [x, h / 2, z], { r: 0.012 });
          if (shape.chart || h < 0.3) {
            const low = Math.min(0.24, h * 0.42);
            if (h > 0.3) k.box([w, low, WALL + 0.035], theme.wainscot, [x, low / 2, z], { r: 0.012 }).box([w, 0.028, WALL + 0.06], theme.trim, [x, low, z], { r: 0.01 });
            k.box([w + 0.015, 0.05, WALL + 0.055], theme.trim, [x, h, z], { r: 0.018 });
            if (!shape.chart) coping(k, theme, carved, x, w, h + 0.024, z);
            // 낮은 앞벽은 난간처럼 짧은 기둥을 세운다.
            if (!shape.chart) for (let i = 0; i <= Math.round(w / 0.23); i++) k.box([0.03, h * 0.72, WALL + 0.03], theme.trim, [x - w / 2 + 0.02 + ((w - 0.04) * i) / Math.round(w / 0.23), h * 0.4, z], { r: 0.008 });
            return;
          }
          finishWall(k, theme, carved, x, w, h, z);
        };
        if (!open) {
          panel(0, TILE);
          if (h > 0.6 && shape.decorate) decorate(k, theme, rnd, z + WALL / 2, h, side === 0);
          return;
        }
        const gap = 0.72;
        const w = (TILE - gap) / 2;
        panel(-(gap + w) / 2, w);
        panel((gap + w) / 2, w);
        doorway(k, theme, carved, gap, h, z, shape);
      });
    }
    // 네 귀의 기둥
    if (!shape.chart)
      for (const [x, z, h] of [[-1, -1, 1.02], [1, -1, 1.02], [-1, 1, 0.66], [1, 1, 0.66]]) {
        const top = Math.max(shape.heights[z < 0 ? 0 : 2], shape.heights[1]) > 0.5 ? h : 0.2;
        const [px, pz] = [x * (HALF - 0.055), z * (HALF - 0.055)];
        k.box([0.15, 0.09, 0.15], theme.wainscot, [px, 0.045, pz], { r: 0.015, finish: carved }).box([0.115, top, 0.115], theme.wainscot, [px, top / 2, pz], { r: 0.022, finish: carved });
        for (const y of [0.105, top - 0.03]) k.box([0.135, 0.022, 0.135], BRASS, [px, y, pz], { finish: 'metal', r: 0.008 });
        k.box([0.15, 0.04, 0.15], theme.trim, [px, top + 0.015, pz], { r: 0.012 }).box([0.115, 0.014, 0.115], theme.wainscot, [px, top + 0.036, pz], { r: 0.004, finish: carved }).lathe([[0.03, 0], [0.048, 0.02], [0.022, 0.04], [0.05, 0.085], [0.036, 0.12], [0.012, 0.14], [0, 0.17]], BRASS, [px, top + 0.03, pz], { finish: 'metal', sides: 16 });
      }
    if (shape.decorate) corners(k, theme, rnd);
  });
}

/** 받침 옆면: 판자 무늬와 놋쇠 못, 모서리 쇠 장식 */
function skirt(k: Kit, theme: Theme): void {
  for (let side = 0; side < 4; side++)
    k.group({ turn: [0, (side * Math.PI) / 2, 0] }, () => {
      const z = HALF + 0.004;
      k.box([TILE - 0.1, 0.024, 0.03], theme.trim, [0, -0.255, z - 0.008], { r: 0.008 });
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.345;
        k.box([0.29, 0.1, 0.014], theme.wainscot, [x, -0.162, z], { r: 0.006, finish: 'wood' }).box([0.05, 0.05, 0.012], BRASS, [x, -0.162, z + 0.008], { turn: [0, 0, Math.PI / 4], finish: 'metal', r: 0.005 });
        if (i < 4) k.ball(0.0135, BRASS, [x + 0.1725, -0.162, z + 0.008], { finish: 'metal' });
      }
      k.box([0.1, 0.17, 0.1], BRASS, [HALF - 0.035, -0.17, HALF - 0.035], { finish: 'metal', r: 0.022 }).ball(0.034, BRASS, [HALF - 0.035, -0.28, HALF - 0.035], { finish: 'metal', scale: [1, 1.3, 1] });
    });
}

/** 벽 한 면: 벽지, 양각 널판, 걸레받이, 허리 몰딩, 치아 모양 처마 */
function finishWall(k: Kit, theme: Theme, carved: Finish, x: number, w: number, h: number, z: number): void {
  const face = z + WALL / 2;
  const low = h > 0.8 ? 0.27 : 0.2;
  const paper = h - low;
  k.picture(`wall-${theme.paper}-${w.toFixed(2)}-${h}`, w, paper, wallpaper(theme.paper, w), [x, low + paper / 2, face + 0.002], { gloss: 0.85 });
  k.box([w, low, WALL + 0.03], theme.wainscot, [x, low / 2, z], { r: 0.01, finish: carved });
  k.box([w, 0.045, WALL + 0.055], theme.trim, [x, 0.022, z], { r: 0.012 }).box([w, 0.024, WALL + 0.062], theme.trim, [x, low, z], { r: 0.01 }).box([w, 0.012, WALL + 0.078], BRASS, [x, low + 0.008, z], { finish: 'metal', r: 0.004 });
  const n = Math.max(2, Math.round(w / 0.27));
  for (let i = 0; i < n; i++) {
    const [px, pw, ph] = [x - w / 2 + ((i + 0.5) * w) / n, w / n - 0.055, low - 0.095];
    const py = 0.045 + (low - 0.045) / 2;
    for (const s of [-1, 1]) k.box([pw, 0.01, 0.012], theme.trim, [px, py + (s * ph) / 2, face + 0.018], { r: 0 }).box([0.01, ph, 0.012], theme.trim, [px + (s * pw) / 2, py, face + 0.018], { r: 0 });
    k.box([pw - 0.05, ph - 0.05, 0.016], theme.wainscot, [px, py, face + 0.02], { r: 0.007, finish: carved });
  }
  // 처마
  k.box([w + 0.012, 0.03, WALL + 0.05], theme.trim, [x, h - 0.042, z], { r: 0.01 }).box([w + 0.015, 0.045, WALL + 0.085], theme.trim, [x, h + 0.008, z], { r: 0.016 });
  coping(k, theme, carved, x, w, h + 0.03, z);
  const teeth = Math.round(w / 0.062);
  for (let i = 0; i < teeth; i++) k.box([0.03, 0.024, 0.02], theme.trim, [x - w / 2 + ((i + 0.5) * w) / teeth, h - 0.022, face + 0.034], { r: 0 });
}

/** 위에서 내려다보이는 벽 윗면의 상감 */
function coping(k: Kit, theme: Theme, carved: Finish, x: number, w: number, y: number, z: number): void {
  k.box([w - 0.07, 0.012, WALL * 0.95], theme.paper === 'garden' ? '#5f9079' : theme.wainscot, [x, y, z], { r: 0.004, finish: carved === 'matte' ? 'cloth' : carved });
  const n = Math.max(2, Math.round(w / 0.17));
  for (let i = 0; i < n; i++) {
    const at = x - w / 2 + 0.035 + ((i + 0.5) * (w - 0.07)) / n;
    k.box([0.044, 0.01, 0.044], BRASS, [at, y + 0.005, z], { turn: [0, Math.PI / 4, 0], finish: 'metal', r: 0.003 });
    if (i) k.ball(0.0105, theme.trim, [at - (w - 0.07) / n / 2, y + 0.006, z]);
  }
}

/** 열린 통로: 홈을 판 문기둥, 아치와 이맛돌, 커튼, 옆 방으로 놓인 깔개 */
function doorway(k: Kit, theme: Theme, carved: Finish, gap: number, h: number, z: number, shape: RoomShape): void {
  if (shape.chart) {
    for (const x of [-gap / 2, gap / 2]) k.box([0.085, h + 0.1, WALL + 0.07], theme.trim, [x, (h + 0.1) / 2, z]).ball(0.052, BRASS, [x, h + 0.13, z], { finish: 'metal' });
    k.box([gap - 0.12, 0.045, 0.62], theme.runner, [0, -0.005, -HALF + 0.14], { finish: 'glow' });
    return;
  }
  for (const s of [-1, 1]) {
    const x = (s * gap) / 2;
    k.box([0.115, 0.06, WALL + 0.1], theme.trim, [x, 0.03, z], { r: 0.012 }).box([0.085, h + 0.06, WALL + 0.06], theme.wainscot, [x, (h + 0.06) / 2, z], { r: 0.015, finish: carved });
    if (h > 0.3) for (const d of [-0.022, 0, 0.022]) k.box([0.009, h - 0.16, 0.012], theme.trim, [x + d, h / 2, z + WALL / 2 + 0.034], { r: 0 });
    k.box([0.125, 0.045, WALL + 0.11], theme.trim, [x, h + 0.07, z], { r: 0.014 }).box([0.1, 0.018, WALL + 0.09], BRASS, [x, h + 0.038, z], { finish: 'metal', r: 0.006 });
    k.lathe([[0.028, 0], [0.045, 0.02], [0.02, 0.038], [0.05, 0.085], [0.034, 0.12], [0.01, 0.135], [0, 0.16]], BRASS, [x, h + 0.09, z], { finish: 'metal', sides: 16 });
  }
  if (h > 0.7) {
    const arch = (r: number, y: number, thick: number, dz: number, color: string, finish: Finish) =>
      k.wire(Array.from({ length: 9 }, (_, i): V3 => { const a = Math.PI * (1 - i / 8); return [Math.cos(a) * r, y + Math.sin(a) * r * 0.62, z + dz]; }), thick, color, { finish });
    arch(gap / 2, h + 0.08, 0.05, 0, theme.wainscot, carved);
    arch(gap / 2 + 0.05, h + 0.08, 0.018, 0.02, theme.trim, 'matte');
    arch(gap / 2 - 0.04, h + 0.08, 0.012, 0.035, BRASS, 'metal');
    k.slab([[-0.045, 0], [0.045, 0], [0.065, 0.15], [-0.065, 0.15]], 0.12, theme.trim, [0, h + 0.245, z + 0.01], { bevel: 0.012 }).ball(0.034, ['#c22f45', '#4fb07a', '#5f8fe0'][['damask', 'garden', 'stars'].indexOf(theme.paper)], [0, h + 0.32, z + 0.085], { finish: 'china', scale: [0.85, 1.2, 0.7] }).ring(0.034, 0.008, BRASS, [0, h + 0.32, z + 0.08], { finish: 'metal', scale: [0.9, 1.25, 1] });
    // 한쪽으로 묶은 커튼
    for (const s of [-1, 1]) {
      const cloth = theme.paper === 'damask' ? '#8f2436' : theme.paper === 'garden' ? '#7f9f56' : '#39448f';
      for (let i = 0; i < 5; i++) {
        const o = gap / 2 - 0.05;
        const top = o - i * 0.042;
        k.wire([[s * top, h + 0.1 + (0.036 - (o - top) * 0.02) * (i + 1) * 0.9, z], [s * (o - i * 0.024), h * 0.72, z + 0.012], [s * (o - 0.01 - i * 0.01), h * 0.46, z + 0.02], [s * (o - 0.012 - i * 0.02), 0.2, z + 0.015], [s * (o - 0.012 - i * 0.024), 0.03, z + 0.015]], 0.02, i % 2 ? cloth : theme.runner === '#c9d08a' ? '#a9bf74' : theme.paper === 'damask' ? '#b03a48' : '#5260b8', { finish: 'cloth' });
      }
      k.wire([[s * (gap / 2 - 0.01), h * 0.47, z + 0.03], [s * (gap / 2 - 0.05), h * 0.45, z + 0.05], [s * (gap / 2 - 0.095), h * 0.46, z + 0.03]], 0.013, BRASS, { finish: 'cloth' }).lathe([[0.017, -0.075], [0.013, -0.03], [0.018, -0.015], [0, 0]], BRASS, [s * (gap / 2 - 0.05), h * 0.44, z + 0.055], { finish: 'cloth', sides: 10 });
    }
  }
  // 옆 방으로 놓인 깔개
  k.box([gap - 0.12, 0.03, 0.36], theme.runner, [0, 0, -HALF - 0.02], { r: 0.01, finish: 'cloth' });
  for (const x of [-0.25, 0.25]) k.box([0.03, 0.036, 0.36], BRASS, [x, 0.001, -HALF - 0.02], { r: 0.008, finish: 'metal' });
  for (let i = -2; i <= 2; i++) k.box([0.052, 0.006, 0.052], theme.wainscot, [i * 0.09, 0.016, -HALF - 0.02], { r: 0, turn: [0, Math.PI / 4, 0], finish: 'cloth' });
}

const stone = (k: Kit, at: V3, s: number, color: string, i: number) => k.add(new THREE.DodecahedronGeometry(s * 0.6, 0), color, { at, turn: [i * 0.7, i * 1.3, i * 0.5], scale: [1.15, 0.8, 0.95] });

/** 무너져 막힌 통로: 돌과 벽돌, 부러진 들보와 널빤지 */
export function addRubble(k: Kit, at: [number, number, number], sideways: boolean, scale = 1): void {
  k.group({ at, scale, turn: [0, sideways ? Math.PI / 2 : 0, 0] }, () => {
    const big: [number, number, number, number][] = [[-0.25, 0.12, 0.02, 0.28], [0.04, 0.13, 0.08, 0.31], [0.28, 0.1, -0.02, 0.26], [-0.11, 0.33, 0, 0.26], [0.17, 0.34, 0.03, 0.23], [0.02, 0.52, 0, 0.19], [-0.31, 0.3, -0.05, 0.17], [0.32, 0.29, -0.04, 0.15]];
    big.forEach(([x, y, z, s], i) => stone(k, [x, y, z], s, ['#9a8f9e', '#7d7386', '#b0a5ac', '#8d8494'][i % 4], i + 1));
    const rnd = seeded(12);
    for (let i = 0; i < 26; i++) stone(k, [(rnd() - 0.5) * 0.95, 0.02 + rnd() * 0.03, (rnd() - 0.5) * 0.62], 0.045 + rnd() * 0.05, ['#a89daa', '#857b8e', '#c0b4b8'][i % 3], i);
    // 벽돌과 떨어진 몰딩
    for (const [x, y, z, t] of [[-0.34, 0.05, 0.24, 0.4], [0.3, 0.05, 0.27, -0.7], [0.12, 0.25, 0.2, 1.1], [-0.05, 0.45, 0.12, 0.2], [-0.2, 0.05, 0.31, 1.4]]) k.box([0.13, 0.055, 0.065], t > 0.5 ? '#a8503f' : '#8f4337', [x, y, z], { turn: [t * 0.4, t, t * 0.3], r: 0.008 });
    k.box([0.3, 0.05, 0.06], '#e2d3b4', [0.24, 0.16, 0.24], { turn: [0.3, 0.5, 0.3], r: 0.012 });
    // 끝이 갈라진 들보와 못 박힌 널빤지
    const beam = (len: number, w: number, color: string, place: V3, tilt: number) =>
      k.group({ at: place, turn: [0.08, 0, tilt] }, () => {
        k.box([len, w, 0.055], color, [0, 0, 0], { r: 0.008, finish: 'wood' });
        for (const s of [-1, 1]) {
          for (let j = 0; j < 4; j++) k.slab([[0, -w / 9], [s * (0.035 + ((j * 7) % 4) * 0.016), 0], [0, w / 9]], 0.03, color, [(s * len) / 2 - s * 0.004, (j - 1.5) * (w / 4), 0], { bevel: 0, finish: 'wood' });
          k.tube(0.012, 0.012, 0.014, '#3c3a48', [s * (len / 2 - 0.09), w * 0.18, 0.031], { turn: [Math.PI / 2, 0, 0], finish: 'metal', sides: 8 }).tube(0.012, 0.012, 0.014, '#3c3a48', [s * (len / 2 - 0.12), -w * 0.2, 0.031], { turn: [Math.PI / 2, 0, 0], finish: 'metal', sides: 8 });
        }
        k.wire([[-len * 0.3, 0.01, 0.03], [-len * 0.1, -0.006, 0.031], [len * 0.12, 0.012, 0.03]], 0.004, '#3f2314');
      });
    beam(0.8, 0.1, '#9c5f35', [0, 0.4, 0.21], 0.5);
    beam(0.76, 0.095, '#7d482a', [0, 0.38, 0.265], -0.42);
    beam(0.42, 0.07, '#8a5230', [-0.1, 0.62, 0.05], 1.15);
  });
}

/** 통로를 막은 쇠창살과 자물쇠. 바닥이 y=0이고 통로를 가로지른다. */
export function addBars(k: Kit, at: [number, number, number], sideways: boolean, height: number, scale = 1, bright = false): void {
  const iron = bright ? '#a9a6c8' : '#6b6989';
  const pale = bright ? '#d6d3ee' : '#9390b2';
  k.group({ at, scale, turn: [0, sideways ? Math.PI / 2 : 0, 0] }, () => {
    for (let i = 0; i < 6; i++) {
      const x = -0.35 + i * 0.14;
      k.tube(0.022, 0.024, height, iron, [x, height / 2 + 0.04, 0], { finish: 'metal', sides: 12 });
      k.lathe([[0.026, 0], [0.036, 0.03], [0.02, 0.06], [0, 0.15]], '#d9a441', [x, height + 0.03, 0], { finish: 'metal', sides: 14 });
      k.lathe([[0, 0], [0.026, 0.05], [0.024, 0.07]], iron, [x, 0, 0], { finish: 'metal', sides: 12 });
      for (const t of [0.24, 0.8]) k.ball(0.034, pale, [x, height * t, 0], { finish: 'metal', scale: [1, 0.6, 1] });
    }
    for (const t of [0.24, 0.8]) {
      k.box([0.86, 0.05, 0.034], iron, [0, height * t, 0], { finish: 'metal', r: 0.01 });
      for (const x of [-0.42, -0.21, 0, 0.21, 0.42]) k.ball(0.013, '#a5a2c0', [x, height * t, 0.02], { finish: 'metal' });
    }
    // 놋쇠 자물쇠
    k.group({ at: [0, height * 0.52, 0] }, () => {
      for (const s of [1, -1]) {
        k.slab(smooth([[-0.13, -0.14], [0.13, -0.14], [0.16, 0], [0.12, 0.13], [0, 0.17], [-0.12, 0.13], [-0.16, 0]], 4), 0.03, '#d9a441', [0, 0, s * 0.045], { finish: 'metal', bevel: 0.01 });
        k.ring(0.062, 0.011, '#8a5a1e', [0, 0.02, s * 0.066], { finish: 'metal' });
        k.tube(0.024, 0.024, 0.02, '#20122a', [0, 0.03, s * 0.066], { turn: [Math.PI / 2, 0, 0], sides: 16 }).box([0.02, 0.06, 0.02], '#20122a', [0, -0.005, s * 0.066], { r: 0.003 });
        for (const [x, y] of [[-0.1, -0.1], [0.1, -0.1], [-0.115, 0.07], [0.115, 0.07]]) k.ball(0.014, '#ffe6a0', [x, y, s * 0.063], { finish: 'metal' });
      }
      k.ring(0.1, 0.02, '#8f8cae', [0, 0.17, 0], { finish: 'metal', arc: Math.PI });
    });
  });
}

/** 벽 장식. 가구 단서와 헷갈리지 않도록 가구 목록에 없는 물건만 건다. */
function decorate(k: Kit, theme: Theme, rnd: () => number, z: number, h: number, back: boolean): void {
  const y = h * 0.63;
  const pick = Math.floor(rnd() * (back ? 5 : 3));
  const sconce = (x: number) => {
    k.slab(smooth([[-0.035, 0], [0, -0.075], [0.035, 0], [0.045, 0.06], [0, 0.1], [-0.045, 0.06]], 4), 0.014, BRASS, [x, y - 0.03, z + 0.008], { finish: 'metal', bevel: 0.006 });
    k.wire([[x, y - 0.06, z + 0.015], [x, y - 0.085, z + 0.06], [x, y - 0.03, z + 0.09]], 0.01, BRASS, { finish: 'metal' }).lathe([[0.012, 0], [0.04, 0.015], [0.044, 0.03], [0.03, 0.026], [0, 0.02]], BRASS, [x, y - 0.035, z + 0.09], { finish: 'metal', sides: 16 });
    k.lathe([[0.03, 0], [0.052, 0.035], [0.05, 0.07], [0.036, 0.1], [0.046, 0.125]], '#ffd9a0', [x, y - 0.01, z + 0.09], { finish: 'glass', sides: 18 }).lathe([[0, 0], [0.018, 0.02], [0.018, 0.04], [0, 0.085]], '#ffc65e', [x, y, z + 0.09], { finish: 'glow', sides: 10 }).ball(0.013, '#fff8d8', [x, y + 0.025, z + 0.105], { finish: 'glow', scale: [1, 1.6, 1] });
  };
  if (pick === 0) for (const x of [-0.56, 0.56]) sconce(x);
  else if (pick === 1) {
    // 표본 액자: 잎사귀와 나방
    [-0.46, 0.02, 0.48].forEach((x, i) => {
      const [w, t] = [0.24 + (i % 2) * 0.05, i % 2 ? 0.24 : 0.29];
      const dy = i % 2 ? 0.03 : 0;
      k.group({ at: [x, Math.min(y + dy, h - t / 2 - 0.09), z], turn: [0, 0, (rnd() - 0.5) * 0.09] }, () => {
        k.box([w, t, 0.028], i % 2 ? BRASS : theme.wainscot, [0, 0, 0.01], { finish: i % 2 ? 'metal' : 'wood', r: 0.009 }).box([w - 0.045, t - 0.045, 0.03], '#efe3c6', [0, 0, 0.012], { r: 0.003 });
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.ball(0.014, BRASS, [(sx * w) / 2 - sx * 0.012, (sy * t) / 2 - sy * 0.012, 0.027], { finish: 'metal' });
        if (i % 2) {
          for (const s of [-1, 1]) k.slab(smooth([[0.004, 0.02], [0.05, 0.062], [0.085, 0.045], [0.06, 0.005], [0.02, 0]], 4).map(([a, b]) => [a * s, b]), 0.005, '#7a5a9c', [0, 0, 0.032], { bevel: 0.002 }).slab(smooth([[0.004, 0.002], [0.05, -0.002], [0.055, -0.045], [0.02, -0.05]], 4).map(([a, b]) => [a * s, b]), 0.005, '#c98a5a', [0, 0, 0.032], { bevel: 0.002 }).ball(0.009, '#f3dc9c', [s * 0.052, 0.036, 0.037], { scale: [1, 1, 0.3] });
          k.ball(0.011, '#3a2a34', [0, 0, 0.035], { scale: [0.8, 3.4, 0.8] });
        } else {
          k.wire([[0, -0.1, 0.031], [0.008, -0.02, 0.032], [-0.004, 0.09, 0.031]], 0.004, '#4f6b3a');
          for (let j = 0; j < 7; j++) leaf(k, [(j % 2 ? 1 : -1) * 0.022, -0.055 + j * 0.022, 0.031], [0, 0, (j % 2 ? -1 : 1) * 0.95], 0.034, j % 3 ? '#6f9a4e' : '#8fb35e');
        }
      });
    });
  } else if (pick === 2) {
    // 술 달린 벽걸이 천
    const color = theme.paper === 'damask' ? '#2f5f68' : theme.paper === 'garden' ? '#c9784a' : '#7a3f78';
    for (const x of back ? [-0.5, 0.5] : [0]) {
      const top = h - 0.1;
      k.tube(0.012, 0.012, 0.36, BRASS, [x, top, z + 0.03], { turn: [0, 0, Math.PI / 2], finish: 'metal' });
      for (const s of [-1, 1]) k.ball(0.021, BRASS, [x + s * 0.185, top, z + 0.03], { finish: 'metal' });
      const bottom = top - h * 0.42;
      k.slab([[-0.14, 0], [0.14, 0], [0.14, bottom - top], [0, bottom - top - 0.085], [-0.14, bottom - top]], 0.012, color, [x, top, z + 0.024], { finish: 'cloth', bevel: 0.004 });
      k.wire([[-0.12, -0.02, 0], [-0.12, bottom - top + 0.01, 0], [0, bottom - top - 0.062, 0], [0.12, bottom - top + 0.01, 0], [0.12, -0.02, 0]].map(([a, b]) => [x + a, top + b, z + 0.035] as V3), 0.005, '#f0cf86', { finish: 'metal' });
      around(8, (cx, cy, a, i) => k.ball(0.036, i % 2 ? '#f0cf86' : '#e9a07a', [x + cx * 0.045, top - h * 0.19 + cy * 0.045, z + 0.033], { finish: 'cloth', scale: [1, 0.42, 0.18], turn: [0, 0, a] }));
      k.ball(0.017, '#fff0c8', [x, top - h * 0.19, z + 0.037], { scale: [1, 1, 0.5] });
      for (let i = 0; i < 9; i++) k.tube(0.004, 0.006, 0.035, '#f0cf86', [x - 0.132 + i * 0.033, bottom - 0.022 - (0.14 - Math.abs(-0.132 + i * 0.033)) * 0.6, z + 0.026], { sides: 5, finish: 'cloth' });
    }
  } else if (pick === 3) {
    // 밤하늘이 비치는 창과 묶은 커튼
    const [w, t] = [0.46, 0.43];
    const cy = h * 0.6;
    k.box([w + 0.07, t + 0.07, 0.035], theme.trim, [0, cy, z + 0.008], { r: 0.01 }).picture('window', w, t, nightSky, [0, cy, z + 0.028], { gloss: 0.15 });
    for (const x of [-w / 6, w / 6]) k.box([0.016, t, 0.022], theme.trim, [x, cy, z + 0.034], { r: 0.004 });
    for (const dy of [-t / 6, t / 6]) k.box([w, 0.016, 0.022], theme.trim, [0, cy + dy, z + 0.034], { r: 0.004 });
    k.box([w + 0.15, 0.03, 0.09], theme.trim, [0, cy - t / 2 - 0.045, z + 0.045], { r: 0.01 }).tube(0.012, 0.012, w + 0.3, BRASS, [0, cy + t / 2 + 0.055, z + 0.06], { turn: [0, 0, Math.PI / 2], finish: 'metal' });
    for (const s of [-1, 1]) {
      k.ball(0.022, BRASS, [s * (w / 2 + 0.16), cy + t / 2 + 0.055, z + 0.06], { finish: 'metal' });
      for (let i = 0; i < 5; i++) k.wire([[s * (w / 2 + 0.1 - i * 0.036), cy + t / 2 + 0.05, z + 0.06], [s * (w / 2 + 0.09 - i * 0.024), cy + 0.04, z + 0.055], [s * (w / 2 + 0.085 - i * 0.01), cy - 0.08, z + 0.055], [s * (w / 2 + 0.1 - i * 0.022), cy - t / 2 - 0.07, z + 0.055]], 0.021, i % 2 ? theme.runner : theme.trim, { finish: 'cloth' });
      k.wire([[s * (w / 2 + 0.11), cy - 0.075, z + 0.06], [s * (w / 2 + 0.065), cy - 0.085, z + 0.084], [s * (w / 2 + 0.022), cy - 0.075, z + 0.06]], 0.011, BRASS, { finish: 'metal' });
    }
  } else {
    // 작은 선반: 병과 조개, 말린 풀
    for (const x of [-0.44, 0.46]) {
      k.box([0.4, 0.022, 0.11], theme.wainscot, [x, y - 0.06, z + 0.055], { finish: 'wood', r: 0.007 });
      for (const s of [-1, 1]) k.wire([[x + s * 0.14, y - 0.07, z + 0.09], [x + s * 0.14, y - 0.12, z + 0.05], [x + s * 0.14, y - 0.15, z + 0.006]], 0.009, BRASS, { finish: 'metal' });
      ['#5fa3a0', '#c8763c', '#8a6ab0'].forEach((c, i) => {
        const bx = x - 0.13 + i * 0.085;
        const bh = 0.07 + ((i * 5) % 3) * 0.018;
        k.lathe([[0, 0], [0.028, 0], [0.03, bh * 0.6], [0.012, bh * 0.85], [0.012, bh * 1.15], [0, bh * 1.15]], c, [bx, y - 0.049, z + 0.055], { finish: 'china', sides: 16 }).tube(0.011, 0.009, 0.02, '#c9a06a', [bx, y - 0.04 + bh * 1.15, z + 0.055], { sides: 10 }).box([0.03, 0.024, 0.004], '#f0e4c8', [bx, y - 0.049 + bh * 0.35, z + 0.085], { r: 0 });
      });
      for (let i = 0; i < 4; i++) k.wire([[x + 0.14, y - 0.05, z + 0.055], [x + 0.135 + i * 0.012, y + 0.03, z + 0.055], [x + 0.11 + i * 0.028, y + 0.1 - (i % 2) * 0.02, z + 0.06]], 0.0035, '#8a7a44').ball(0.014, ['#d9a8b8', '#e8cf8a'][i % 2], [x + 0.11 + i * 0.028, y + 0.105 - (i % 2) * 0.02, z + 0.06]);
      k.lathe([[0, 0], [0.026, 0], [0.032, 0.05], [0.028, 0.052], [0, 0.04]], '#e8dcc4', [x + 0.14, y - 0.049, z + 0.055], { finish: 'china', sides: 16 });
    }
  }
}

/** 방 이름에 어울리는 구석 살림. 걷는 길과 가구 자리를 피해 벽에 바짝 붙인다. */
function corners(k: Kit, theme: Theme, rnd: () => number): void {
  const edge = HALF - WALL;
  if (theme.paper === 'garden') {
    // 기둥을 타고 오르는 덩굴과 바닥의 풀포기
    for (const [x, z, top] of [[1, -1, 1.05], [-1, -1, 1.05], [1, 1, 0.6]] as V3[]) {
      const n = 10;
      const path = Array.from({ length: n }, (_, i): V3 => [x * (edge - 0.03) + Math.sin(i * 1.7) * 0.035 * -x, (i / (n - 1)) * top, z * (edge - 0.03) + Math.cos(i * 1.7) * 0.035 * -z]);
      k.wire(path, 0.0115, '#5d7a3a');
      path.forEach(([px, py, pz], i) => {
        for (let j = 0; j < 3; j++) leaf(k, [px - x * 0.02 * j, py + j * 0.022, pz - z * 0.02 + 0.02], [0.5 - j * 0.3, j * 1.4 + i, (j - 1) * 1.1], 0.058 + rnd() * 0.02, ['#5f9a48', '#7fb85a', '#467f3c'][(i + j) % 3]);
        if (i % 3 === 1) {
          around(5, (cx, cy) => k.ball(0.014, '#f3b8cc', [px - x * 0.045 + cx * 0.017, py + cy * 0.017, pz + 0.05], { scale: [1, 1, 0.5] }));
          k.ball(0.0095, '#ffe07a', [px - x * 0.045, py, pz + 0.057]);
        }
      });
    }
    for (const [x, z] of [[0.68, -0.62], [0.72, 0.66]])
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7;
        k.wire([[x, 0, z], [x + Math.cos(a) * 0.045, 0.08 + (i % 3) * 0.03, z + Math.sin(a) * 0.045], [x + Math.cos(a) * 0.12, 0.07 + (i % 3) * 0.035, z + Math.sin(a) * 0.1]], 0.0085, i % 2 ? '#6da24e' : '#4c8440');
      }
  } else if (theme.paper === 'stars') {
    // 바닥에 구르는 톱니와 벽을 따라가는 놋쇠 관
    k.wire([[edge - 0.02, 0.32, -edge + 0.1], [edge - 0.02, 0.36, -0.45], [edge - 0.02, 0.36, 0.45], [edge - 0.02, 0.32, edge - 0.1]].map(([a, b, c]) => [a, b + 0.02, c] as V3), 0.0115, '#b9764a', { finish: 'metal' });
    for (const [x, z, r, t] of [[0.7, -0.64, 0.1, 0.35], [0.62, -0.7, 0.07, -0.25], [0.72, 0.68, 0.075, 0.1]]) gear(k, [x, 0.02, z], r, t > 0 ? BRASS : '#b9764a', [Math.PI / 2 - Math.abs(t) * 0.3, 0, t]);
    for (let i = 0; i < 4; i++) k.tube(0.012, 0.012, 0.02, i % 2 ? BRASS : '#9aa4b4', [0.5 + rnd() * 0.24, 0.012, 0.56 + rnd() * 0.18], { finish: 'metal', sides: 6 });
    cobweb(k, edge);
  } else {
    // 바닥에 떨어진 편지와 장미 꽃잎, 문버팀 방석
    for (const [x, z, t] of [[0.62, -0.62, 0.4], [0.7, -0.52, -0.3], [0.64, 0.68, 1.1]]) k.box([0.15, 0.005, 0.1], '#f3e6c8', [x, 0.006 + Math.abs(t) * 0.004, z], { turn: [0, t, 0], r: 0 }).slab([[-0.072, 0.048], [0.072, 0.048], [0, -0.008]], 0.002, '#e2cfa4', [x, 0.012 + Math.abs(t) * 0.004, z], { turn: [-Math.PI / 2, 0, t], bevel: 0 }).ball(0.012, '#b5283c', [x, 0.014 + Math.abs(t) * 0.004, z], { scale: [1, 0.35, 1] });
    for (let i = 0; i < 7; i++) k.ball(0.021, i % 2 ? '#c8394c' : '#e0687a', [0.52 + rnd() * 0.26, 0.008, -0.34 + rnd() * 0.2], { scale: [1.3, 0.25, 0.9], turn: [0.2, rnd() * 3, 0] });
    cobweb(k, edge);
  }
}
/** 오른쪽 뒤 구석의 거미줄 */
function cobweb(k: Kit, edge: number): void {
  const c: V3 = [edge - 0.03, 0.86, -edge + 0.03];
  const ends: V3[] = [[c[0], 0.6, c[2]], [c[0] - 0.11, 0.66, c[2] + 0.01], [c[0] - 0.2, 0.8, c[2] + 0.01], [c[0] - 0.02, 0.68, c[2] + 0.14], [c[0], 0.82, c[2] + 0.22]];
  for (const e of ends) k.wire([c, e], 0.0022, '#cfc9dc');
  for (const t of [0.35, 0.6, 0.85]) k.wire([ends[4], ends[3], ends[0], ends[1], ends[2]].map((e) => e.map((v, i) => c[i] + (v - c[i]) * t) as V3), 0.0018, '#cfc9dc');
}
function gear(k: Kit, at: V3, r: number, color: string, turn: V3): void {
  k.group({ at, turn }, () => {
    k.ring(r * 0.74, r * 0.17, color, [0, 0, 0], { finish: 'metal' }).tube(r * 0.24, r * 0.24, r * 0.3, color, [0, 0, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
    around(10, (x, y, a) => k.box([r * 0.24, r * 0.2, r * 0.26], color, [x * r * 0.96, y * r * 0.96, 0], { turn: [0, 0, a], finish: 'metal', r: 0 }));
    around(4, (x, y) => k.wire([[0, 0, 0], [x * r * 0.7, y * r * 0.7, 0]], r * 0.085, color, { finish: 'metal' }));
  });
}

/** 톱니 덫. open이면 벌어져 있고 아니면 다물려 있다. */
export function addTrap(k: Kit, at: [number, number, number], open: boolean, scale = 1): void {
  k.group({ at, scale }, () => {
    const metal = open ? '#d5433a' : '#6b6675';
    const dark = open ? '#8f2420' : '#4a4654';
    // 못을 박은 받침과 태엽 장치
    k.lathe([[0, 0], [0.56, 0], [0.57, 0.025], [0.53, 0.055], [0.36, 0.05], [0, 0.045]], '#2b2230', [0, 0, 0], { sides: 40 }).ring(0.545, 0.013, dark, [0, 0.042, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
    around(16, (x, z) => k.ball(0.0165, open ? '#ffb0a0' : '#9a94a8', [x * 0.5, 0.058, z * 0.5], { finish: 'metal' }));
    around(4, (_x, _z, a) => k.box([0.3, 0.022, 0.055], dark, [Math.cos(a + 0.78) * 0.28, 0.06, Math.sin(a + 0.78) * 0.28], { turn: [0, -a - 0.78, 0], finish: 'metal', r: 0.008 }));
    // 밟는 판: 달과 나방 문장
    k.lathe([[0, 0], [0.17, 0], [0.18, 0.02], [0.155, 0.045], [0, 0.05]], open ? '#ffb24d' : '#4a4452', [0, 0.065, 0], { finish: open ? 'glow' : 'metal' }).ring(0.168, 0.0125, metal, [0, 0.092, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
    for (const s of [-1, 1]) k.slab(smooth([[0.006, 0.03], [0.07, 0.075], [0.1, 0.04], [0.06, -0.005], [0.07, -0.05], [0.02, -0.05]], 4).map(([x, y]) => [x * s, y]), 0.01, open ? '#7a1a16' : '#807a90', [0, 0.12, 0], { turn: [-Math.PI / 2, 0, 0], bevel: 0.004 });
    // 좌우로 갈라진 턱과 용수철
    for (const s of [-1, 1]) {
      k.add(new THREE.TorusGeometry(0.45, 0.034, 8, 30, Math.PI - 0.16), metal, { at: [0, 0.085, 0], turn: [Math.PI / 2, 0, s > 0 ? 0.08 : Math.PI + 0.08] }, 'metal');
      k.tube(0.05, 0.05, 0.1, dark, [s * 0.46, 0.09, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' }).ball(0.03, '#e0b24a', [s * 0.46, 0.09, 0.055], { finish: 'metal' });
      k.wire(Array.from({ length: 22 }, (_, i): V3 => [s * (0.52 + Math.cos(i * 1.4) * 0.034), 0.09 + Math.sin(i * 1.4) * 0.034, -0.1 + i * 0.0095]), 0.0085, open ? '#ffb8a8' : '#a8a2b4', { finish: 'metal' });
    }
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      const long = i % 2 ? 1 : 0.8;
      k.group({ at: [Math.sin(a) * 0.44, 0.08, Math.cos(a) * 0.44], turn: [0, a, 0] }, () => {
        k.add(new THREE.ConeGeometry(0.056, (open ? 0.28 : 0.38) * long, 4), open ? '#ffdfd6' : '#9a95a8', { at: [0, 0.12, open ? 0.05 : -0.1], turn: [open ? 0.35 : -0.75, 0, 0] }, 'metal');
        k.box([0.09, 0.05, 0.05], dark, [0, 0.022, 0], { finish: 'metal', r: 0.01 });
      });
    }
    // 바닥에 박은 사슬
    for (let i = 0; i < 6; i++) k.ring(0.028, 0.009, open ? '#c98a84' : '#8c8798', [0.5 + i * 0.026, 0.03, 0.34 + i * 0.034], { turn: [i % 2 ? Math.PI / 2 : 0.3, 0.9, 0], finish: 'metal' });
  });
}

/** 창밖의 밤하늘 */
const nightSky = (c: CanvasRenderingContext2D, w: number, h: number) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#33479a');
  g.addColorStop(0.65, '#7fa0dc');
  g.addColorStop(1, '#d9b8d0');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const rnd = seeded(6);
  c.fillStyle = '#fff6d8';
  for (let i = 0; i < 60; i++) c.fillRect(rnd() * w, rnd() * h * 0.7, 1.5 + rnd() * 3, 1.5 + rnd() * 3);
  c.shadowColor = '#fff0c0';
  c.shadowBlur = 40;
  c.beginPath();
  c.arc(w * 0.72, h * 0.3, w * 0.09, 0, 7);
  c.fill();
  c.shadowBlur = 0;
  for (let i = 0; i < 16; i++) {
    c.fillStyle = `rgba(240,236,255,${0.12 + rnd() * 0.16})`;
    c.beginPath();
    c.ellipse(rnd() * w, h * (0.62 + rnd() * 0.3), 50 + rnd() * 70, 12 + rnd() * 14, 0, 0, 7);
    c.fill();
  }
};
