import * as THREE from 'three';
import { kindOf } from '../../shared/furniture';
import type { Dir, GameView, RoomCell } from '../../shared/protocol';
import { hero, landlord, type Figure } from './figures';
import { clamp01, damp, dispose, ease, easeOutBack, halo, Kit } from './kit';
import { addDust, backdrop } from './light';
import { addProp, propBox } from './props';
import { addBars, addRoom, addRubble, addTrap, CELL, floorGeometry, floorMaterial, THEMES } from './room';
import type { Framing, Play, Stage } from './stage';

export const STEP: [number, number][] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
/** 이동 담당은 가구를 가리지 않도록 방의 앞쪽 구석에 선다. */
const STAND = new THREE.Vector3(0.5, 0, 0.45);

/** 통로와 화살표를 막지 않으면서 가장 크게 보이는 가구의 자리 */
export function placeProp(id: number): { box: THREE.Box3; at: [number, number, number]; scale: number } {
  const box = propBox(id);
  const size = box.getSize(new THREE.Vector3());
  const scale = Math.min(1.12, 0.96 / size.x, 0.9 / size.z, 1.35 / size.y);
  const middle = box.getCenter(new THREE.Vector3()).multiplyScalar(scale);
  const at: [number, number, number] = [-0.35 - middle.x, 0, -0.37 - middle.z];
  const place = (v: THREE.Vector3) => v.multiplyScalar(scale).add(new THREE.Vector3(...at));
  place(box.min);
  place(box.max);
  return { box, at, scale };
}
/** 막힌 곳까지 넣은 통로 모양. 쇠창살이 열려도 바뀌지 않는다. */
const shape = (r: RoomCell) => [...r.exits, ...r.blocked, ...(r.barred ?? [])].sort().join();
export const key = (x: number, y: number) => `${x},${y}`;

export interface Node {
  cell: RoomCell;
  group: THREE.Group;
  born: number;
}

/** 찢어진 지도 한 조각. 세워 둔 모습이다. */
export function addScrap(k: Kit): void {
  const torn: [number, number][] = [[-0.36, -0.24], [-0.2, -0.2], [-0.08, -0.27], [0.1, -0.22], [0.24, -0.28], [0.37, -0.2], [0.33, -0.04], [0.38, 0.1], [0.32, 0.25], [0.14, 0.21], [0.02, 0.28], [-0.14, 0.22], [-0.3, 0.27], [-0.35, 0.1], [-0.31, -0.06]];
  k.slab(torn, 0.02, '#f0dfb4', [0, 0, 0], { bevel: 0.004, finish: 'cloth' }).slab(torn.map(([x, y]) => [x * 1.07, y * 1.08] as [number, number]), 0.012, '#b98f55', [0, 0, -0.012], { bevel: 0.004, finish: 'cloth' });
  // 잉크로 그린 방과 붉은 길
  for (const [x, y] of [[-0.2, 0.08], [0.02, 0.08], [0.02, -0.1], [0.22, -0.1]]) {
    for (const s of [-1, 1]) k.box([0.14, 0.012, 0.008], '#4a3040', [x, y + s * 0.065, 0.016], { r: 0 }).box([0.012, 0.14, 0.008], '#4a3040', [x + s * 0.065, y, 0.016], { r: 0 });
  }
  k.wire([[-0.2, 0.08, 0.02], [0.02, 0.08, 0.02], [0.02, -0.1, 0.02], [0.22, -0.1, 0.02]], 0.011, '#c23a32');
}

