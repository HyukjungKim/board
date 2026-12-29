import * as THREE from 'three';
import type { FullMap } from '../../shared/protocol';
import { furnitureName } from '../../shared/furniture';
import { trailParts } from '../art';
import { hero, landlord, type Figure } from './figures';
import { damp, dispose, halo, Kit } from './kit';
import { addDust, addLights, backdrop, label } from './light';
import { addProp } from './props';
import { addRoom, addRubble, addTrap, CELL, floorGeometry, floorMaterial, THEMES } from './room';
import type { Framing, Play } from './stage';

export interface BoardState {
  map: FullMap;
  section: number;
  gap: number;
  marker: number | null;
  /** 가구 이름표를 붙일지 */
  named: boolean;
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
  private alarms: THREE.Sprite[] = [];
  private piece: Figure;
  private pieces: Figure[] = [];
  private flag: THREE.Group;
  private boss = landlord();
  private gates: { leaves: THREE.Group[]; open: number; section: number }[] = [];
  private tags: { sprite: THREE.Sprite; section: number }[] = [];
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
    for (let s = 0; s < THEMES.length; s++) this.buildSection(s);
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
    this.boss.root.scale.setScalar(2.3);
    this.boss.root.rotation.x = -0.95;
    this.boss.root.visible = !state.trail;
    scene.add(...this.pieces.map((p) => p.root), this.flag, this.boss.root);
    this.dust = addDust(scene, 70, [18, 7, 24], '#ffe3a8', 0.06);
    this.sync(state, true);
  }

  private spot(cell: number): THREE.Vector3 {
    return new THREE.Vector3(((cell % this.cols) - (this.cols - 1) / 2) * CELL, 0, (Math.floor(cell / this.cols) - (this.rows - 1) / 2) * CELL);
  }

  private buildTray(): void {
    const k = new Kit();
    const w = this.cols * CELL;
    const d = this.rows * CELL;
    k.box([w + 0.9, 0.5, d + 0.9], '#54301f', [0, -0.56, 0], { r: 0.16 });
    k.box([w + 0.24, 0.2, d + 0.24], '#2a1626', [0, -0.34, 0], { r: 0.04 });
    for (const [sx, sz, len, turned] of [[0, -1, w, 0], [0, 1, w, 0], [-1, 0, d, 1], [1, 0, d, 1]]) {
      const at: [number, number, number] = [(sx * (w + 0.6)) / 2, -0.24, (sz * (d + 0.6)) / 2];
      k.box(turned ? [0.3, 0.34, len + 0.9] : [len + 0.9, 0.34, 0.3], '#7b4a2c', at, { r: 0.08 });
      k.box(turned ? [0.06, 0.03, len] : [len, 0.03, 0.06], '#d9a441', [at[0], -0.06, at[2]], { finish: 'metal' });
    }
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const at: [number, number, number] = [(x * (w + 0.6)) / 2, -0.18, (z * (d + 0.6)) / 2];
        k.box([0.62, 0.4, 0.62], '#d9a441', at, { finish: 'metal', r: 0.1 }).ball(0.2, '#f0c871', [at[0], 0.08, at[2]], { finish: 'metal' });
      }
    // 판 아래로 뒤집힌 지붕이 매달려 있다.
    k.lathe([[8.6, 0], [6.4, -2.4], [6.8, -2.6], [3.2, -5.6], [0, -7]], '#33285a', [0, -0.8, 0], { sides: 4, turn: [0, Math.PI / 4, 0], scale: [0.86, 1, 1.25] });
    this.scene.add(k.build());
  }

  private buildSection(section: number): void {
    const { map } = this.state;
    const size = map.exits.length / THEMES.length;
    const k = new Kit('low');
    const furniture = new Kit();
    const floors = new THREE.InstancedMesh(floorGeometry, floorMaterial(section), size);
    floors.receiveShadow = true;
    for (let i = 0; i < size; i++) {
      const cell = section * size + i;
      const p = this.spot(cell);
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
      if (!this.state.named) continue;
      const sprite = label(furnitureName(id));
      sprite.position.set(p.x, 0.35, p.z + 0.74);
      this.tags.push({ sprite, section });
      this.scene.add(sprite);
    }
    this.scene.add(k.build(), furniture.build(), floors);
  }

  private buildGate(cell: number, index: number): void {
    const p = this.spot(cell);
    const last = index === THEMES.length - 1;
    const z = p.z + CELL / 2;
    const k = new Kit();
    for (const x of [-0.5, 0.5]) k.box([0.2, 1.05, 0.34], '#6b3f2a', [p.x + x, 0.5, z]).ball(0.14, '#e8bb5c', [p.x + x, 1.12, z], { finish: 'metal' });
    k.box([1.24, 0.2, 0.36], '#6b3f2a', [p.x, 1.05, z]);
    if (last) {
      k.tube(0.46, 0.46, 0.16, '#d9a441', [p.x, 1.45, z], { turn: [Math.PI / 2 - 0.4, 0, 0], finish: 'metal', sides: 32 });
      k.tube(0.38, 0.38, 0.18, '#fff1c9', [p.x, 1.455, z + 0.01], { turn: [Math.PI / 2 - 0.4, 0, 0], sides: 32 });
      k.box([0.04, 0.3, 0.03], '#2b1a2c', [p.x, 1.55, z + 0.06], { turn: [-0.4, 0, 0] });
    } else {
      k.tube(0.21, 0.21, 0.12, '#d9a441', [p.x, 1.2, z + 0.1], { turn: [Math.PI / 2 - 0.4, 0, 0], finish: 'metal' });
      k.ring(0.08, 0.025, '#3a2233', [p.x, 1.25, z + 0.16], { turn: [-0.4, 0, 0] });
    }
    this.scene.add(k.build());
    const leaves = [-1, 1].map((side) => {
      const l = new Kit();
      l.box([0.4, 0.86, 0.08], ['#b0413b', '#2f7f72', '#4c58a8'][index], [-side * 0.2, 0.43, 0]).box([0.26, 0.28, 0.1], '#e8bb5c', [-side * 0.2, 0.62, 0], { r: 0.02 }).ball(0.045, '#ffe08a', [-side * 0.34, 0.4, 0.06], { finish: 'metal' });
      const g = l.build();
      g.position.set(p.x + side * 0.4, 0, z);
      this.scene.add(g);
      return g;
    });
    this.gates.push({ leaves, open: 0, section: index });
  }

  private buildFlag(): THREE.Group {
    const k = new Kit();
    k.tube(0.24, 0.28, 0.08, '#d9a441', [0, 0.05, 0], { finish: 'metal' }).tube(0.03, 0.03, 1.5, '#f2e2bd', [0, 0.78, 0]).ball(0.07, '#f0c871', [0, 1.56, 0], { finish: 'metal' });
    k.slab([[0, 0], [0.68, -0.22], [0, -0.46]], 0.05, '#2fb5a8', [0.02, 1.48, 0]);
    const g = k.build();
    const ring = halo('#5ff0dd', 2.2, 0.4);
    ring.position.y = 0.2;
    g.add(ring);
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
    const { map, section } = state;
    const trapKey = map.sprung.join();
    if (first || trapKey !== this.trapKey) {
      this.trapKey = trapKey;
      for (const old of [this.traps, ...this.alarms]) {
        if (!old) continue;
        this.scene.remove(old);
        dispose(old);
      }
      const k = new Kit();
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
    for (const t of this.tags) t.sprite.visible = !state.trail && t.section === section;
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
    const pulse = 0.36 + Math.sin(time * 3) * 0.16;
    for (const a of this.alarms) a.material.opacity = pulse;
    for (const g of this.gates) {
      g.open = damp(g.open, g.section < section || trail ? 1 : 0, 2.5, dt);
      g.leaves[0].rotation.y = g.open * 1.9;
      g.leaves[1].rotation.y = -g.open * 1.9;
    }
    // 판 너머에서 집주인이 들여다본다. 가까워질수록 판 위로 몸을 숙인다.
    const near = 1 - Math.min(1, Math.max(0, (gap - 1) / 14));
    const z = -this.rows - 3.4 + near * 2;
    this.boss.root.position.set(Math.sin(time * 0.25) * 1.4, damp(this.boss.root.position.y, -6.7 + near * 0.9, 2, dt), damp(this.boss.root.position.z || z, z, 2, dt));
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
