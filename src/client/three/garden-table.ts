import * as THREE from 'three';
import type { Chart } from '../../shared/protocol';
import { smallHero as hero, type Figure } from './figures';
import { halo, Kit } from './kit';
import { addDust, addLights, backdrop } from './light';
import { addProp } from './props';
import { around } from './props-families';
import { addGlassRoom, addHatch, addValve, blade, fern, flower, gardenFloor, GARDENS, orchid, pot } from './glasshouse';
import { CELL, floorGeometry, TILE } from './room';
import type { Framing, Play } from './stage';
import { flow, plate, pool, setLevel } from './water';

export interface TableState {
  chart: Chart;
  pin: number | null;
}
const BRASS = '#d9a441';

/** 2장: 상대가 걷는 온실의 모형. 온실지기의 작업대 위에 놓여 있다. */
export class GardenTable implements Play {
  readonly scene = new THREE.Scene();
  onCell: (cell: number) => void = () => {};
  private flag: THREE.Group;
  private piece: Figure;
  private light = new THREE.PointLight('#ffe0a0', 20, 12, 1.5);
  private pools: THREE.Mesh[] = [];
  private dust: (t: number) => void;

  constructor(
    partner: number,
    section: number,
    private state: TableState,
  ) {
    const { chart } = state;
    const theme = GARDENS[section];
    const scene = this.scene;
    scene.background = backdrop(...theme.sky, 160);
    scene.environmentIntensity = 0.32;
    addLights(scene, { key: '#fff0cf', power: 2.2, ambient: 0.85, from: [-5, 13, 7], reach: 9, sky: '#bfeaff', ground: theme.sky[0] });
    scene.add(this.light);
    this.buildBench(section);

    const k = new Kit('low');
    const props = new Kit();
    const floors = new THREE.InstancedMesh(floorGeometry, gardenFloor(section), chart.exits.length);
    floors.receiveShadow = true;
    chart.exits.forEach((exits, cell) => {
      const p = this.spot(cell);
      const at: [number, number, number] = [p.x, 0, p.z];
      addGlassRoom(k, theme, at, { exits, seed: cell, stained: false, chart: true });
      floors.setMatrixAt(cell, new THREE.Matrix4().makeTranslation(p.x, 0.002, p.z));
      const canal = chart.canals[cell];
      if (canal !== null) {
        this.buildCanal(k, chart, cell, p);
        const mark = plate(canal, 0.8, true);
        mark.rotation.x = -Math.PI / 2;
        mark.position.set(p.x + 0.44, 0.3, p.z + 0.44);
        mark.renderOrder = 4;
        scene.add(mark);
        const water = pool(TILE - 0.18, TILE - 0.18);
        setLevel(water, 0.26);
        water.position.x = p.x;
        water.position.z = p.z;
        water.visible = false;
        this.pools[cell] = water;
        scene.add(water);
      }
      const id = chart.landmarks[cell];
      if (id !== null) addProp(props, id, canal === null ? [p.x, 0, p.z - 0.04] : [p.x - 0.18, 0.06, p.z - 0.2], canal === null ? 1.06 : 0.9, 0.1, 'low');
      const valve = chart.valves[cell];
      if (valve !== null) {
        const wheel = new Kit('low');
        addValve(props, wheel, [p.x, -0.1, p.z], 1.15);
        const top = wheel.build();
        top.scale.setScalar(1.7);
        top.position.set(p.x, 0.62, p.z);
        top.rotation.x = -1.15;
        const mark = plate(valve, 0.84);
        mark.position.set(p.x, 0.68, p.z + 0.03);
        mark.rotation.x = -1.15;
        scene.add(top, mark);
      }
      if (cell === chart.gate)
        props.group({ at: [p.x, 0.05, p.z + 0.42], turn: [-0.95, 0, 0] }, () => addHatch(props, [0, 0, 0], 1.3));
    });
    scene.add(k.build(), props.build(), floors);
    const gateGlow = halo('#9fe6ff', 3, 0.35);
    gateGlow.position.copy(this.spot(chart.gate)).setY(0.9);
    scene.add(gateGlow);

    this.piece = hero(partner);
    this.piece.root.scale.setScalar(1.05);
    this.flag = this.buildFlag();
    scene.add(this.piece.root, this.flag);
    this.dust = addDust(scene, 50, [12, 6, 14], '#d8ffe8', 0.05);
    this.sync(state);
  }