/** 이동 담당의 세계. 발을 들인 방만 어둠 속에서 조립되어 나타난다. */
export class WalkScene implements Play {
  readonly scene = new THREE.Scene();
  onMove: (dir: Dir) => void = () => {};
  onInspect: () => void = () => {};
  /** 지금 방의 가구가 차지하는 자리와, 그것을 가까이 보고 있는지 */
  protected prop: THREE.Box3 | null = null;
  protected close = false;
  /** 방 가운데를 따라가는 점. 카메라가 이 점을 본다. */
  protected base = new THREE.Vector3();
  protected aside = 1;
  protected nodes = new Map<string, Node>();
  protected at = { x: 0, y: 0 };
  protected expected: Dir | null = null;
  protected player: Figure;
  protected ghost: Figure = landlord();
  protected light = new THREE.SpotLight('#ffcf8d', 90, 14, 0.62, 0.75, 1.5);
  protected glow = new THREE.PointLight('#ffb65c', 5, 5, 1.6);
  /** 방 사이마다 내려온 쇠창살. 열리면 위로 올라가 사라진다. */
  protected bars = new Map<string, { group: THREE.Group; lifting: boolean }>();
  /** 주워 올린 지도 조각과, 주운 뒤 흐른 시간 */
  protected scrap: { group: THREE.Group; age: number } | null = null;
  protected path: THREE.Vector3[] = [];
  protected walked = 1;
  /** 한 방을 지나는 데 걸리는 시간(초) */
  protected pace = 0.52;
  protected from = new THREE.Vector3();
  protected heading = 0;
  protected arrows: { group: THREE.Group; dir: Dir }[] = [];
  protected arrowRoot = new THREE.Group();
  protected dust: (t: number) => void;
  protected gap = 99;
  protected haunt = 0;
  protected lunge = 0;
  protected time = 0;
  protected fresh = true;

  constructor(
    seat: number,
    protected section: number,
    protected theme: { sky: [string, string] } = THEMES[section],
  ) {
    this.scene.background = backdrop(...this.theme.sky);
    this.scene.fog = new THREE.Fog(this.theme.sky[1], 13, 25);
    this.scene.environmentIntensity = 0.16;
    this.scene.add(new THREE.HemisphereLight('#7c86ff', this.theme.sky[0], 0.85));
    const moon = new THREE.DirectionalLight('#8fa4ff', 0.55);
    moon.position.set(-4, 6, 3);
    this.scene.add(moon);

    this.player = hero(seat);
    this.player.root.scale.setScalar(0.78);
    this.light.castShadow = true;
    this.light.shadow.mapSize.set(1024, 1024);
    this.light.shadow.bias = -0.002;
    this.light.shadow.radius = 5;
    this.light.shadow.camera.near = 1;
    this.ghost.root.scale.setScalar(0.001);
    this.scene.add(this.player.root, this.light, this.light.target, this.glow, this.ghost.root, this.arrowRoot);
    this.dust = addDust(this.scene, 46, [12, 4, 12]);
  }

  /** 누른 방향을 기억해 두면 새 화면이 왔을 때 어디로 걸었는지 안다. */
  expect(dir: Dir): void {
    this.expected = dir;
  }

  sync(view: GameView, close: boolean): void {
    const rooms = view.rooms!;
    const move = this.locate(rooms);
    if (move === null) {
      for (const n of this.nodes.values()) this.drop(n.group);
      this.nodes.clear();
      for (const b of this.bars.values()) this.drop(b.group);
      this.bars.clear();
      this.at = { x: 0, y: 0 };
      this.base.set(0, 0, 0);
      this.from.copy(this.base);
      this.path = [];
      this.walked = 1;
    } else if (move) {
      this.at.x += move[0];
      this.at.y += move[1];
      this.from.copy(this.base);
      this.path = [new THREE.Vector3(this.at.x * CELL, 0, this.at.y * CELL)];
      this.walked = 0;
      this.heading = Math.atan2(move[0], move[1]);
    }
    this.expected = null;
    this.gap = view.gap;
    for (const cell of rooms) {
      const x = this.at.x + cell.dx;
      const y = this.at.y + cell.dy;
      const old = this.nodes.get(key(x, y));
      if (old && old.cell.sprung === cell.sprung) {
        old.cell = cell;
        continue;
      }
      if (old) this.drop(old.group);
      const group = this.buildRoom(cell, x, y);
      this.scene.add(group);
      this.nodes.set(key(x, y), { cell, group, born: old || this.fresh ? -9 : this.time + 0.02 });
    }
    this.fresh = false;
    this.placeBars(rooms);
    const here = rooms.find((r) => !r.dx && !r.dy)!;
    this.prop = here.landmark === null ? null : placeProp(here.landmark).box.translate(new THREE.Vector3(this.at.x * CELL, 0, this.at.y * CELL));
    this.close = close && this.prop !== null;
    this.placeArrows(here);
  }

