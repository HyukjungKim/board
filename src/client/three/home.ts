import * as THREE from 'three';
import { bartholo, dorothy } from './figures';
import { halo, Kit, paint, seeded } from './kit';
import { addDust, addLights, backdrop } from './light';
import { addProp } from './props';
import { around, leaf, type V3 } from './props-families';
import { addRoom, floorGeometry, floorMaterial, THEMES } from './room';
import type { Framing, Play } from './stage';

const moonFace = () =>
  paint(256, (c, s) => {
    const g = c.createRadialGradient(s * 0.42, s * 0.4, s * 0.05, s / 2, s / 2, s * 0.52);
    g.addColorStop(0, '#fffbe6');
    g.addColorStop(0.7, '#ffeebf');
    g.addColorStop(1, '#e2bd84');
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
    const rnd = seeded(8);
    for (let i = 0; i < 26; i++) {
      const [x, y, r] = [rnd() * s, rnd() * s, 4 + rnd() ** 2 * 26];
      c.fillStyle = 'rgba(196,150,96,.2)';
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      c.strokeStyle = 'rgba(255,255,240,.5)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(x + 1, y + 1, r, 0.2, 1.9);
      c.stroke();
    }
  });

/** 첫 화면: 하늘에 지붕을 아래로 하고 매달린 저택과, 타일 위에서 올려다보는 두 사람 */
export class HomeScene implements Play {
  readonly scene = new THREE.Scene();
  private house = new THREE.Group();
  private island = new THREE.Group();
  private clouds: { mesh: THREE.Object3D; speed: number }[] = [];
  private heroes = [dorothy(), bartholo()];
  private dust: (t: number) => void;
  private hand!: THREE.Group;