  private spot(cell: number): THREE.Vector3 {
    const { cols, rows } = this.state.chart;
    return new THREE.Vector3(((cell % cols) - (cols - 1) / 2) * CELL, 0, (Math.floor(cell / cols) - (rows - 1) / 2) * CELL);
  }

  /** 같은 물길로 이어진 방들을 잇는 푸른 도랑 */
  private buildCanal(k: Kit, chart: Chart, cell: number, p: THREE.Vector3): void {
    const strip = (x: number, z: number, w: number, d: number) => {
      k.box([w + 0.1, 0.05, d + 0.1], '#c98f38', [p.x + x, 0.012, p.z + z], { finish: 'metal' }).box([w, 0.056, d], '#1f7f9c', [p.x + x, 0.016, p.z + z], { finish: 'china' });
      const long = w > d;
      const n = Math.round(Math.max(w, d) / 0.2);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n - 0.5;
        k.box(long ? [0.09, 0.006, 0.025] : [0.025, 0.006, 0.09], '#8fe4ea', [p.x + x + (long ? t * w : (i % 2 ? 0.08 : -0.08)), 0.046, p.z + z + (long ? (i % 2 ? 0.08 : -0.08) : t * d)], { finish: 'glow' });
      }
    };
    strip(0, 0, TILE - 0.42, 0.36);
    strip(0, 0, 0.36, TILE - 0.42);
    const steps = [-chart.cols, 1, chart.cols, -1];
    steps.forEach((step, dir) => {
      if (!(chart.exits[cell] & (1 << dir)) || chart.canals[cell + step] !== chart.canals[cell]) return;
      strip([0, 0.86, 0, -0.86][dir], [-0.86, 0, 0.86, 0][dir], dir % 2 ? 0.34 : 0.36, dir % 2 ? 0.36 : 0.34);
    });
  }

  /** 작업대: 구리 테를 두른 나무 받침과 화분, 물뿌리개, 전지가위 */
  private buildBench(section: number): void {
    const { cols, rows } = this.state.chart;
    const theme = GARDENS[section];
    const [w, d] = [cols * CELL, rows * CELL];
    const k = new Kit('low');
    k.box([w + 0.9, 0.5, d + 0.9], '#4b3a28', [0, -0.56, 0], { r: 0.16, finish: 'wood' });
    for (const [sx, sz, len, turned] of [[0, -1, w, 0], [0, 1, w, 0], [-1, 0, d, 1], [1, 0, d, 1]])
      k.group({ at: [(sx * (w + 0.6)) / 2, -0.22, (sz * (d + 0.6)) / 2], turn: [0, turned ? Math.PI / 2 : 0, 0] }, () => {
        k.box([len + 0.9, 0.34, 0.34], '#2f6f6a', [0, 0, 0], { r: 0.08, finish: 'metal' }).box([len - 0.4, 0.03, 0.16], '#16393c', [0, 0.17, 0], { finish: 'china' });
        for (const z of [-0.11, 0.11]) k.box([len - 0.3, 0.036, 0.024], '#d98a55', [0, 0.172, z], { finish: 'metal' });
        const n = Math.round(len / 0.7);
        for (let i = 0; i < n; i++) {
          const x = -len / 2 + 0.4 + ((i + 0.5) * (len - 0.8)) / n;
          for (const s of [-1, 1]) blade(k, [x, 0.19, 0], [-1.35, s * 0.9, 0], 0.16, 0.08, theme.greens[1], 0.2);
          k.ball(0.036, i % 2 ? theme.blooms[0] : '#ffe08a', [x, 0.2, 0], { finish: 'china' });
        }
      });
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const [px, pz] = [(x * (w + 0.6)) / 2, (z * (d + 0.6)) / 2];
        k.box([0.7, 0.4, 0.7], '#a8673a', [px, -0.2, pz], { finish: 'metal' });
        around(4, (a, b) => k.ball(0.05, '#f0c871', [px + a * 0.27, 0.01, pz + b * 0.27], { finish: 'metal' }));
        pot(k, [px, 0, pz], 0.21, ['#c8765a', '#4f8f9c', '#8a6ab0'][section]);
        const top: [number, number, number] = [px, 0.26, pz];
        if (theme.flora === 'fern') fern(k, top, 0.5, theme.greens, 7, x + z * 3 + 9);
        else if (theme.flora === 'orchid') orchid(k, top, 0.95, theme.greens, theme.blooms[(x + z + 2) / 2], x > 0 ? Math.PI : 0);
        else {
          for (let i = 0; i < 9; i++) blade(k, top, [0.6 + (i % 3) * 0.25, i * 0.7, 0], 0.42, 0.13, theme.greens[i % 3], 0.8);
          flower(k, [px, 0.36, pz], 0.24, theme.blooms[(x + z + 2) / 2]);
        }
      }
    // 앞쪽 테두리의 전지가위와 노끈
    k.group({ at: [1.5, 0.02, (d + 0.6) / 2 + 0.05], turn: [-Math.PI / 2, 0, 0.5] }, () => {
      for (const s of [-1, 1]) k.slab([[0, 0], [s * 0.05, 0.05], [s * 0.015, 0.42]], 0.03, '#c3cede', [0, 0, 0], { finish: 'metal' }).ring(0.1, 0.022, '#b8443f', [s * 0.1, -0.13, 0], { finish: 'china' });
      k.ball(0.03, BRASS, [0, 0, 0.02], { finish: 'metal' });
    });
    k.lathe([[0, 0], [0.13, 0], [0.09, 0.05], [0.09, 0.17], [0.13, 0.22], [0, 0.22]], '#c9a06a', [-1.7, -0.03, (d + 0.6) / 2], { finish: 'wood' });
    for (let i = 0; i < 6; i++) k.ring(0.1, 0.017, '#e6d3a0', [-1.7, 0.04 + i * 0.023, (d + 0.6) / 2], { turn: [Math.PI / 2 + 0.06, 0, 0], finish: 'cloth' });
    this.scene.add(k.build());
  }

  private buildFlag(): THREE.Group {
    const k = new Kit();
    k.lathe([[0, 0], [0.2, 0], [0.21, 0.03], [0.06, 0.08], [0.04, 0.14]], BRASS, [0, 0, 0], { finish: 'metal' }).tube(0.024, 0.028, 1.15, '#f2e2bd', [0, 0.6, 0], { finish: 'wood' }).ball(0.06, '#f0c871', [0, 1.2, 0], { finish: 'metal' });
    for (let i = 0; i < 10; i++) k.box([0.056, 0.4 * (1 - i / 10) + 0.05, 0.028], i % 4 === 3 ? '#fff0c8' : '#d5433a', [0.05 + i * 0.05, 0.96, Math.sin(i * 0.6) * 0.03], { finish: 'cloth', r: 0.006 });
    const g = k.build();
    const ring = halo('#ffb0a0', 1.8, 0.4);
    ring.position.y = 0.2;
    g.add(ring);
    g.rotation.x = -0.75;
    return g;
  }

  sync(state: TableState): void {
    this.state = state;
    const { chart, pin } = state;
    this.flag.visible = pin !== null;
    if (pin !== null) this.flag.position.copy(this.spot(pin)).add(new THREE.Vector3(-0.62, 0.05, 0.66));
    this.piece.root.visible = this.light.visible = chart.marker !== null;
    this.pools.forEach((m, cell) => (m.visible = chart.flooded?.includes(cell) ?? false));
  }

  tap(ray: THREE.Raycaster): boolean {
    const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.15), new THREE.Vector3());
    if (!hit) return false;
    const { cols, rows } = this.state.chart;
    const x = Math.floor(hit.x / CELL + cols / 2);
    const y = Math.floor(hit.z / CELL + rows / 2);
    if (x < 0 || y < 0 || x >= cols || y >= rows) return false;
    this.onCell(y * cols + x);
    return true;
  }

  framing(): Framing {
    const { cols, rows } = this.state.chart;
    const [w, d] = [(cols * CELL) / 2 + 0.25, (rows * CELL) / 2 + 0.45];
    return { target: new THREE.Vector3(0, 0, 0.1), points: [-1, 1].flatMap((x) => [new THREE.Vector3(x * w, 0, -d), new THREE.Vector3(x * w, 0, d)]), pitch: 1.2, yaw: 0, fov: 26 };
  }

  update(time: number, dt: number): void {
    flow(time);
    const { marker } = this.state.chart;
    if (marker !== null) {
      const goal = this.spot(marker).add(new THREE.Vector3(-0.45, 0.02, 0.5));
      const root = this.piece.root;
      const far = root.position.distanceTo(goal);
      if (root.position.lengthSq() === 0) root.position.copy(goal);
      else root.position.lerp(goal, 1 - Math.exp(-7 * dt));
      this.piece.animate(time, Math.min(1, far * 2));
      this.light.position.set(root.position.x, 2.4, root.position.z + 0.8);
    }
    this.flag.rotation.y = Math.sin(time * 1.6) * 0.2;
    this.dust(time);
  }
}