  protected placeBars(rooms: RoomCell[]): void {
    const shut = new Set<string>();
    for (const r of rooms) {
      for (const dir of r.barred ?? []) {
        const x = this.at.x + r.dx;
        const y = this.at.y + r.dy;
        const at = `${key(x, y)},${dir}`;
        shut.add(at);
        if (this.bars.has(at)) continue;
        const k = new Kit();
        // 앞쪽 통로의 창살은 방 안을 가리지 않도록 낮게 세운다.
        addBars(k, [0, 0, 0], dir % 2 === 1, dir === 2 ? 0.5 : dir === 0 ? 0.86 : 0.72, 1);
        const group = k.build();
        group.position.set(x * CELL + STEP[dir][0] * 0.76, 0, y * CELL + STEP[dir][1] * 0.8);
        // 옆쪽 창살은 모로 서서 안 보이므로, 앞에서 보이게 비스듬히 세운다.
        if (dir % 2) group.rotation.y = dir === 1 ? 0.72 : -0.72;
        // 오른쪽 창살은 앞에 선 사람에게 가리지 않게 조금 안쪽으로 들인다.
        if (dir === 1) group.position.add(new THREE.Vector3(-0.1, 0, -0.24));
        this.scene.add(group);
        this.bars.set(at, { group, lifting: false });
      }
    }
    for (const [at, b] of this.bars) if (!shut.has(at)) b.lifting = true;
  }

  protected drop(group: THREE.Group): void {
    this.scene.remove(group);
    dispose(group);
  }

  /** 이미 지어 둔 방들과 겹치는 이동을 찾는다. 0이면 제자리, null이면 처음부터. */
  protected locate(rooms: RoomCell[]): [number, number] | 0 | null {
    if (!this.nodes.size) return null;
    const seen = new Map(rooms.map((r) => [key(r.dx, r.dy), r]));
    const fits = (dx: number, dy: number) =>
      [...this.nodes].every(([k, n]) => {
        const [x, y] = k.split(',').map(Number);
        const r = seen.get(key(x - this.at.x - dx, y - this.at.y - dy));
        return r !== undefined && r.landmark === n.cell.landmark && shape(r) === shape(n.cell);
      });
    if (this.expected !== null && fits(...STEP[this.expected])) {
      const here = this.nodes.get(key(this.at.x, this.at.y))!;
      if (here.cell.exits.includes(this.expected) && !(fits(0, 0) && rooms.length === this.nodes.size && this.stayed(rooms))) return STEP[this.expected];
    }
    if (fits(0, 0)) return 0;
    return STEP.find(([dx, dy]) => fits(dx, dy)) ?? null;
  }

  protected stayed(rooms: RoomCell[]): boolean {
    const here = rooms.find((r) => !r.dx && !r.dy)!;
    const before = this.nodes.get(key(this.at.x, this.at.y))!.cell;
    return shape(here) === shape(before) && here.landmark === before.landmark;
  }

  protected buildRoom(cell: RoomCell, x: number, y: number): THREE.Group {
    const k = new Kit();
    const exits = [...cell.exits, ...cell.blocked, ...(cell.barred ?? [])].reduce((bits: number, d) => bits | (1 << d), 0);
    addRoom(k, THEMES[this.section], [0, 0, 0], { exits, heights: [0.98, 0.62, 0.13, 0.62], seed: (x + 40) * 97 + y * 13, decorate: true });
    // 가구는 다니는 길을 막지 않도록 구석에 놓는다.
    if (cell.landmark !== null) {
      const { at, scale } = placeProp(cell.landmark);
      addProp(k, cell.landmark, at, scale);
    }
    for (const dir of cell.blocked) addRubble(k, [STEP[dir][0] * 0.84, 0, STEP[dir][1] * 0.84], dir % 2 === 1);
    if (cell.sprung) addTrap(k, [0.1, 0, 0.2], false, 0.95);
    const group = k.build();
    const floor = new THREE.Mesh(floorGeometry, floorMaterial(this.section));
    floor.position.y = 0.001;
    floor.receiveShadow = true;
    group.add(floor);
    if (cell.landmark !== null && kindOf(cell.landmark) === 4) {
      const flame = halo('#ffb74d', 1.5, 0.5);
      flame.position.set(-0.44, 1, -0.3);
      group.add(flame);
    }
    group.position.set(x * CELL, 0, y * CELL);
    return group;
  }