  constructor() {
    this.scene.background = backdrop('#3a2f6b', '#191433', 300);
    this.scene.fog = new THREE.Fog('#241d49', 16, 34);
    this.scene.environmentIntensity = 0.32;
    addLights(this.scene, { key: '#ffd9a0', power: 2.3, ambient: 0.9, from: [6, 5, 9], reach: 8, sky: '#9a94ff', ground: '#6b3a55' });
    const rim = new THREE.DirectionalLight('#7f8cff', 1.3);
    rim.position.set(-6, 3, -4);
    this.scene.add(rim);

    const moon = halo('#ffe9b8', 5.5, 0.55);
    moon.position.set(-3.6, 3.6, -7);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.85, 48), new THREE.MeshBasicMaterial({ map: moonFace(), fog: false, toneMapped: false }));
    disc.position.set(-3.6, 3.6, -7.1);
    this.scene.add(moon, disc);

    this.buildHouse();
    this.buildIsland();
    this.buildClouds();
    this.dust = addDust(this.scene, 60, [10, 9, 6], '#ffe0a0', 0.045);
  }

  private buildHouse(): void {
    // 바로 선 집을 지은 다음 통째로 뒤집는다.
    const k = new Kit();
    // 수가 많고 작은 것(기와, 잎, 덤불, 돌)은 가벼운 모형으로 만든다.
    const rough = new Kit('low');
    const WALL = '#7d5a8f';
    const TRIM = '#f0dcb0';
    const ROOF = '#3f7680';
    const STONE = '#a99ab4';
    const window = (x: number, y: number, z: number, lit: boolean, turn = 0, w = 0.24, shutters = true) =>
      k.group({ at: [x, y, z], turn: [0, turn, 0] }, () => {
        k.box([w + 0.1, 0.46, 0.06], TRIM, [0, 0, 0]).tube((w + 0.1) / 2, (w + 0.1) / 2, 0.06, TRIM, [0, 0.23, 0], { turn: FLAT });
        const color = lit ? '#ffcf6a' : '#2c2750';
        k.box([w, 0.4, 0.07], color, [0, 0, 0.006], { finish: 'glow', r: 0.006 }).tube(w / 2, w / 2, 0.07, color, [0, 0.2, 0.006], { turn: FLAT, finish: 'glow' });
        // 묶은 커튼 그림자
        if (lit) for (const s of [-1, 1]) k.slab([[s * 0.01, 0.2], [s * (w / 2 - 0.004), 0.2], [s * (w / 2 - 0.004), -0.19], [s * (w / 2 - 0.035), -0.19], [s * (w / 2 - 0.022), -0.02]], 0.004, '#e58a3c', [0, 0, 0.044], { bevel: 0, finish: 'glow' });
        k.box([0.018, 0.6, 0.09], TRIM, [0, 0.04, 0.008], { r: 0.004 });
        for (const dy of [-0.08, 0.05, 0.19]) k.box([w, 0.016, 0.09], TRIM, [0, dy, 0.008], { r: 0.004 });
        k.slab([[-0.035, 0], [0.035, 0], [0.048, 0.09], [-0.048, 0.09]], 0.08, TRIM, [0, 0.38, 0.01], { bevel: 0.006 });
        k.box([w + 0.18, 0.045, 0.13], TRIM, [0, -0.25, 0.02], { r: 0.012 });
        for (const s of [-1, 1]) k.box([0.03, 0.07, 0.06], TRIM, [s * (w / 2 + 0.03), -0.3, 0.02], { r: 0.008 });
        if (shutters)
          for (const s of [-1, 1]) {
            k.box([0.115, 0.46, 0.03], '#35707a', [s * (w / 2 + 0.12), 0.0, 0.012], { r: 0.008, finish: 'wood' });
            for (let i = 0; i < 9; i++) rough.box([0.085, 0.018, 0.02], '#5596a0', [s * (w / 2 + 0.12), -0.18 + i * 0.045, 0.028], { turn: [0.5, 0, 0], r: 0 });
          }
        // 꽃 상자
        k.box([w + 0.12, 0.075, 0.09], '#7a4a2e', [0, -0.2, 0.085], { r: 0.01, finish: 'wood' });
        for (let i = 0; i < 8; i++) rough.ball(0.032, ['#5f9a58', '#e2566a', '#5f9a58', '#f0c05a'][i % 4], [-w / 2 + (i * w) / 7, -0.15 + (i % 2) * 0.02, 0.095]);
      });
    /** 사다리꼴 지붕면에 줄지어 얹은 기와 */
    const tiles = (rows: number, width: (t: number) => number, at: (t: number) => V3, tilt: number, color = ROOF) => {
      for (let r = 0; r < rows; r++) {
        const t = (r + 0.5) / rows;
        const [w, [x, y, z]] = [width(t), at(t)];
        const n = Math.max(1, Math.round(w / 0.13));
        for (let c = 0; c < n; c++) rough.box([w / n - 0.01, 0.105, 0.024], [color, '#4c8790', '#356770', '#5a949a'][(r * 7 + c * 5) % 4], [x - w / 2 + ((c + 0.5) * w) / n, y, z], { turn: [tilt, 0, 0], r: 0.008 });
      }
    };
    /** 네모뿔 지붕 */
    const roof = (x: number, y: number, z: number, w: number, d: number, h: number) => {
      k.box([w + 0.14, 0.09, d + 0.14], TRIM, [x, y, z]).box([w + 0.2, 0.03, d + 0.2], TRIM, [x, y + 0.05, z], { r: 0.01 });
      k.lathe([[0.74, 0], [0.62, 0.12], [0.36, 0.62], [0.05, 1], [0, 1]], ROOF, [x, y + 0.03, z], { sides: 4, scale: [w, h, d], turn: [0, 0, 0] });
      for (let i = 0; i < Math.round(w / 0.1); i++) k.box([0.035, 0.035, 0.03], TRIM, [x - w / 2 + 0.05 + i * 0.1, y - 0.055, z + d / 2 + 0.05], { r: 0 });
      k.tube(0.012, 0.022, 0.36, BRASS, [x, y + h + 0.16, z], { finish: 'metal' }).ball(0.055, BRASS, [x, y + h + 0.05, z], { finish: 'metal' });
      k.slab([[0, 0], [0.16, 0.03], [0.13, -0.015], [0.16, -0.06]], 0.012, BRASS, [x, y + h + 0.28, z], { finish: 'metal', bevel: 0.004 });
    };
    /** 벽 모서리의 엇갈린 모퉁잇돌 */
    const quoins = (x: number, z: number, h: number, y0 = 0) => {
      for (let i = 0; i < Math.floor(h / 0.12); i++) rough.box([i % 2 ? 0.15 : 0.1, 0.105, i % 2 ? 0.1 : 0.15], i % 3 ? STONE : '#bfb0c6', [x, y0 + 0.06 + i * 0.12, z], { r: 0.014 });
    };
    // 몸채: 비늘 판자벽
    k.box([2.7, 1.7, 1.5], WALL, [0, 0.85, 0], { r: 0.02 }).box([2.82, 0.08, 1.62], TRIM, [0, 0.9, 0]).box([2.8, 0.16, 1.6], STONE, [0, 0.08, 0], { r: 0.02 });
    for (let i = 0; i < 19; i++) k.box([2.71, 0.012, 1.51], '#694a7a', [0, 0.2 + i * 0.082, 0], { r: 0 });
    for (let i = 0; i < 22; i++) rough.box([0.13, 0.075, 0.03], i % 2 ? '#9a8aa6' : '#b7a8c0', [-1.33 + i * 0.127, 0.06 + (i % 2) * 0.05, 0.8], { r: 0.01 });
    for (const x of [-1, 1]) quoins(x * 1.33, 0.73, 1.68);
    for (let i = 0; i < 27; i++) k.box([0.05, 0.05, 0.05], TRIM, [-1.3 + i * 0.1, 0.835, 0.79], { r: 0 });
    k.group({ at: [0, 1.7, 0] }, () => {
      k.box([2.9, 0.09, 1.7], TRIM, [0, 0, 0]);
      for (let i = 0; i < 28; i++) k.box([0.055, 0.055, 0.05], TRIM, [-1.35 + i * 0.1, -0.06, 0.82], { r: 0 });
      k.slab([[-1.5, 0], [-1.05, 0.72], [1.05, 0.72], [1.5, 0]], 1.45, ROOF, [0, 0.03, 0], { bevel: 0.08 });
      tiles(7, (t) => 2.95 - t * 0.88, (t) => [0, 0.02 + t * 0.74, 0.82], 0);
      k.box([2.1, 0.06, 0.95], TRIM, [0, 0.8, 0]);
      for (let i = 0; i < 15; i++) if (Math.abs(-0.98 + i * 0.14) > 0.5) k.lathe([[0.018, 0], [0.026, 0.03], [0.01, 0.06], [0.01, 0.11], [0, 0.17]], BRASS, [-0.98 + i * 0.14, 0.82, 0.44], { finish: 'metal', sides: 8 });
      // 지붕창
      for (const x of [-0.78, 0.86]) {
        k.box([0.34, 0.36, 0.3], WALL, [x, 0.3, 0.76]).slab([[-0.25, 0], [0.25, 0], [0, 0.24]], 0.36, ROOF, [x, 0.48, 0.76], { bevel: 0.02 }).slab([[-0.17, 0.02], [0.17, 0.02], [0, 0.17]], 0.02, TRIM, [x, 0.48, 0.965], { bevel: 0.004 });
        k.box([0.24, 0.26, 0.03], TRIM, [x, 0.3, 0.915]).box([0.18, 0.2, 0.03], '#ffcf6a', [x, 0.3, 0.922], { finish: 'glow', r: 0.004 }).box([0.014, 0.2, 0.03], TRIM, [x, 0.3, 0.93], { r: 0 }).box([0.18, 0.014, 0.03], TRIM, [x, 0.3, 0.93], { r: 0 });
      }
    });
    window(-0.95, 0.5, 0.76, true);
    window(0.92, 0.5, 0.76, false);
    for (const [x, lit] of [[-0.95, false], [-0.38, true], [0.38, true], [0.95, true]] as const) window(x, 1.27, 0.76, lit, 0, 0.2);
    // 왼쪽 탑: 벽돌 띠와 비늘 지붕
    const oct = { sides: 8, turn: [0, Math.PI / 8, 0] as V3 };
    k.tube(0.46, 0.5, 2.6, '#8d6697', [-1.55, 1.3, 0.35], oct).tube(0.54, 0.54, 0.1, TRIM, [-1.55, 2.6, 0.35], oct);
    for (const y of [0.06, 0.92, 1.76]) k.tube(0.52, 0.52, 0.055, TRIM, [-1.55, y, 0.35], oct);
    around(8, (_x, _z, a) => { for (let i = 0; i < 20; i++) rough.box([0.07, 0.05, 0.03], i % 2 ? STONE : '#bfb0c6', [-1.55 + Math.cos(a + 0.39) * 0.485, 0.13 + i * 0.125, 0.35 + Math.sin(a + 0.39) * 0.485], { turn: [0, Math.PI / 2 - a - 0.39, 0], r: 0.008 }); });
    k.lathe([[0.66, 0], [0.42, 0.42], [0.2, 1], [0, 1.35]], ROOF, [-1.55, 2.62, 0.35], oct);
    for (let r = 0; r < 10; r++) {
      const t = (r + 0.4) / 10;
      const y = t * 1.3;
      const q = y < 0.42 ? 0.66 - (y / 0.42) * 0.24 : y < 1 ? 0.42 - ((y - 0.42) / 0.58) * 0.22 : 0.2 - ((y - 1) / 0.35) * 0.2;
      const n = Math.max(6, Math.round(q * 40));
      for (let c = 0; c < n; c++) {
        const a = ((c + (r % 2) * 0.5) / n) * Math.PI * 2;
        rough.box([0.13, 0.15, 0.02], [ROOF, '#4c8790', '#356770'][(r + c * 2) % 3], [-1.55 + Math.sin(a) * (q * 0.97 + 0.012), 2.64 + y, 0.35 + Math.cos(a) * (q * 0.97 + 0.012)], { turn: [-0.42, a, 0], r: 0.006 });
      }
    }
    k.lathe([[0.05, 0], [0.08, 0.04], [0.03, 0.09], [0.06, 0.16], [0, 0.32]], BRASS, [-1.55, 3.93, 0.35], { finish: 'metal' });
    window(-1.55, 0.5, 0.84, false, 0, 0.2, false);
    window(-1.55, 1.35, 0.82, true, 0, 0.2, false);
    window(-1.55, 2.16, 0.8, true, 0, 0.2, false);
    // 오른쪽 부속채
    k.box([0.95, 1.25, 1.1], '#8d6697', [1.75, 0.62, 0.1], { r: 0.02 }).box([1.02, 0.14, 1.17], STONE, [1.75, 0.07, 0.1], { r: 0.02 });
    for (let i = 0; i < 13; i++) k.box([0.96, 0.012, 1.11], '#775383', [1.75, 0.2 + i * 0.082, 0.1], { r: 0 });
    quoins(2.2, 0.63, 1.2);
    roof(1.75, 1.27, 0.1, 0.95, 1.1, 0.75);
    window(1.75, 0.66, 0.66, true);
    // 시계탑
    k.box([0.86, 1.35, 0.86], '#8d6697', [0.05, 2.7, 0], { r: 0.02 }).box([0.96, 0.07, 0.96], TRIM, [0.05, 2.5, 0]);
    for (const x of [-1, 1]) quoins(0.05 + x * 0.41, 0.41, 0.8, 2.54);
    roof(0.05, 3.38, 0, 0.9, 0.9, 1.15);
    k.group({ at: [0.05, 2.92, 0.44] }, () => {
      k.lathe([[0.3, 0], [0.37, 0], [0.385, 0.03], [0.36, 0.065], [0.3, 0.07], [0.285, 0.04]], BRASS, [0, 0, -0.01], { turn: FLAT, finish: 'metal', sides: 44 }).tube(0.29, 0.29, 0.03, '#fff0c4', [0, 0, 0.02], { turn: FLAT, finish: 'glow', sides: 40 });
      around(24, (x, y) => k.ball(0.014, '#ffe6a0', [x * 0.345, y * 0.345, 0.055], { finish: 'metal' }));
      around(12, (x, y, a, i) => k.box([i % 3 ? 0.04 : 0.065, i % 3 ? 0.014 : 0.024, 0.012], '#3a2233', [x * 0.235, y * 0.235, 0.038], { turn: [0, 0, a], r: 0 }));
      around(48, (x, y, a) => k.box([0.012, 0.005, 0.01], '#8a5a3c', [x * 0.275, y * 0.275, 0.036], { turn: [0, 0, a], r: 0 }));
      k.ring(0.15, 0.005, '#c98a4c', [0, 0, 0.038], { finish: 'metal' });
    });
    // 현관: 계단, 기둥, 박공, 등불
    k.box([0.62, 0.95, 0.12], TRIM, [0, 0.47, 0.78]).box([0.46, 0.8, 0.14], '#a5403c', [0, 0.4, 0.79], { finish: 'wood' }).ball(0.028, BRASS, [0.05, 0.4, 0.875], { finish: 'metal' }).box([0.012, 0.8, 0.02], '#5f1f22', [0, 0.4, 0.862], { r: 0 });
    for (const x of [-0.115, 0.115]) for (const [y, h] of [[0.2, 0.24], [0.56, 0.32]]) k.box([0.15, h, 0.02], '#c25a50', [x, y, 0.86], { r: 0.012, finish: 'wood' });
    k.ring(0.035, 0.009, BRASS, [-0.115, 0.6, 0.878], { finish: 'metal' });
    k.box([1.0, 0.07, 0.52], TRIM, [0, 1.0, 0.98]).slab([[-0.52, 0], [0.52, 0], [0, 0.27]], 0.46, ROOF, [0, 1.04, 0.99], { bevel: 0.015 }).slab([[-0.4, 0.02], [0.4, 0.02], [0, 0.21]], 0.02, TRIM, [0, 1.04, 1.235], { bevel: 0.006 }).ball(0.05, BRASS, [0, 1.13, 1.255], { finish: 'metal', scale: [1, 1, 0.4] });
    for (const x of [-0.4, 0.4]) {
      k.lathe([[0.065, 0], [0.07, 0.03], [0.048, 0.06], [0.044, 0.5], [0.04, 0.86], [0.065, 0.92], [0.07, 0.96]], TRIM, [x, 0, 1.16]);
      k.lathe([[0.03, 0], [0.05, 0.02], [0.05, 0.1], [0.02, 0.13], [0, 0.15]], '#ffcf6a', [x * 1.02, 0.6, 1.25], { finish: 'glow', sides: 8 }).lathe([[0.06, 0], [0.03, 0.04], [0, 0.06]], BRASS, [x * 1.02, 0.72, 1.25], { finish: 'metal', sides: 8 });
    }
    [[0.9, 1.05], [1.0, 1.2], [1.1, 1.35]].forEach(([w, z], i) => k.box([w, 0.05, 0.2], i % 2 ? STONE : '#bfb0c6', [0, 0.075 - i * 0.035, z], { r: 0.012 }));
    // 굴뚝
    for (const [x, h] of [[-0.75, 0.55], [0.95, 0.42]]) {
      k.box([0.22, h, 0.24], '#a5524a', [x, 2.45 + h / 2, -0.3]).box([0.28, 0.07, 0.3], TRIM, [x, 2.46 + h, -0.3]);
      for (let r = 0; r < Math.floor(h / 0.06); r++) for (let c = 0; c < 3; c++) k.box([0.066, 0.045, 0.02], (r + c) % 2 ? '#c0675a' : '#944540', [x - 0.072 + c * 0.072, 2.48 + r * 0.06, -0.178], { r: 0 });
      for (const s of [-0.06, 0.06]) k.tube(0.035, 0.042, 0.13, '#c97a4c', [x + s, 2.55 + h, -0.3]);
    }
    // 벽을 타고 오른 담쟁이
    const rnd = seeded(4);
    for (const [x, z, h] of [[1.24, 0.8, 1.5], [-1.12, 0.86, 1.15], [2.1, 0.68, 0.95], [0.4, 0.8, 0.8]] as V3[]) {
      k.wire(Array.from({ length: 7 }, (_, i): V3 => [x + Math.sin(i * 1.9) * 0.05, (i / 6) * h, z]), 0.012, '#4a5f38');
      for (let i = 0; i < 46; i++) {
        const t = rnd();
        leaf(rough, [x + (rnd() - 0.5) * 0.3 * (1.15 - t), t * h, z + 0.02 + rnd() * 0.035], [0.5, rnd() * 2 - 1, rnd() * 6], 0.052 + rnd() * 0.03, ['#4f8a4c', '#6da858', '#3d7044', '#a8b050'][i % 4]);
      }
    }
    // 매달린 땅: 흙과 바위, 늘어진 뿌리
    k.lathe([[0, -0.02], [2.5, -0.02], [2.75, -0.12], [2.5, -0.35], [1.7, -0.75], [1.1, -1.5], [0, -1.9]].reverse() as [number, number][], '#54405a', [0, 0, 0], { sides: 23, scale: [1.12, 1, 0.75], finish: 'cloth' });
    k.tube(2.62, 2.66, 0.12, '#5f9070', [0, -0.05, 0], { sides: 44, scale: [1.12, 1, 0.75], finish: 'cloth' });
    for (let i = 0; i < 70; i++) {
      const a = rnd() * 6.28;
      const t = rnd();
      const q = t < 0.4 ? 2.62 - t * 2.2 : 1.7 - (t - 0.4) * 1.9;
      k.add(new THREE.DodecahedronGeometry(0.09 + rnd() * 0.15, 0), ['#6a5470', '#483650', '#7d6884'][i % 3], { at: [Math.cos(a) * q * 1.12, -0.15 - t * 1.45, Math.sin(a) * q * 0.75], turn: [i, i * 2, i * 3] });
    }
    around(52, (x, z, _, i) => rough.ball(0.07 + (i % 3) * 0.025, i % 2 ? '#6da078' : '#568a66', [x * 2.9, -0.07 - (i % 4) * 0.02, z * 1.95], { finish: 'cloth', scale: [1, 0.8, 1] }));
    for (let i = 0; i < 16; i++) {
      const a = rnd() * 6.28;
      const [x, z, l] = [Math.cos(a) * (1 + rnd() * 1.4), Math.sin(a) * (0.7 + rnd()), 0.3 + rnd() * 0.5];
      k.wire([[x, -0.45, z], [x + 0.05, -0.65 - l * 0.4, z + 0.03], [x - 0.05, -0.75 - l * 0.8, z], [x + 0.04, -0.8 - l * 1.2, z + 0.02]], 0.014, '#8a7060');
    }
    // 덤불과 울타리, 디딤돌
    for (let i = 0; i < 18; i++) {
      const a = rnd() * 6.28;
      const x = Math.cos(a) * 2.45;
      const z = Math.sin(a) * 1.6;
      if (z > 0.6 && Math.abs(x) < 0.8) continue;
      const s = 0.12 + rnd() * 0.12;
      for (let j = 0; j < 5; j++) rough.ball(s * (0.6 + rnd() * 0.3), ['#4c8566', '#6da078', '#77a870'][(i + j) % 3], [x + (rnd() - 0.5) * s * 1.6, s * (0.5 + rnd() * 0.6), z + (rnd() - 0.5) * s * 1.4], { finish: 'cloth' });
      if (i % 3 === 0) for (let j = 0; j < 5; j++) rough.ball(0.028, '#f0a0b4', [x + (rnd() - 0.5) * s * 1.8, s * (0.9 + rnd() * 0.5), z + s * 0.75]);
    }
    for (let i = 0; i < 26; i++) {
      const a = 0.3 + (i / 25) * (Math.PI - 0.6);
      if (Math.abs(a - Math.PI / 2) < 0.2) continue;
      const [x, z] = [Math.cos(a) * 2.72, Math.sin(a) * 1.82];
      k.slab([[-0.03, 0], [0.03, 0], [0.03, 0.2], [0, 0.26], [-0.03, 0.2]], 0.02, '#efe4cc', [x, 0, z], { turn: [0, Math.PI / 2 - a, 0], bevel: 0.004 });
    }
    for (let i = 0; i < 4; i++) k.tube(0.16 - i * 0.008, 0.17, 0.03, i % 2 ? STONE : '#bfb0c6', [Math.sin(i * 1.5) * 0.05, 0.02, 1.5 + i * 0.11], { scale: [1.2, 1, 0.5], sides: 9 });
    this.house.add(k.build(), rough.build());
    for (const [x, y, z] of [[-0.42, 1.3, 1], [0.42, 1.3, 1], [0.95, 1.3, 1], [-0.95, 0.5, 1], [1.75, 0.7, 0.95], [-1.55, 1.7, 1.1]]) {
      const g = halo('#ffb84d', 1.3, 0.35);
      g.position.set(x, y, z);
      this.house.add(g);
    }
    const face = halo('#ffe5a0', 1.7, 0.5);
    face.position.set(0.05, 2.92, 0.7);
    this.house.add(face);
    const h = new Kit();
    h.slab([[-0.012, -0.05], [0.012, -0.05], [0.018, 0.13], [0, 0.21], [-0.018, 0.13]], 0.012, '#3a2233', [0, 0, 0], { bevel: 0.003 }).slab([[-0.012, -0.03], [0.012, -0.03], [0.024, 0.08], [0, 0.15], [-0.024, 0.08]], 0.012, '#9c2f35', [0, 0, 0.012], { turn: [0, 0, -1.9], bevel: 0.003 }).ball(0.024, BRASS, [0, 0, 0.02], { finish: 'metal' });
    this.hand = h.build();
    this.hand.position.set(0.05, 2.92, 0.5);
    this.house.add(this.hand);
    this.house.rotation.z = Math.PI;
    this.scene.add(this.house);
  }

  private buildIsland(): void {
    const k = new Kit();
    addRoom(k, THEMES[0], [0, 0, 0], { exits: 10, heights: [0.14, 0.14, 0.12, 0.14], seed: 2, decorate: false });
    addProp(k, 0, [-0.66, 0, -0.55], 0.62, 0.3);
    addProp(k, 36, [0.66, 0, -0.55], 0.6, -0.3);
    k.lathe([[0, -0.9], [0.24, -0.75], [0.62, -0.35], [0.85, 0]], '#54405a', [0, -0.27, 0], { sides: 13, finish: 'cloth' });
    const rnd = seeded(15);
    for (let i = 0; i < 26; i++) {
      const [a, t] = [rnd() * 6.28, rnd()];
      k.add(new THREE.DodecahedronGeometry(0.06 + rnd() * 0.09, 0), ['#6a5470', '#483650', '#7d6884'][i % 3], { at: [Math.cos(a) * (0.84 - t * 0.7), -0.32 - t * 0.72, Math.sin(a) * (0.84 - t * 0.7)], turn: [i, i * 2, i * 3] });
    }
    for (let i = 0; i < 9; i++) k.wire([[Math.sin(i * 0.7) * 0.6, -0.5, Math.cos(i * 0.7) * 0.6], [Math.sin(i * 0.7) * 0.56, -0.8, Math.cos(i * 0.7) * 0.62], [Math.sin(i * 0.7) * 0.6, -1.05 - (i % 3) * 0.1, Math.cos(i * 0.7) * 0.52]], 0.011, '#8a7060');
    this.island.add(k.build());
    const floor = new THREE.Mesh(floorGeometry, floorMaterial(0));
    floor.position.y = 0.002;
    floor.receiveShadow = true;
    this.island.add(floor);
    this.heroes.forEach((h, i) => {
      h.root.position.set(i ? 0.33 : -0.33, 0, 0.25);
      h.root.scale.setScalar(0.8);
      this.island.add(h.root);
    });
    this.island.position.set(0, -2.95, 1.6);
    this.scene.add(this.island);
  }

  private buildClouds(): void {
    const rnd = seeded(9);
    for (let i = 0; i < 9; i++) {
      const k = new Kit();
      for (let j = 0; j < 6; j++) k.ball(0.28 + rnd() * 0.3, i % 2 ? '#6d63a8' : '#8a78b8', [(j - 2.5) * 0.36, rnd() * 0.22, rnd() * 0.3], { scale: [1.2, 0.72, 0.9] });
      const mesh = k.build(false);
      mesh.position.set((rnd() - 0.5) * 12, -3.6 + i * 0.95, -3 - rnd() * 5);
      mesh.scale.setScalar(0.8 + rnd() * 0.9);
      this.clouds.push({ mesh, speed: 0.07 + rnd() * 0.12 });
      this.scene.add(mesh);
    }
  }

  framing(): Framing {
    return {
      target: new THREE.Vector3(0, -0.5, 0),
      points: [new THREE.Vector3(-2.35, 2.75, 0), new THREE.Vector3(2.35, 2.75, 0), new THREE.Vector3(0, -3.75, 1.4)],
      pitch: 0.06,
      yaw: 0,
      fov: 30,
    };
  }

  update(time: number): void {
    this.house.position.set(0, 2.1 + Math.sin(time * 0.6) * 0.09, 0);
    this.house.rotation.y = Math.sin(time * 0.22) * 0.32;
    this.house.rotation.z = Math.PI + Math.sin(time * 0.45) * 0.02;
    this.hand.rotation.z = -time * 0.6;
    this.island.position.y = -2.95 + Math.sin(time * 0.8 + 1) * 0.07;
    this.island.rotation.y = Math.sin(time * 0.35) * 0.18;
    this.heroes.forEach((h, i) => {
      h.animate(time + i * 1.7, 0);
      h.root.rotation.y = (i ? -0.25 : 0.25) + Math.sin(time * 0.5 + i) * 0.2;
    });
    for (const c of this.clouds) {
      c.mesh.position.x += c.speed * 0.016;
      if (c.mesh.position.x > 7.5) c.mesh.position.x = -7.5;
    }
    this.dust(time);
  }
}
const BRASS = '#d9a441';
const FLAT: V3 = [Math.PI / 2, 0, 0];
