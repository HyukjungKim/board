import * as THREE from 'three';
import type { Dir, GameView, RoomCell } from '../../shared/protocol';
import { hero, landlord, type Figure } from './figures';
import { clamp01, damp, dispose, ease, easeOutBack, halo, Kit } from './kit';
import { addDust, backdrop } from './light';
import { addProp } from './props';
import { addRoom, addRubble, addTrap, CELL, floorGeometry, floorMaterial, THEMES } from './room';
import type { Framing, Play, Stage } from './stage';

const STEP: [number, number][] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const key = (x: number, y: number) => `${x},${y}`;

interface Node {
  cell: RoomCell;
  group: THREE.Group;
  born: number;
}

/** 이동 담당의 세계. 발을 들인 방만 어둠 속에서 조립되어 나타난다. */
export class WalkScene implements Play {
  readonly scene = new THREE.Scene();
  onMove: (dir: Dir) => void = () => {};
  private nodes = new Map<string, Node>();
  private at = { x: 0, y: 0 };
  private expected: Dir | null = null;
  private player: Figure;
  private ghost: Figure = landlord();
  private light = new THREE.SpotLight('#ffcf8d', 90, 14, 0.62, 0.75, 1.5);
  private glow = new THREE.PointLight('#ffb65c', 5, 5, 1.6);
  private path: THREE.Vector3[] = [];
  private walked = 1;
  private from = new THREE.Vector3();
  private heading = 0;
  private arrows: { group: THREE.Group; dir: Dir }[] = [];
  private arrowRoot = new THREE.Group();
  private dust: (t: number) => void;
  private gap = 99;
  private haunt = 0;
  private lunge = 0;
  private time = 0;
  private fresh = true;
  private theme;