  protected placeArrows(here: RoomCell): void {
    dispose(this.arrowRoot);
    this.arrowRoot.clear();
    this.arrows = here.exits.map((dir) => {
      const known = this.nodes.has(key(this.at.x + STEP[dir][0], this.at.y + STEP[dir][1]));
      const k = new Kit();
      k.slab([[-0.17, -0.02], [0, 0.17], [0.17, -0.02], [0.17, -0.12], [0, 0.07], [-0.17, -0.12]], 0.03, known ? '#cfc2a4' : '#ffd46e', [0, 0, 0], { turn: [-Math.PI / 2, 0, 0], finish: 'glow', bevel: 0.01 });
      const group = k.build(false);
      if (!known) group.add(halo('#ffbf4d', 0.95, 0.45));
      group.rotation.y = -dir * (Math.PI / 2);
      this.arrowRoot.add(group);
      return { group, dir };
    });
  }

  protected onArrow(hit: THREE.Vector3): boolean {
    return this.arrows.some(({ dir }) => Math.hypot(hit.x / CELL - this.at.x - STEP[dir][0] * 0.33, hit.z / CELL - this.at.y - STEP[dir][1] * 0.33) < 0.1);
  }

  tap(ray: THREE.Raycaster): boolean {
    if (this.close) {
      this.onInspect();
      return true;
    }
    const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (!hit) return false;
    const dx = hit.x / CELL - this.at.x;
    const dy = hit.z / CELL - this.at.y;
    const onArrow = this.onArrow(hit);
    // 조금 빗나가게 눌러도 옆방으로 걸어가지 않도록 넉넉하게 받는다.
    if (!onArrow && this.prop && ray.ray.intersectsBox(this.prop.clone().expandByScalar(0.14))) {
      this.onInspect();
      return true;
    }
    if ((!onArrow && Math.max(Math.abs(dx), Math.abs(dy)) < 0.42) || Math.max(Math.abs(dx), Math.abs(dy)) > 1.6) return false;
    this.onMove((Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0) as Dir);
    return true;
  }

  effect(kind: string): void {
    if (kind === 'caught') this.lunge = 1;
    if (kind === 'scrap') this.liftScrap();
  }

  /** 주운 지도 조각이 머리 위로 떠올라 반짝이다 사라진다. */
  private liftScrap(): void {
    if (this.scrap) this.drop(this.scrap.group);
    const k = new Kit();
    addScrap(k);
    const group = k.build();
    group.add(halo('#ffe6a0', 1.7, 0.5));
    this.scene.add(group);
    this.scrap = { group, age: 0 };
  }

