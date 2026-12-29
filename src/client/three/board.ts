import * as THREE from 'three';
import type { FullMap, GuideMap } from '../../shared/protocol';
import { trailParts } from '../art';
import { smallHero as hero, smallLandlord, type Figure } from './figures';
import { clamp01, damp, dispose, easeOutBack, halo, Kit, seeded } from './kit';
import { around } from './props-families';
import { addDust, addLights, backdrop } from './light';
import { addProp } from './props';
import { addBars, addRoom, addRubble, addTrap, CELL, floorGeometry, floorMaterial, THEMES } from './room';
import type { Framing, Play } from './stage';
import { addScrap } from './walk';

export interface BoardState {
  map: FullMap & Partial<GuideMap>;
  section: number;
  gap: number;
  marker: number | null;
  pin: number | null;
  /** 결과 화면에서 다시 걸어 볼 길 */
  trail?: number[];
}

/** 안내 담당의 세계. 저택 전체가 하늘에 뜬 보드게임 판으로 보인다. */
export class BoardScene implements Play {
  readonly scene = new THREE.Scene();
  onCell: (cell: number) => void = () => {};
  private cols: number;
  private rows: number;
  private traps: THREE.Group | null = null;
  private trapKey = '';
  /** 구역마다 지어 둔 방들과 그때 찢겨 있던 방. 조각을 받으면 다시 짓는다. */
  private sections: { group: THREE.Group; torn: string; born: number }[] = [];
  private bars = new Map<string, { group: THREE.Group; open: boolean }>();
  private scraps: { group: THREE.Group; cell: number }[] = [];
  private time = 0;
  private alarms: THREE.Sprite[] = [];
  private piece: Figure;
  private pieces: Figure[] = [];
  private flag: THREE.Group;
  private boss = smallLandlord();
  private gates: { leaves: THREE.Group[]; open: number; section: number }[] = [];
  private spots: THREE.PointLight;
  private dust: (t: number) => void;
  private state: BoardState;
  private trail: THREE.Vector3[] = [];

  constructor(moverSeat: number, state: BoardState) {
    this.state = state;
    const { map } = state;
    this.cols = map.cols;
    this.rows = map.rows;
    const scene = this.scene;
    scene.background = backdrop('#2b2550', '#100d24', 260);
    scene.environmentIntensity = 0.3;
    addLights(scene, { key: '#ffe0b0', power: 2.1, ambient: 0.75, from: [-7, 15, 8], reach: 12 });
    this.spots = new THREE.PointLight('#ffc36b', 26, 13, 1.4);
    scene.add(this.spots);

    this.buildTray();
    map.doors.forEach((cell, i) => this.buildGate(cell, i));

    this.piece = hero(moverSeat);
    this.piece.root.scale.setScalar(1.05);
    this.pieces = [this.piece];
    if (state.trail) {
      const friend = hero(1 - moverSeat);
      friend.root.scale.setScalar(1.05);
      this.pieces.push(friend);
      this.drawTrail(state.trail);
    }
    this.flag = this.buildFlag();
    this.boss.root.scale.setScalar(1.6);
    this.boss.root.rotation.x = -0.95;
    this.boss.root.visible = !state.trail;
    // 판 아래에 있어 그림자가 보이지 않는다.
    this.boss.root.traverse((o) => (o.castShadow = false));
    scene.add(...this.pieces.map((p) => p.root), this.flag, this.boss.root);
    this.dust = addDust(scene, 70, [18, 7, 24], '#ffe3a8', 0.06);
    this.sync(state, true);
  }

  private spot(cell: number): THREE.Vector3 {
    return new THREE.Vector3(((cell % this.cols) - (this.cols - 1) / 2) * CELL, 0, (Math.floor(cell / this.cols) - (this.rows - 1) / 2) * CELL);
  }