  constructor(
    seat: number,
    private section: number,
  ) {
    this.theme = THEMES[section];
    this.scene.background = backdrop(...this.theme.sky);
    this.scene.fog = new THREE.Fog(this.theme.sky[1], 13, 25);
    this.scene.environmentIntensity = 0.16;
    this.scene.add(new THREE.HemisphereLight('#7c86ff', this.theme.sky[0], 0.85));
    const moon = new THREE.DirectionalLight('#8fa4ff', 0.55);
    moon.position.set(-4, 6, 3);
    this.scene.add(moon);

    this.player = hero(seat);
    this.player.root.scale.setScalar(0.86);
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

  sync(view: GameView): void {
    const rooms = view.rooms!;
    const move = this.locate(rooms);
    if (move === null) {
      for (const n of this.nodes.values()) this.drop(n.group);
      this.nodes.clear();
      this.at = { x: 0, y: 0 };
      this.player.root.position.set(0, 0, 0.25);
      this.from.copy(this.player.root.position);
    } else if (move) {
      this.at.x += move[0];
      this.at.y += move[1];
      this.from.copy(this.player.root.position);
      this.path = [new THREE.Vector3(this.at.x * CELL, 0, this.at.y * CELL + 0.25)];
      this.walked = 0;
      this.heading = Math.atan2(move[0], move[1]);
    }
    this.expected = null;
    this.gap = view.gap;
    for (const cell of rooms) {
      const x = this.at.x + cell.dx;
      const y = this.at.y + cell.dy;
      const old = this.nodes.get(key(x, y));
      if (old && old.cell.sprung === cell.sprung) continue;
      if (old) this.drop(old.group);
      const group = this.buildRoom(cell, x, y);
      this.scene.add(group);
      this.nodes.set(key(x, y), { cell, group, born: old || this.fresh ? -9 : this.time + 0.02 });
    }
    this.fresh = false;
    this.placeArrows(rooms.find((r) => !r.dx && !r.dy)!);
  }

  private drop(group: THREE.Group): void {
    this.scene.remove(group);
    dispose(group);
  }

  /** 이미 지어 둔 방들과 겹치는 이동을 찾는다. 0이면 제자리, null이면 처음부터. */
  private locate(rooms: RoomCell[]): [number, number] | 0 | null {
    if (!this.nodes.size) return null;
    const seen = new Map(rooms.map((r) => [key(r.dx, r.dy), r]));
    const fits = (dx: number, dy: number) =>
      [...this.nodes].every(([k, n]) => {
        const [x, y] = k.split(',').map(Number);
        const r = seen.get(key(x - this.at.x - dx, y - this.at.y - dy));
        return r !== undefined && r.landmark === n.cell.landmark && r.exits.join() === n.cell.exits.join();
      });
    if (this.expected !== null && fits(...STEP[this.expected])) {
      const here = this.nodes.get(key(this.at.x, this.at.y))!;
      if (here.cell.exits.includes(this.expected) && !(fits(0, 0) && rooms.length === this.nodes.size && this.stayed(rooms))) return STEP[this.expected];
    }
    if (fits(0, 0)) return 0;
    return STEP.find(([dx, dy]) => fits(dx, dy)) ?? null;
  }

  private stayed(rooms: RoomCell[]): boolean {
    const here = rooms.find((r) => !r.dx && !r.dy)!;
    const before = this.nodes.get(key(this.at.x, this.at.y))!.cell;
    return here.exits.join() === before.exits.join() && here.landmark === before.landmark;
  }

  private buildRoom(cell: RoomCell, x: number, y: number): THREE.Group {
    const k = new Kit();
    const exits = [...cell.exits, ...cell.blocked].reduce((bits: number, d) => bits | (1 << d), 0);
    addRoom(k, this.theme, [0, 0, 0], { exits, heights: [0.98, 0.62, 0.13, 0.62], seed: (x + 40) * 97 + y * 13, decorate: true });
    // 가구는 다니는 길을 막지 않도록 구석에 놓는다.
    if (cell.landmark !== null) addProp(k, cell.landmark, [-0.44, 0, -0.42], 0.86, 0.18);
    for (const dir of cell.blocked) addRubble(k, [STEP[dir][0] * 0.84, 0, STEP[dir][1] * 0.84], dir % 2 === 1);
    if (cell.sprung) addTrap(k, [0.1, 0, 0.2], false, 0.95);
    const group = k.build();
    const floor = new THREE.Mesh(floorGeometry, floorMaterial(this.section));
    floor.position.y = 0.001;
    floor.receiveShadow = true;
    group.add(floor);
    if (cell.landmark !== null && cell.landmark % 16 === 4) {
      const flame = halo('#ffb74d', 1.5, 0.5);
      flame.position.set(-0.44, 1, -0.3);
      group.add(flame);
    }
    group.position.set(x * CELL, 0, y * CELL);
    return group;
  }

  private placeArrows(here: RoomCell): void {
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

  tap(ray: THREE.Raycaster): boolean {
    const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (!hit) return false;
    const dx = hit.x / CELL - this.at.x;
    const dy = hit.z / CELL - this.at.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.42 || Math.max(Math.abs(dx), Math.abs(dy)) > 1.6) return false;
    this.onMove((Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0) as Dir);
    return true;
  }

  effect(kind: string): void {
    if (kind === 'caught') this.lunge = 1;
  }

  framing(): Framing {
    const p = this.player.root.position;
    const target = new THREE.Vector3(p.x, 0.35, p.z - 0.1);
    const corner = (x: number, z: number) => new THREE.Vector3(target.x + x, 0, target.z + z);
    return { target, points: [corner(-1.42, 1.3), corner(1.42, 1.3), corner(-1.42, -1.5), corner(1.42, -1.5)], pitch: 0.8, yaw: 0, fov: 34 };
  }

  update(time: number, dt: number, stage: Stage): void {
    this.time = time;
    const root = this.player.root;
    let stride = 0;
    if (this.walked < 1 && this.path.length) {
      this.walked = Math.min(1, this.walked + dt / 0.52);
      root.position.lerpVectors(this.from, this.path[0], this.walked);
      stride = Math.min(1, (1 - Math.abs(this.walked * 2 - 1)) * 3 + 0.35);
    }
    // 멈추면 보는 사람 쪽으로 돌아선다.
    const goal = this.walked < 1 ? this.heading : 0.25;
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
    this.arrowRoot.visible = this.walked >= 1;
    for (const { group, dir } of this.arrows) {
      const push = 0.63 + Math.sin(time * 3.4) * 0.05;
      group.position.set(STEP[dir][0] * push, 0.07, STEP[dir][1] * push);
    }
    this.dust(time);
    this.stalk(time, dt, stage);
  }

  /** 가까워질수록 왼쪽 뒤 어둠에서 집주인이 모습을 드러낸다. */
  private stalk(time: number, dt: number, stage: Stage): void {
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
    const goal = new THREE.Vector3(p.x - 1.12 - away * 0.13, 0.1, p.z - 0.3 - away * 0.16);
    this.ghost.root.position.lerp(goal, 1 - Math.exp(-3 * dt));
    this.ghost.root.scale.setScalar(Math.max(0.001, this.haunt * 0.95));
    this.ghost.root.visible = this.haunt > 0.03;
    this.ghost.root.rotation.y = 0.75;
    this.ghost.animate(time, 0);
  }
}