  framing(): Framing {
    if (this.close && this.prop) {
      const { min, max } = this.prop;
      const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z));
      return { target: this.prop.getCenter(new THREE.Vector3()), points: corners, pitch: 0.36, yaw: 0.08, fov: 30 };
    }
    const p = this.base;
    const target = new THREE.Vector3(p.x, 0.35, p.z + 0.02);
    const corner = (x: number, z: number) => new THREE.Vector3(target.x + x, 0, target.z + z);
    return { target, points: [corner(-1.26, 1.2), corner(1.26, 1.2), corner(-1.26, -1.4), corner(1.26, -1.4)], pitch: 0.8, yaw: 0, fov: 34 };
  }

  update(time: number, dt: number, stage: Stage): void {
    this.time = time;
    const root = this.player.root;
    let stride = 0;
    if (this.walked < 1 && this.path.length) {
      this.walked = Math.min(1, this.walked + dt / this.pace);
      this.base.lerpVectors(this.from, this.path[0], this.walked);
      stride = Math.min(1, (1 - Math.abs(this.walked * 2 - 1)) * 3 + 0.35);
    }
    // 통로를 지날 때는 가운데로 모이고, 방에 들어서면 앞쪽 구석으로 비켜선다.
    this.aside = damp(this.aside, this.walked < 1 ? (this.walked * 2 - 1) ** 2 : 1, 16, dt);
    root.position.copy(this.base).addScaledVector(STAND, this.aside);
    root.visible = !this.close;
    // 멈추면 보는 사람 쪽으로 돌아선다.
    const goal = this.walked < 1 ? this.heading : -0.35;
    let turn = (goal - root.rotation.y) % (Math.PI * 2);
    if (turn > Math.PI) turn -= Math.PI * 2;
    if (turn < -Math.PI) turn += Math.PI * 2;
    root.rotation.y += turn * (1 - Math.exp(-(this.walked < 1 ? 16 : 4) * dt));
    this.player.animate(time, stride);

    const flicker = 1 + Math.sin(time * 9) * 0.03 + Math.sin(time * 23) * 0.02;
    this.light.position.set(root.position.x + 0.9, 5.2, root.position.z + 2.1);
    this.light.target.position.copy(root.position);
    this.light.intensity = 66 * flicker;
    this.glow.position.set(root.position.x + 0.25, 0.75, root.position.z + 0.4);
    this.glow.intensity = 3.2 * flicker;

    for (const n of this.nodes.values()) {
      const t = clamp01((time - n.born) / 0.55);
      n.group.position.y = -2.4 * (1 - easeOutBack(t));
      n.group.rotation.x = (1 - ease(t)) * 0.9;
      n.group.visible = t > 0;
    }
    this.arrowRoot.position.set(this.at.x * CELL, 0, this.at.y * CELL);
    this.arrowRoot.visible = this.walked >= 1 && !this.close;
    for (const { group, dir } of this.arrows) {
      const push = 0.63 + Math.sin(time * 3.4) * 0.05;
      group.position.set(STEP[dir][0] * push, 0.07, STEP[dir][1] * push);
    }
    for (const [at, b] of this.bars) {
      if (!b.lifting) continue;
      b.group.position.y += dt * (0.5 + b.group.position.y * 2.4);
      if (b.group.position.y < 2.6) continue;
      this.drop(b.group);
      this.bars.delete(at);
    }
    if (this.scrap) {
      const { group } = this.scrap;
      const t = (this.scrap.age += dt) / 2.6;
      group.position.set(root.position.x - 0.1, 1.05 + ease(clamp01(t * 2)) * 0.55 + Math.max(0, t - 0.75) * 5, root.position.z);
      group.rotation.y = Math.sin(time * 2.4) * 0.5;
      group.scale.setScalar(Math.max(0.001, clamp01(t * 6) * 0.8));
      if (t > 1) {
        this.drop(group);
        this.scrap = null;
      }
    }
    this.dust(time);
    this.stalk(time, dt, stage);
  }

  /** 가까워질수록 왼쪽 뒤 어둠에서 집주인이 모습을 드러낸다. */
  protected stalk(time: number, dt: number, stage: Stage): void {
    const p = this.player.root.position;
    if (this.lunge > 0) {
      const t = 1 - this.lunge;
      this.ghost.root.position.set(p.x - 2.6 + t * 5.6, 0.2, p.z - 1.1 + Math.sin(t * Math.PI) * 1.1);
      this.ghost.root.scale.setScalar(1.05);
      this.ghost.root.rotation.y = 1.2;
      this.ghost.animate(time, 1);
      if (this.lunge > 0.98) stage.rumble(0.35);
      this.lunge = Math.max(0, this.lunge - dt / 1.15);
      this.haunt = 0;
      return;
    }
    this.haunt = damp(this.haunt, this.gap <= 6 ? 1 : 0, 2.5, dt);
    const away = Math.max(0, this.gap - 1);
    const goal = new THREE.Vector3(p.x - 1.74 - away * 0.1, 0.1, p.z + 0.02 - away * 0.16);
    this.ghost.root.position.lerp(goal, 1 - Math.exp(-3 * dt));
    this.ghost.root.scale.setScalar(Math.max(0.001, this.haunt * 0.8));
    this.ghost.root.visible = this.haunt > 0.03 && !this.close;
    this.ghost.root.rotation.y = 0.45;
    this.ghost.animate(time, 0);
  }
}
