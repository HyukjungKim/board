import * as THREE from 'three';
import type { Dir, GameView, RoomCell } from '../../shared/protocol';
import { damp, dispose, halo, Kit } from './kit';
import { around, type V3 } from './props-families';
import { addProp } from './props';
import { addGlassRoom, addHatch, addValve, fern, gardenFloor, GARDENS, lilyPad, type GardenTheme } from './glasshouse';
import { CELL, floorGeometry, TILE } from './room';
import type { Stage } from './stage';
import { flow, plate, pool, setLevel, TRAPPED } from './water';
import { key, placeProp, STEP, WalkScene } from './walk';

/** 물이 찬 방의 깊이 */
const DEEP = 0.42;
const BRASS = '#d9a441';
const VALVE: V3 = [-0.33, 0, -0.34];

interface Wet {
  mesh: THREE.Mesh;
  floats: THREE.Group;
  level: number;
  goal: number;
}
interface Wheel {
  spin: THREE.Group;
  gauge: THREE.Mesh;
  here: boolean;
  angle: number;
  level: number;
}

/** 2장: 한 사람이 걷는 온실. 밸브를 돌리면 방의 물이 차오르거나 빠진다. */
export class GardenScene extends WalkScene {
  onValve: () => void = () => {};
  private garden: GardenTheme;
  private wets = new Map<string, Wet>();
  private wheels = new Map<string, Wheel>();
  /** 지금 방에서 물에 막힌 통로 */
  private locks = new THREE.Group();
  private lockKey = '';
  private wave: THREE.Group;
  private washed = 0;
  private valveBox: THREE.Box3 | null = null;

  constructor(seat: number, section: number) {
    super(seat, section, GARDENS[section]);
    this.garden = GARDENS[section];
    this.scene.environmentIntensity = 0.17;
    const sky = new THREE.DirectionalLight('#9fd0ff', 0.3);
    sky.position.set(3, 8, 5);
    this.wave = this.buildWave();
    this.wave.visible = false;
    this.scene.add(sky, this.locks, this.wave);
    this.pace = 0.56;
  }

  override sync(view: GameView, close: boolean): void {
    const rooms = view.rooms!;
    const [x, y] = [view.at!.x, view.at!.y];
    const jump = Math.abs(x - this.at.x) + Math.abs(y - this.at.y);
    if (this.fresh) {
      this.base.set(x * CELL, 0, y * CELL);
      this.from.copy(this.base);
    } else if (jump) {
      this.from.copy(this.base);
      this.path = [new THREE.Vector3(x * CELL, 0, y * CELL)];
      this.walked = 0;
      this.heading = Math.atan2(x - this.at.x, y - this.at.y);
      this.washed = 0;
      this.pace = 0.56;
    }
    this.at = { x, y };
    this.gap = view.gap;
    for (const cell of rooms) {
      const at = key(x + cell.dx, y + cell.dy);
      if (!this.nodes.has(at)) {
        const group = this.buildRoom(cell, x + cell.dx, y + cell.dy);
        this.scene.add(group);
        this.nodes.set(at, { cell, group, born: this.fresh ? -9 : this.time + 0.02 });
      }
      const wet = this.wets.get(at);
      if (wet) wet.goal = cell.water === 'flood' ? DEEP : 0;
      if (wet && this.fresh) wet.level = wet.goal;
      const wheel = this.wheels.get(at);
      if (wheel) wheel.here = cell.valve!.here;
    }
    this.fresh = false;
    const here = rooms.find((r) => !r.dx && !r.dy)!;
    const shift = new THREE.Vector3(x * CELL, 0, y * CELL);
    this.prop = here.landmark === null ? null : placeProp(here.landmark).box.translate(shift);
    this.valveBox = here.valve ? new THREE.Box3(new THREE.Vector3(-0.7, 0, -0.5), new THREE.Vector3(-0.02, 0.98, -0.2)).translate(shift) : null;
    this.close = close && this.prop !== null;
    this.placeArrows({ ...here, exits: here.exits.filter((d) => !here.wet!.includes(d)) });
    this.placeLocks(here.wet!, x, y);
  }