  private buildTray(): void {
    const k = new Kit('low');
    const w = this.cols * CELL;
    const d = this.rows * CELL;
    k.box([w + 0.9, 0.5, d + 0.9], '#54301f', [0, -0.56, 0], { r: 0.16, finish: 'wood' });
    k.box([w + 0.24, 0.2, d + 0.24], '#2a1626', [0, -0.34, 0], { r: 0.04 });
    for (const [sx, sz, len, turned] of [[0, -1, w, 0], [0, 1, w, 0], [-1, 0, d, 1], [1, 0, d, 1]])
      k.group({ at: [(sx * (w + 0.6)) / 2, -0.24, (sz * (d + 0.6)) / 2], turn: [0, turned ? Math.PI / 2 : 0, 0] }, () => {
        // 테두리: 나무 위에 짙은 상감, 마름모와 구슬, 양옆의 놋쇠 줄
        k.box([len + 0.9, 0.34, 0.32], '#7b4a2c', [0, 0, 0], { r: 0.08, finish: 'wood' }).box([len - 0.5, 0.03, 0.17], '#3a1c26', [0, 0.166, 0], { r: 0.01, finish: 'wood' });
        for (const z of [-0.1, 0.1]) k.box([len - 0.46, 0.035, 0.022], '#e0ae50', [0, 0.172, z], { finish: 'metal', r: 0.008 });
        const n = Math.round(len / 0.62);
        for (let i = 0; i < n; i++) {
          const x = -len / 2 + 0.4 + ((i + 0.5) * (len - 0.8)) / n;
          k.box([0.1, 0.03, 0.1], i % 2 ? '#e0ae50' : '#f0e2c0', [x, 0.18, 0], { turn: [0, Math.PI / 4, 0], finish: i % 2 ? 'metal' : 'china', r: 0.008 });
          for (const s of [-1, 1]) k.ball(0.026, '#c9853c', [x + s * 0.15, 0.182, 0], { finish: 'metal' });
          // 옆면의 홈과 못
          for (const s of [-1, 1]) k.box([0.36, 0.13, 0.02], '#8f5a36', [x, -0.02, s * 0.162], { r: 0.008, finish: 'wood' }).ball(0.02, '#e0ae50', [x + 0.27, -0.02, s * 0.165], { finish: 'metal' });
        }
      });
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        k.group({ at: [(x * (w + 0.6)) / 2, -0.18, (z * (d + 0.6)) / 2] }, () => {
          k.box([0.66, 0.36, 0.66], '#c98f38', [0, 0, 0], { finish: 'metal', r: 0.1 }).box([0.5, 0.05, 0.5], '#6d1f3c', [0, 0.18, 0], { finish: 'china', r: 0.03 });
          for (const s of [-1, 1]) for (const t of [-1, 1]) k.ball(0.05, '#f0c871', [s * 0.26, 0.19, t * 0.26], { finish: 'metal' });
          around(8, (cx, cz, a) => k.ball(0.085, '#f0c871', [cx * 0.15, 0.21, cz * 0.15], { finish: 'metal', scale: [1.2, 0.4, 0.5], turn: [0, -a, 0] }));
          k.lathe([[0.12, 0], [0.15, 0.03], [0.08, 0.07], [0.13, 0.17], [0.09, 0.25], [0.03, 0.29], [0, 0.35]], '#f0c871', [0, 0.2, 0], { finish: 'metal' });
        });
    // 위 테두리의 나침반과 구역 사이 놋쇠 띠
    k.group({ at: [0, -0.02, (d + 0.6) / 2] }, () => {
      k.tube(0.27, 0.29, 0.06, '#c98f38', [0, 0, 0], { finish: 'metal', sides: 40 }).tube(0.22, 0.22, 0.07, '#22305c', [0, 0.002, 0], { finish: 'china', sides: 40 });
      around(8, (_x, _z, a, i) => k.slab([[-0.035, 0], [0.035, 0], [0, i % 2 ? 0.12 : 0.2]], 0.014, i % 2 ? '#e0ae50' : '#fff0c8', [0, 0.046, 0], { turn: [-Math.PI / 2, 0, a], bevel: 0.003 }));
      k.ball(0.036, '#d5433a', [0, 0.06, 0], { finish: 'china', scale: [1, 0.6, 1] });
    });
    // 판 아래로 뒤집힌 지붕이 매달려 있다. 넓은 화면에서는 판 옆으로 귀퉁이만 삐져나와 보여 뺀다.
    if (innerWidth < 700 || innerHeight < 560) k.lathe([[8.6, 0], [6.4, -2.4], [6.8, -2.6], [3.2, -5.6], [0, -7]], '#33285a', [0, -0.8, 0], { sides: 4, turn: [0, Math.PI / 4, 0], scale: [0.86, 1, 1.25], finish: 'cloth' });
    this.scene.add(k.build());
  }