  protected override buildRoom(cell: RoomCell, x: number, y: number): THREE.Group {
    const k = new Kit();
    const at = key(x, y);
    const exits = cell.exits.reduce((bits: number, d) => bits | (1 << d), 0);
    addGlassRoom(k, this.garden, [0, 0, 0], { exits, seed: (x + 40) * 97 + (y + 40) * 13, stained: cell.water !== 'dry' });
    if (cell.landmark !== null) {
      const { at: spot, scale } = placeProp(cell.landmark);
      addProp(k, cell.landmark, spot, scale);
    }
    const extras: THREE.Object3D[] = [];
    if (cell.gate) {
      addHatch(k, [-0.3, 0, -0.55], 0.94);
      const glow = halo('#9fe6ff', 1.7, 0.4);
      glow.position.set(-0.3, 0.58, -0.4);
      extras.push(glow);
    }
    if (cell.valve) {
      const wheel = new Kit();
      addValve(k, wheel, VALVE);
      const spin = wheel.build();
      spin.position.set(VALVE[0], 0.67, VALVE[2] + 0.05);
      spin.rotation.x = -0.5;
      const mark = plate(cell.valve.mark, 0.44);
      mark.position.set(VALVE[0], 0.688, VALVE[2] + 0.085);
      mark.rotation.x = -0.5;
      const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 10), new THREE.MeshBasicMaterial({ color: '#39c6e0', toneMapped: false }));
      const holder = new THREE.Group();
      holder.position.set(VALVE[0] + 0.23, 0.4, VALVE[2] - 0.09);
      holder.add(gauge);
      extras.push(spin, mark, holder);
      this.wheels.set(at, { spin, gauge, here: cell.valve.here, angle: 0, level: cell.valve.here ? 1 : 0 });
    }
    const group = k.build();
    const floor = new THREE.Mesh(floorGeometry, gardenFloor(this.section));
    floor.position.y = 0.001;
    floor.receiveShadow = true;
    group.add(floor, ...extras);
    if (cell.water !== 'dry') {
      const mesh = pool(TILE - 0.18, TILE - 0.18);
      const floats = this.buildFloats(x * 7 + y);
      const level = cell.water === 'flood' ? DEEP : 0;
      this.wets.set(at, { mesh, floats, level, goal: level });
      group.add(mesh, floats);
    }
    group.position.set(x * CELL, 0, y * CELL);
    return group;
  }

  /** 물이 차면 떠오르는 것들 */
  private buildFloats(seed: number): THREE.Group {
    const k = new Kit();
    const { greens, blooms, flora } = this.garden;
    const spots: [number, number, number][] = [[0.34, 0.3, 0.17], [-0.36, 0.5, 0.13], [0.56, -0.12, 0.11], [0.06, 0.64, 0.09]];
    spots.forEach(([x, z, r], i) => lilyPad(k, [x, 0, z], r, greens, i % 2 === Math.abs(seed) % 2 ? blooms[i % 3] : undefined, seed + i));
    if (flora === 'fern') fern(k, [0.62, -0.1, 0.5], 0.2, greens, 5, seed);
    // 떠내려온 병과 나무 상자
    k.group({ at: [0.05, 0.015, 0.1], turn: [Math.PI / 2 - 0.25, 0, 0.8] }, () => k.lathe([[0, -0.1], [0.035, -0.1], [0.038, 0.02], [0.013, 0.06], [0.013, 0.1], [0, 0.1]], '#7fd0b0', [0, 0, 0], { finish: 'china', sides: 16 }).tube(0.012, 0.012, 0.03, '#b98a5a', [0, 0.11, 0]).tube(0.02, 0.02, 0.09, '#f6ecd0', [0, -0.03, 0]));
    return k.build();
  }

  /** 물에 막힌 통로에는 빗장 걸린 유리문이 내려와 있고, 그 너머로 물이 출렁인다. */
  private placeLocks(wet: Dir[], x: number, y: number): void {
    const next = `${x},${y}:${wet.join()}`;
    if (next === this.lockKey) return;
    this.lockKey = next;
    this.scene.remove(this.locks);
    dispose(this.locks);
    this.locks = new THREE.Group();
    for (const dir of wet) {
      const k = new Kit();
      const h = dir === 0 ? 0.92 : dir === 2 ? 0.34 : 0.62;
      k.box([0.66, 0.05, 0.07], '#4a5470', [0, h, 0], { finish: 'metal' }).box([0.66, 0.05, 0.07], '#4a5470', [0, 0.03, 0], { finish: 'metal' });
      for (const s of [-1, 1]) k.box([0.05, h, 0.07], '#4a5470', [s * 0.31, h / 2, 0], { finish: 'metal' });
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.ball(0.014, BRASS, [s * 0.31, 0.08 + (i * (h - 0.14)) / 3, 0.038], { finish: 'metal' });
      if (h > 0.5) k.box([0.6, 0.028, 0.06], '#4a5470', [0, h * 0.5, 0], { finish: 'metal' }).ring(0.075, 0.014, BRASS, [0, h * 0.5, 0.05], { finish: 'metal' }), around(4, (a, b) => k.wire([[0, h * 0.5, 0.05], [a * 0.075, h * 0.5 + b * 0.075, 0.05]], 0.009, BRASS, { finish: 'metal' }));
      const door = k.build();
      const behind = pool(0.58, 0.05, TRAPPED);
      setLevel(behind, h - 0.05);
      behind.position.z = -0.01;
      const beyond = pool(0.74, 0.5, TRAPPED);
      setLevel(beyond, Math.min(0.4, h - 0.02));
      beyond.position.z = -0.32;
      door.add(behind, beyond);
      door.rotation.y = -dir * (Math.PI / 2);
      door.position.set(STEP[dir][0] * 0.87, 0, STEP[dir][1] * 0.87);
      this.locks.add(door);
    }
    this.locks.position.set(x * CELL, 0, y * CELL);
    this.scene.add(this.locks);
  }

  private buildWave(): THREE.Group {
    const g = new THREE.Group();
    [[1.5, 0.75, 0.5, 0], [1.7, 0.5, 0.6, -0.4], [1.75, 0.28, 0.9, -0.95]].forEach(([w, h, d, z]) => {
      const m = pool(w, d);
      setLevel(m, h);
      m.position.z = z;
      g.add(m);
    });
    const k = new Kit();
    for (let i = 0; i < 46; i++) {
      const t = Math.sin(i * 12.9898) * 43758.5453;
      const [a, b] = [t - Math.floor(t), (t * 7) % 1];
      k.ball(0.03 + Math.abs(b) * 0.05, '#e9fbff', [(a - 0.5) * 1.5, 0.66 + Math.abs(b) * 0.2, 0.18 + b * 0.2]);
    }
    g.add(k.build(false));
    return g;
  }

  override tap(ray: THREE.Raycaster): boolean {
    const floor = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (!this.close && this.valveBox && !(floor && this.onArrow(floor)) && ray.ray.intersectsBox(this.valveBox)) {
      this.onValve();
      return true;
    }
    return super.tap(ray);
  }

  override effect(kind: string): void {
    super.effect(kind);
    // 새 자리를 먼저 받고 효과가 뒤따라오므로, 막 떠난 걸음을 물살로 바꾼다.
    if (kind === 'swept') {
      this.washed = 1;
      this.pace = 1.5;
    }
  }

  override update(time: number, dt: number, stage: Stage): void {
    super.update(time, dt, stage);
    flow(time);
    // 화면 밖의 먼 방은 그리지 않는다. 폰보다 넓은 화면에는 옆으로 더 멀리까지 보인다.
    const wide = innerWidth >= 700 && innerHeight >= 560;
    for (const { group } of this.nodes.values()) {
      const [dx, dz] = [group.position.x - this.base.x, group.position.z - this.base.z];
      group.visible = wide || (Math.abs(dx) < CELL * 1.7 && dz < CELL * 1.7 && dz > -CELL * 2.7);
    }
    for (const [at, wet] of this.wets) {
      wet.level = damp(wet.level, wet.goal, 1.6, dt);
      setLevel(wet.mesh, wet.level);
      wet.floats.visible = wet.level > 0.03;
      wet.floats.position.y = wet.level + 0.012 + Math.sin(time * 1.6 + at.length) * 0.008;
      wet.floats.rotation.set(Math.sin(time * 1.1) * 0.018, Math.sin(time * 0.3) * 0.05, Math.cos(time * 0.9) * 0.018);
    }
    for (const wheel of this.wheels.values()) {
      wheel.angle = damp(wheel.angle, wheel.here ? 0 : Math.PI * 1.5, 2.6, dt);
      wheel.level = damp(wheel.level, wheel.here ? 1 : 0.06, 1.8, dt);
      wheel.spin.rotation.z = wheel.angle;
      wheel.gauge.scale.y = wheel.level * 0.33;
      wheel.gauge.position.y = wheel.level * 0.165;
    }
    this.locks.visible = !this.close;
    const root = this.player.root;
    this.wave.visible = this.washed > 0;
    if (this.washed > 0) {
      // 물살이 말을 떠밀고 간다.
      if (this.walked < 1) {
        root.position.y = 0.32 + Math.sin(time * 9) * 0.05;
        root.rotation.z = Math.sin(time * 7) * 0.5;
      }
      this.wave.position.set(root.position.x - Math.sin(this.heading) * 0.45, 0, root.position.z - Math.cos(this.heading) * 0.45);
      this.wave.rotation.y = this.heading;
      if (this.walked >= 1) this.washed = Math.max(0, this.washed - dt * 1.6);
      this.wave.scale.setScalar(Math.max(0.01, this.washed));
    } else {
      root.position.y = 0;
      root.rotation.z = 0;
    }
  }
}