  private buildSection(section: number): THREE.Group {
    const { map } = this.state;
    const size = map.exits.length / THEMES.length;
    const k = new Kit('low');
    const furniture = new Kit();
    const floors = new THREE.InstancedMesh(floorGeometry, floorMaterial(section), size);
    floors.receiveShadow = true;
    for (let i = 0; i < size; i++) {
      const cell = section * size + i;
      const p = this.spot(cell);
      if (map.torn?.includes(cell)) {
        this.addHole(k, p, cell);
        floors.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
        continue;
      }
      // 문이 있는 벽은 뚫어 두고 문짝을 단다.
      const exits = map.exits[cell] | (map.doors.includes(cell) ? 4 : 0) | (section > 0 && cell === map.doors[section - 1] + this.cols ? 1 : 0);
      addRoom(k, THEMES[section], [p.x, 0, p.z], { exits, heights: [0.46, 0.46, 0.46, 0.46], seed: cell, decorate: false, chart: true });
      floors.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, 0.002, p.z));
      // 무너졌던 통로는 탈출한 뒤에만 보인다. 두 방이 나눠 가지므로 한쪽에서만 그린다.
      const fallen = map.rubble?.[cell] ?? 0;
      if (fallen & 2) addRubble(k, [p.x + CELL / 2, 0, p.z], true, 1.1);
      if (fallen & 4) addRubble(k, [p.x, 0, p.z + CELL / 2], false, 1.1);
      const id = map.landmarks[cell];
      if (id === null) continue;
      addProp(furniture, id, [p.x, 0, p.z - 0.06], 1.02, 0.1, 'low');
    }
    return new THREE.Group().add(k.build(), furniture.build(), floors);
  }

  /** 찢겨 나간 자리. 판의 나뭇바닥이 드러나고 둘레에 뜯긴 종이가 너덜거린다. */
  private addHole(k: Kit, p: THREE.Vector3, cell: number): void {
    const torn = this.state.map.torn!;
    const rnd = seeded(cell + 5);
    const half = CELL / 2;
    k.box([CELL, 0.05, CELL], '#2a1a24', [p.x, -0.06, p.z], { r: 0, finish: 'wood' });
    for (let i = 0; i < 4; i++) k.box([CELL - 0.02, 0.03, CELL / 4 - 0.03], i % 2 ? '#4a2f2a' : '#543630', [p.x, -0.035, p.z - half + (i + 0.5) * (CELL / 4)], { r: 0.006, finish: 'wood' });
    for (let i = 0; i < 3; i++) k.tube(0.022, 0.022, 0.012, '#c98f38', [p.x + (rnd() - 0.5) * 1.3, -0.012, p.z + (rnd() - 0.5) * 1.3], { finish: 'metal', sides: 10 });
    // 이웃한 방이 남아 있는 쪽에만 뜯긴 가장자리를 두른다.
    const sides: [number, boolean][] = [[cell - this.cols, true], [cell + 1, cell % this.cols < this.cols - 1], [cell + this.cols, true], [cell - 1, cell % this.cols > 0]];
    sides.forEach(([next, near], dir) => {
      if (near && torn.includes(next)) return;
      k.group({ at: [p.x, 0, p.z], turn: [0, -dir * (Math.PI / 2), 0] }, () => {
        const steps = 11;
        const edge: [number, number][] = [[-half, 0], ...Array.from({ length: steps + 1 }, (_, i): [number, number] => [-half + (i / steps) * CELL, -(0.13 + rnd() * 0.24)]), [half, 0]];
        k.slab(edge.map(([x, y]) => [x, y * 1.25] as [number, number]), 0.012, '#a97c46', [0, 0.02, -half], { turn: [-Math.PI / 2, 0, 0], bevel: 0.003, finish: 'cloth' });
        k.slab(edge, 0.016, '#f0dfb4', [0, 0.045, -half], { turn: [-Math.PI / 2 + 0.07, 0, 0], bevel: 0.004, finish: 'cloth' });
        k.group({ at: [(rnd() - 0.5) * 0.8, 0.09, -half + 0.22], turn: [-1.1, 0, 0.2] }, () => k.slab([[-0.14, 0.1], [0.14, 0.1], [0.05, -0.04], [-0.02, -0.12]], 0.012, '#fbeecb', [0, 0, 0], { bevel: 0.003, finish: 'cloth' }));
      });
    });
  }

  /** 쇠창살, 지도 조각, 찢긴 방을 지금 상태에 맞춘다. */
  private syncVault(first: boolean): void {
    const { map } = this.state;
    const size = map.exits.length / THEMES.length;
    for (let s = 0; s < THEMES.length; s++) {
      const torn = (map.torn ?? []).filter((c) => Math.floor(c / size) === s).join();
      const old = this.sections[s];
      if (old?.torn === torn) continue;
      if (old) {
        this.scene.remove(old.group);
        dispose(old.group);
      }
      const group = this.buildSection(s);
      this.scene.add(group);
      this.sections[s] = { group, torn, born: first ? -9 : this.time };
    }
    for (const { cell, dir, open } of map.bars ?? []) {
      const at = `${cell},${dir}`;
      if (!this.bars.has(at)) {
        const k = new Kit();
        addBars(k, [0, 0, 0], dir === 1, 0.6, 1.7, true);
        const group = k.build();
        const p = this.spot(cell);
        group.position.set(p.x + (dir === 1 ? CELL / 2 : 0), open ? -1.4 : 0, p.z + (dir === 2 ? CELL / 2 : 0));
        // 위에서 내려다봐도 창살로 보이도록 뒤로 눕힌다.
        if (dir === 2) group.rotation.x = -0.62;
        else group.rotation.z = p.x < 0 ? 0.62 : -0.62;
        this.scene.add(group);
        this.bars.set(at, { group, open });
      }
      this.bars.get(at)!.open = open;
    }
    const lying = (map.scraps ?? []).filter((c): c is number => c !== null);
    this.scraps = this.scraps.filter((s) => {
      if (lying.includes(s.cell)) return true;
      this.scene.remove(s.group);
      dispose(s.group);
      return false;
    });
    for (const cell of lying) {
      if (this.scraps.some((s) => s.cell === cell)) continue;
      const k = new Kit();
      addScrap(k);
      const group = k.build();
      const glow = halo('#ffe08a', 2.4, 0.45);
      group.add(glow);
      group.scale.setScalar(1.55);
      group.rotation.x = -1.05;
      group.position.copy(this.spot(cell)).setY(0.35);
      this.scene.add(group);
      this.scraps.push({ group, cell });
    }
  }

  private buildGate(cell: number, index: number): void {
    const p = this.spot(cell);
    const last = index === THEMES.length - 1;
    const z = p.z + CELL / 2;
    const k = new Kit();
    const color = ['#b0413b', '#2f7f72', '#4c58a8'][index];
    for (const x of [-0.5, 0.5]) {
      k.box([0.26, 0.12, 0.4], '#4a2a1e', [p.x + x, 0.06, z], { finish: 'wood' }).box([0.19, 1.0, 0.32], '#7a4a2e', [p.x + x, 0.52, z], { finish: 'wood' });
      for (const d of [-0.05, 0, 0.05]) k.box([0.02, 0.72, 0.02], '#4a2a1e', [p.x + x + d, 0.54, z + 0.165], { r: 0.004 });
      for (const y of [0.16, 0.96]) k.box([0.23, 0.05, 0.36], '#e8bb5c', [p.x + x, y, z], { finish: 'metal', r: 0.012 });
      k.lathe([[0.07, 0], [0.12, 0.04], [0.05, 0.09], [0.13, 0.2], [0.09, 0.28], [0.03, 0.32], [0, 0.38]], '#e8bb5c', [p.x + x, 1.16, z], { finish: 'metal' });
      k.box([0.24, 0.05, 0.38], '#4a2a1e', [p.x + x, 1.14, z], { finish: 'wood', r: 0.012 });
    }
    k.box([1.24, 0.16, 0.34], '#7a4a2e', [p.x, 1.05, z], { finish: 'wood' });
    for (let i = 0; i < 7; i++) k.box([0.05, 0.05, 0.03], '#e8bb5c', [p.x - 0.36 + i * 0.12, 1.0, z + 0.175], { finish: 'metal', turn: [0, 0, Math.PI / 4], r: 0.008 });
    if (last) {
      // 자정의 종탑 시계
      k.group({ at: [p.x, 1.45, z], turn: [-0.4, 0, 0] }, () => {
        k.lathe([[0, 0], [0.45, 0], [0.48, 0.05], [0.47, 0.12], [0.39, 0.14], [0.375, 0.1]], '#d9a441', [0, 0, -0.08], { turn: [Math.PI / 2, 0, 0], finish: 'metal', sides: 44 }).tube(0.385, 0.385, 0.05, '#fff1c9', [0, 0, 0.0], { turn: [Math.PI / 2, 0, 0], sides: 40, finish: 'china' });
        around(12, (x, y, a, i) => k.box([i % 3 ? 0.05 : 0.085, i % 3 ? 0.018 : 0.03, 0.012], '#2b1a2c', [x * 0.31, y * 0.31, 0.03], { turn: [0, 0, a], r: 0 }));
        k.ring(0.2, 0.008, '#b9764a', [0, 0, 0.03], { finish: 'metal' });
        k.slab([[-0.02, -0.04], [0.02, -0.04], [0.028, 0.13], [0, 0.22], [-0.028, 0.13]], 0.014, '#2b1a2c', [0, 0, 0.045], { bevel: 0.004 }).slab([[-0.014, -0.05], [0.014, -0.05], [0.018, 0.2], [0, 0.3], [-0.018, 0.2]], 0.012, '#b0302a', [0, 0, 0.065], { bevel: 0.003 }).ball(0.034, '#e8bb5c', [0, 0, 0.075], { finish: 'metal' });
        around(16, (x, y) => k.ball(0.022, '#ffe08a', [x * 0.435, y * 0.435, 0.065], { finish: 'metal' }));
      });
    } else {
      k.group({ at: [p.x, 1.2, z + 0.1], turn: [-0.4, 0, 0] }, () => {
        k.lathe([[0, 0], [0.2, 0], [0.23, 0.03], [0.21, 0.09], [0.16, 0.11], [0, 0.1]], '#d9a441', [0, 0, -0.05], { turn: [Math.PI / 2, 0, 0], finish: 'metal', sides: 32 }).tube(0.05, 0.05, 0.02, '#2b1424', [0, 0.03, 0.055], { turn: [Math.PI / 2, 0, 0] }).slab([[-0.022, 0], [0.022, 0], [0.04, -0.1], [-0.04, -0.1]], 0.02, '#2b1424', [0, 0.02, 0.055], { bevel: 0.002 });
        around(10, (x, y) => k.ball(0.02, '#ffe08a', [x * 0.185, y * 0.185, 0.045], { finish: 'metal' }));
      });
    }
    this.scene.add(k.build());
    const leaves = [-1, 1].map((side) => {
      const l = new Kit();
      l.box([0.4, 0.86, 0.075], color, [-side * 0.2, 0.43, 0], { finish: 'wood' });
      for (const [y, h] of [[0.62, 0.32], [0.23, 0.26]]) {
        for (const s of [-1, 1]) l.box([0.3, 0.026, 0.1], '#e8bb5c', [-side * 0.2, y + (s * h) / 2, 0], { finish: 'metal', r: 0.008 }).box([0.026, h, 0.1], '#e8bb5c', [-side * 0.2 + s * 0.138, y, 0], { finish: 'metal', r: 0.008 });
        l.box([0.13, 0.13, 0.095], '#e8bb5c', [-side * 0.2, y, 0], { turn: [0, 0, Math.PI / 4], finish: 'metal', r: 0.02 }).ball(0.035, '#fff0c8', [-side * 0.2, y, 0.05], { finish: 'china' });
      }
      l.ring(0.045, 0.013, '#ffe08a', [-side * 0.35, 0.41, 0.065], { finish: 'metal' }).ball(0.022, '#ffe08a', [-side * 0.35, 0.455, 0.06], { finish: 'metal' });
      for (const y of [0.15, 0.72]) l.box([0.13, 0.04, 0.1], '#3a2233', [-side * 0.05, y, 0], { finish: 'metal', r: 0.008 });
      const g = l.build();
      g.position.set(p.x + side * 0.4, 0, z);
      this.scene.add(g);
      return g;
    });
    this.gates.push({ leaves, open: 0, section: index });
  }

  private buildFlag(): THREE.Group {
    const k = new Kit();
    k.lathe([[0, 0], [0.28, 0], [0.29, 0.03], [0.2, 0.07], [0.07, 0.1], [0.05, 0.16]], '#d9a441', [0, 0.01, 0], { finish: 'metal' }).tube(0.028, 0.032, 1.5, '#f2e2bd', [0, 0.78, 0], { finish: 'wood' });
    around(8, (x, z) => k.ball(0.026, '#ffe08a', [x * 0.24, 0.065, z * 0.24], { finish: 'metal' }));
    for (let i = 0; i < 9; i++) k.box([0.07, 0.022, 0.07], '#2fb5a8', [0, 0.25 + i * 0.09, 0], { turn: [0, i * 0.5, 0.5], r: 0.006 });
    k.lathe([[0.03, 0], [0.07, 0.03], [0.035, 0.06], [0.06, 0.12], [0, 0.22]], '#f0c871', [0, 1.5, 0], { finish: 'metal' });
    // 바람에 물결치는 깃발
    const wave = (x: number) => Math.sin(x * 9) * 0.05 * (x + 0.2);
    for (let i = 0; i < 12; i++) {
      const [x, t] = [i * 0.056, i / 12];
      k.box([0.064, 0.46 * (1 - t) + 0.05, 0.028], i % 4 === 3 ? '#fff0c8' : '#2fb5a8', [x + 0.05, 1.27 - t * 0.03, wave(x)], { turn: [0, -Math.cos(x * 9) * 0.35, 0], finish: 'cloth', r: 0.006 });
    }
    const g = k.build();
    const ring = halo('#5ff0dd', 2.2, 0.4);
    ring.position.y = 0.2;
    g.add(ring);
    // 위에서 내려다봐도 깃발이 보이도록 뒤로 눕힌다.
    g.rotation.x = -0.7;
    return g;
  }

  private drawTrail(cells: number[]): void {
    this.trail = cells.map((c) => this.spot(c).add(new THREE.Vector3(0, 0.1, 0.35)));
    if (this.trail.length < 2) return;
    const material = new THREE.MeshBasicMaterial({ color: '#ffd35c', toneMapped: false });
    // 문을 지나 멀리 떨어진 방으로 옮겨 간 곳에서는 선을 끊는다.
    for (const part of trailParts(cells, this.cols)) {
      if (part.length < 2) continue;
      const curve = new THREE.CatmullRomCurve3(part.map((c) => this.spot(c).add(new THREE.Vector3(0, 0.1, 0.35))), false, 'catmullrom', 0.08);
      this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, part.length * 8, 0.07, 6), material));
    }
  }

  sync(state: BoardState, first = false): void {
    this.state = state;
    const { map } = state;
    this.syncVault(first);
    const trapKey = `${map.sprung.join()}/${map.traps.length}`;
    if (first || trapKey !== this.trapKey) {
      this.trapKey = trapKey;
      for (const old of [this.traps, ...this.alarms]) {
        if (!old) continue;
        this.scene.remove(old);
        dispose(old);
      }
      const k = new Kit('low');
      this.alarms = [];
      for (const cell of map.traps) {
        const p = this.spot(cell);
        const live = !map.sprung.includes(cell);
        addTrap(k, [p.x, 0, p.z], live, 1.28);
        if (!live) continue;
        const alarm = halo('#ff3a24', 3, 0.5);
        alarm.position.set(p.x, 0.35, p.z);
        this.alarms.push(alarm);
      }
      this.traps = k.build();
      this.scene.add(this.traps, ...this.alarms);
    }
    this.piece.root.visible = this.spots.visible = !!state.trail || state.marker !== null;
    this.flag.visible = state.pin !== null;
    if (state.pin !== null) this.flag.position.copy(this.spot(state.pin)).add(new THREE.Vector3(0.5, 0, 0.3));
  }

  tap(ray: THREE.Raycaster): boolean {
    const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (!hit || this.state.trail) return false;
    const x = Math.floor(hit.x / CELL + this.cols / 2);
    const y = Math.floor(hit.z / CELL + this.rows / 2);
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return false;
    this.onCell(y * this.cols + x);
    return true;
  }

  framing(): Framing {
    const w = (this.cols * CELL) / 2 + 0.3;
    const d = (this.rows * CELL) / 2 + 0.5;
    const points = [-1, 1].flatMap((x) => [new THREE.Vector3(x * w, 0, -d), new THREE.Vector3(x * w, 0, d)]);
    // 지금 있는 구역 쪽으로 살짝 몸을 기울인다.
    const lean = this.state.trail ? 0 : (this.state.section - 1) * 0.35;
    return { target: new THREE.Vector3(0, 0, 0.1 + lean), points, pitch: 1.18, yaw: 0, fov: 26 };
  }

  update(time: number, dt: number): void {
    const { section, marker, gap, trail } = this.state;
    if (trail) this.replay(time);
    else if (marker !== null) {
      const goal = this.spot(marker).add(new THREE.Vector3(0, 0, 0.42));
      const root = this.piece.root;
      const far = root.position.distanceTo(goal);
      if (far > 5 || root.position.lengthSq() === 0) root.position.copy(goal);
      else root.position.lerp(goal, 1 - Math.exp(-7 * dt));
      this.piece.animate(time, Math.min(1, far * 2));
      this.spots.position.set(root.position.x, 2.6, root.position.z + 1);
    }
    this.time = time;
    for (const { group, born } of this.sections) {
      const t = clamp01((time - born) / 0.9);
      group.position.y = -1.2 * (1 - easeOutBack(t));
    }
    for (const b of this.bars.values()) b.group.position.y = damp(b.group.position.y, b.open ? -1.4 : 0, 3, dt);
    for (const s of this.scraps) {
      s.group.position.y = 0.42 + Math.sin(time * 2 + s.cell) * 0.07;
      s.group.rotation.z = Math.sin(time * 1.3 + s.cell) * 0.12;
    }
    const pulse = 0.36 + Math.sin(time * 3) * 0.16;
    for (const a of this.alarms) a.material.opacity = pulse;
    for (const g of this.gates) {
      g.open = damp(g.open, g.section < section || trail ? 1 : 0, 2.5, dt);
      g.leaves[0].rotation.y = g.open * 1.9;
      g.leaves[1].rotation.y = -g.open * 1.9;
    }
    // 판 너머에서 집주인이 들여다본다. 가까워질수록 판 위로 몸을 숙인다.
    const near = 1 - Math.min(1, Math.max(0, (gap - 1) / 14));
    const z = -this.rows - 0.4 + near * 0.8;
    this.boss.root.position.set(Math.sin(time * 0.25) * 1.4, damp(this.boss.root.position.y, -5.4 + near * 0.9, 2, dt), damp(this.boss.root.position.z || z, z, 2, dt));
    this.boss.animate(time, near * 0.6);
    this.flag.rotation.y = Math.sin(time * 1.6) * 0.2;
    this.dust(time);
  }

  /** 함께 걸어온 길을 처음부터 다시 걷는다. */
  private replay(time: number): void {
    const n = this.trail.length;
    if (n < 2) return;
    this.pieces.forEach((piece, i) => {
      const t = Math.min(n - 1.001, Math.max(0, ((time * 2.1) % (n + 6)) - i * 0.62));
      const a = this.trail[Math.floor(t)];
      const b = this.trail[Math.floor(t) + 1];
      piece.root.position.lerpVectors(a, b, t % 1).setY(0);
      piece.root.rotation.y = t >= n - 1.01 ? 0 : Math.atan2(b.x - a.x, b.z - a.z);
      if (i === 1 && t >= n - 1.01) piece.root.position.x += 0.6;
      piece.animate(time, t > 0 && t < n - 1.01 ? 1 : 0);
      if (i === 0) this.spots.position.set(piece.root.position.x, 2.6, piece.root.position.z + 1);
    });
  }
}
