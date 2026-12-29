import * as THREE from 'three';
import type { Pulse } from '../../shared/protocol';
import { BELL_MARKS, GLYPH_BODIES, mothBody } from '../art';
import { isLit } from '../blink';
import { GREENHOUSE } from '../../shared/config';
import { hero, landlord, type Figure } from './figures';
import { around } from './props-families';
import { flow, plate, pool, setLevel } from './water';
import { damp, dispose, halo, Kit, paint } from './kit';
import { addDust, addLights, svgTexture } from './light';
import { THEMES } from './room';
import type { Framing, Play, Stage } from './stage';

/** DOM 요소 하나에 맞춰 놓이는 모형. 요소의 data-* 값이 곧 상태다. */
interface Model {
  root: THREE.Group;
  /** 모형의 너비와 높이. 요소 안에 꽉 차게 맞춘다. */
  extent: [number, number];
  update(data: DOMStringMap, time: number, dt: number): void;
  /** 손잡이를 당겼을 때 */
  pull?(): void;
}

const BRASS = '#d9a441';
const METALS = ['#c4653b', '#e0b23c', '#c3cede'];
const HUBS = ['#f0b48f', '#f8e2a0', '#f4f7fc'];
const LENSES = ['#f0a020', '#2fb886', '#4f7be0', '#dd4058'];

function decal(texture: THREE.Texture, size: number, z: number, opacity = 1): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity, toneMapped: false }));
  mesh.position.z = z;
  mesh.renderOrder = 2;
  return mesh;
}

function gearModel(data: DOMStringMap): Model {
  const metal = Number(data.metal);
  const shape = new THREE.Shape();
  const teeth = 14;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const w = (Math.PI * 2) / teeth;
    for (const [t, r] of [[0, 0.41], [0.18, 0.41], [0.28, 0.5], [0.6, 0.5], [0.7, 0.41]]) {
      const x = Math.sin(a + t * w) * r;
      const y = Math.cos(a + t * w) * r;
      if (i === 0 && t === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
  }
  const k = new Kit();
  k.slab(shape, 0.12, METALS[metal], [0, 0, 0], { finish: 'metal', bevel: 0.018 });
  k.ring(0.325, 0.018, HUBS[metal], [0, 0, 0.08], { finish: 'metal' });
  for (let i = 0; i < 8; i++) if (i) k.ball(0.022, HUBS[metal], [Math.sin((i * Math.PI) / 4) * 0.37, Math.cos((i * Math.PI) / 4) * 0.37, 0.08], { finish: 'metal' });
  // 화살촉이 가리키는 쪽이 톱니의 방향이다.
  k.slab([[-0.095, 0.33], [0, 0.475], [0.095, 0.33]], 0.06, '#fff4cf', [0, 0, 0.11], { finish: 'glow', bevel: 0.012 });
  const wheel = k.build();
  const hub = new Kit();
  hub.tube(0.275, 0.285, 0.14, HUBS[metal], [0, 0, 0.06], { turn: [Math.PI / 2, 0, 0], sides: 40 });
  const root = new THREE.Group();
  root.add(wheel, hub.build(), decal(svgTexture(GLYPH_BODIES[Number(data.glyph)], '#2a1822', 3.2), 0.41, 0.145));
  let angle = 0.42;
  return {
    root,
    extent: [1.62, 1.62],
    update(d, _t, dt) {
      const dir = d.dir === '' ? null : Number(d.dir);
      let goal = dir === null ? 0.42 : -dir * (Math.PI / 2);
      goal += Math.round((angle - goal) / (Math.PI * 2)) * Math.PI * 2;
      angle = damp(angle, goal, 9, dt);
      wheel.rotation.z = angle;
    },
  };
}

function lampModel(data: DOMStringMap): Model {
  const square = data.square === 'true';
  const sides = square ? 4 : 24;
  const twist = square ? Math.PI / 4 : 0;
  const k = new Kit();
  const turn: [number, number, number] = [0, twist, 0];
  // 줄무늬 등대
  for (let i = 0; i < 4; i++) {
    const r = (h: number) => 0.25 - h * 0.075;
    k.tube(r((i + 1) / 4), r(i / 4), 0.115, i % 2 ? '#f4e8cf' : '#b8443f', [0, -0.42 + i * 0.115, 0], { sides, turn });
  }
  k.tube(0.3, 0.3, 0.04, '#3a2f52', [0, -0.49, 0], { sides, turn }).tube(0.27, 0.22, 0.045, '#3a2f52', [0, 0, 0], { sides, turn });
  const [s, c] = square ? [0.2, 0.2] : [0.215, 0.215];
  for (let i = 0; i < (square ? 4 : 6); i++) {
    const a = (i / (square ? 4 : 6)) * Math.PI * 2 + (square ? Math.PI / 4 : 0.5);
    const r = square ? 0.29 : 0.222;
    k.tube(0.014, 0.014, 0.33, BRASS, [Math.cos(a) * r * (square ? 0.95 : 1), 0.18, Math.sin(a) * r * (square ? 0.95 : 1)], { finish: 'metal', sides: 6 });
  }
  k.lathe([[square ? 0.34 : 0.27, 0], [square ? 0.32 : 0.25, 0.03], [0.05, 0.16], [0, 0.16]], '#3a2f52', [0, 0.35, 0], { sides, turn });
  k.ball(0.035, BRASS, [0, 0.54, 0], { finish: 'metal' });
  const glassMaterial = new THREE.MeshStandardMaterial({ color: '#40384f', emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.25 });
  const glass = new THREE.Mesh(square ? new THREE.BoxGeometry(s * 1.75, 0.3, c * 1.75) : new THREE.CylinderGeometry(s * 0.88, s * 0.88, 0.3, 24), glassMaterial);
  glass.position.y = 0.18;
  const root = new THREE.Group();
  const glow = halo('#ffe3a0', 1.9, 0);
  glow.position.set(0, 0.18, 0.45);
  const body = new THREE.Group();
  body.add(k.build(), glass);
  body.rotation.set(0.16, square ? 0.4 : 0, 0);
  root.add(body, glow);
  let level = 0;
  return {
    root,
    extent: [0.68, 1.16],
    update(d, _t, dt) {
      level = damp(level, isLit([...d.pattern!] as Pulse[]) ? 1 : 0, 26, dt);
      const tint = d.lens === '' ? '#ffe3a0' : LENSES[Number(d.lens)];
      glassMaterial.color.set(d.lens === '' ? '#40384f' : tint).multiplyScalar(0.45);
      glassMaterial.emissive.set(d.lens === '' ? '#fff0c4' : tint);
      glassMaterial.emissiveIntensity = level * 1.7;
      glow.material.color.set(tint);
      glow.material.opacity = level * 0.95;
    },
  };
}

function clockModel(): Model {
  const k = new Kit();
  const flat: [number, number, number] = [Math.PI / 2, 0, 0];
  k.tube(0.5, 0.5, 0.12, '#5b3424', [0, 0, -0.08], { turn: flat, sides: 56 });
  k.ring(0.478, 0.03, BRASS, [0, 0, 0], { finish: 'metal' });
  k.tube(0.455, 0.455, 0.05, '#f8ecce', [0, 0, -0.03], { turn: flat, sides: 56 });
  k.ring(0.285, 0.006, '#b98a45', [0, 0, 0], { finish: 'metal' });
  const root = new THREE.Group();
  root.add(k.build());
  const hand = (length: number, width: number, z: number) => {
    const h = new Kit();
    h.slab([[-width, -0.04], [-width * 0.75, length * 0.7], [0, length], [width * 0.75, length * 0.7], [width, -0.04]], 0.016, '#ffffff', [0, 0, 0], { bevel: 0.004 });
    const g = h.build();
    g.position.z = z;
    const m = new THREE.MeshBasicMaterial({ color: '#2b1a2c', toneMapped: false });
    (g.children[0] as THREE.Mesh).material = m;
    root.add(g);
    return { g, m, angle: 0 };
  };
  const hour = hand(0.21, 0.034, 0.03);
  const minute = hand(0.285, 0.021, 0.06);
  const pivot = new Kit();
  pivot.ball(0.04, BRASS, [0, 0, 0.07], { finish: 'metal' });
  root.add(pivot.build());
  return {
    root,
    extent: [1.03, 1.03],
    update(d, _t, dt) {
      for (const [h, value, name] of [[hour, Number(d.hour), 'hour'], [minute, Number(d.minute), 'minute']] as const) {
        const goal = -value * (Math.PI / 6);
        h.angle = damp(h.angle, goal + Math.round((h.angle - goal) / (Math.PI * 2)) * Math.PI * 2, 10, dt);
        h.g.rotation.z = h.angle;
        h.m.color.set(d.hand === name ? '#c23a31' : '#2b1a2c');
      }
    },
  };
}

/** 그림을 새긴 놋쇠 메달 */
function medalModel(texture: THREE.Texture): Model {
  const k = new Kit();
  k.tube(0.48, 0.5, 0.09, '#6b3f2a', [0, 0, -0.05], { turn: [Math.PI / 2, 0, 0], sides: 44 }).ring(0.455, 0.03, BRASS, [0, 0, 0], { finish: 'metal' }).tube(0.43, 0.43, 0.03, '#f5e6c0', [0, 0, 0], { turn: [Math.PI / 2, 0, 0], sides: 44 });
  const root = new THREE.Group();
  root.add(k.build(), decal(texture, 0.74, 0.03));
  return { root, extent: [1, 1], update: (_d, t) => void (root.rotation.y = Math.sin(t * 1.1) * 0.12) };
}

function pendulumModel(data: DOMStringMap): Model {
  const lean = data.pendulum === 'left' ? -0.62 : 0.62;
  const k = new Kit();
  k.box([0.8, 0.07, 0.12], '#6b3f2a', [0, 0.45, 0]).ball(0.055, BRASS, [0, 0.42, 0.05], { finish: 'metal' });
  const root = new THREE.Group();
  const arm = new Kit();
  arm.tube(0.017, 0.017, 0.62, BRASS, [0, -0.31, 0], { finish: 'metal' }).tube(0.15, 0.15, 0.06, BRASS, [0, -0.67, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' }).tube(0.09, 0.09, 0.07, '#c84a3f', [0, -0.67, 0], { turn: [Math.PI / 2, 0, 0] });
  const swing = arm.build();
  swing.position.set(0, 0.42, 0.05);
  root.add(k.build(), swing);
  return { root, extent: [1.05, 1.05], update: (_d, t) => void (swing.rotation.z = lean + Math.sin(t * 17) * 0.012) };
}

function bellModel(data: DOMStringMap): Model {
  const id = Number(data.bell);
  const k = new Kit();
  k.lathe([[0, 0.34], [0.1, 0.33], [0.2, 0.24], [0.235, 0.05], [0.28, -0.17], [0.4, -0.31], [0.385, -0.34], [0.32, -0.3], [0.2, -0.16]], ['#e3b04a', '#cf7d47', '#e9c35f', '#d99a3f'][id], [0, 0, 0], { finish: 'metal', sides: 32 });
  k.ring(0.075, 0.025, BRASS, [0, 0.4, 0], { finish: 'metal' }).ring(0.345, 0.014, '#fff0c0', [0, -0.25, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
  k.ball(0.075, '#8a4a2a', [0, -0.35, 0], { finish: 'metal' });
  const swing = new THREE.Group();
  const mark = decal(svgTexture(BELL_MARKS[id], '#3a1c22', 3.4), 0.8, 0.31);
  mark.position.y = -0.1;
  swing.add(k.build(), mark);
  swing.position.y = -0.42;
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.y = 0.44;
  pivot.add(swing);
  root.add(pivot);
  let power = 0;
  let was = data.rung;
  return {
    root,
    extent: [0.95, 1.02],
    update(d, t, dt) {
      if (d.rung !== was) {
        if (d.rung === 'true') power = 1;
        was = d.rung;
      }
      power *= Math.exp(-1.6 * dt);
      pivot.rotation.z = Math.sin(t * 13) * 0.55 * power + Math.sin(t * 1.4 + id) * 0.018;
    },
  };
}

/** 놋쇠 받침에 나란히 선 유리 수조 셋. 금빛 고리가 맞춰야 할 높이다. */
function tanksModel(data: DOMStringMap): Model {
  const size = GREENHOUSE.tankSize;
  const step = 0.2;
  const k = new Kit();
  k.box([2.5, 0.16, 0.62], '#6b3f2a', [0, -0.66, 0], { finish: 'wood', r: 0.05 }).box([2.4, 0.04, 0.5], BRASS, [0, -0.57, 0], { finish: 'metal', r: 0.012 });
  for (let i = 0; i < 11; i++) k.ball(0.022, BRASS, [-1.15 + i * 0.23, -0.66, 0.315], { finish: 'metal' });
  // 수조를 잇는 관
  for (const x of [-0.4, 0.4]) {
    k.tube(0.05, 0.05, 0.3, '#a8763a', [x, -0.48, 0], { turn: [0, 0, Math.PI / 2], finish: 'metal' }).tube(0.075, 0.075, 0.07, BRASS, [x, -0.48, 0], { turn: [0, 0, Math.PI / 2], finish: 'metal' });
    k.ring(0.075, 0.014, '#c8483c', [x, -0.36, 0], { turn: [Math.PI / 2, 0, 0], finish: 'china' }).tube(0.012, 0.012, 0.1, BRASS, [x, -0.42, 0], { finish: 'metal' });
  }
  k.wire([[-0.8, 0.56, -0.05], [-0.8, 0.74, -0.1], [0, 0.8, -0.14], [0.8, 0.74, -0.1], [0.8, 0.56, -0.05]], 0.036, '#a8763a', { finish: 'metal' });
  const root = new THREE.Group();
  const waters: THREE.Mesh[] = [];
  const rings: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.8;
    k.tube(0.29, 0.31, 0.07, BRASS, [x, -0.53, 0], { finish: 'metal', sides: 36 }).lathe([[0.25, 0], [0.29, 0.01], [0.28, 0.05], [0.16, 0.12], [0.05, 0.14], [0, 0.14]], BRASS, [x, 0.54, 0], { finish: 'metal', sides: 36 });
    k.tube(0.262, 0.262, 1.06, '#d5f6ff', [x, 0.02, 0], { finish: 'glass', sides: 36 });
    around(4, (a, b) => k.tube(0.014, 0.014, 1.06, BRASS, [x + (a + b) * 0.2, 0.02, (b - a) * 0.2], { finish: 'metal', sides: 8 }));
    for (let t = 0; t <= size; t++) k.box([t % size ? 0.07 : 0.1, 0.012, 0.01], '#fff4cf', [x - 0.13, -0.49 + t * step, 0.262], { r: 0, finish: 'glow' });
    const water = pool(0.36, 0.36);
    water.position.x = x;
    const holder = new THREE.Group();
    holder.position.y = -0.49;
    holder.add(water);
    root.add(holder);
    waters.push(water);
    const ring = new Kit();
    ring.ring(0.285, 0.021, '#ffd35c', [0, 0, 0], { turn: [Math.PI / 2, 0, 0], finish: 'glow' });
    for (const s of [-1, 1]) ring.slab([[s * 0.31, 0], [s * 0.4, 0.055], [s * 0.4, -0.055]], 0.03, '#ffd35c', [0, 0, 0.05], { finish: 'glow', bevel: 0.004 });
    const g = ring.build();
    g.position.x = x;
    root.add(g);
    rings.push(g);
  }
  root.add(k.build());
  root.rotation.x = 0.1;
  const levels = data.tanks!.split(',').map(Number);
  const goals = data.target!.split(',').map(Number);
  return {
    root,
    extent: [2.62, 1.66],
    update(d, t, dt) {
      flow(t);
      const now = d.tanks!.split(',').map(Number);
      const target = d.target!.split(',').map(Number);
      for (let i = 0; i < 3; i++) {
        levels[i] = damp(levels[i], now[i], 5, dt);
        goals[i] = damp(goals[i], target[i], 8, dt);
        setLevel(waters[i], levels[i] * step);
        rings[i].position.y = -0.49 + goals[i] * step;
      }
    },
  };
}

/** 문양을 새긴 법랑 손잡이. 누르면 아래로 당겨진다. */
function handleModel(data: DOMStringMap): Model {
  const k = new Kit();
  k.box([0.92, 0.2, 0.12], '#6b3f2a', [0, 0.5, -0.05], { finish: 'wood', r: 0.04 }).box([0.5, 0.12, 0.14], BRASS, [0, 0.5, -0.03], { finish: 'metal' });
  for (const s of [-1, 1]) k.ball(0.035, BRASS, [s * 0.36, 0.5, 0.02], { finish: 'metal' });
  const arm = new Kit();
  for (let i = 0; i < 5; i++) arm.ring(0.038, 0.012, BRASS, [0, 0.42 - i * 0.056, 0], { turn: [0, i % 2 ? Math.PI / 2 : 0, 0], scale: [0.75, 1, 1], finish: 'metal' });
  arm.lathe([[0, 0], [0.33, 0], [0.38, 0.04], [0.385, 0.08], [0.35, 0.11], [0, 0.1]], '#2f6f8a', [0, -0.2, -0.05], { turn: [Math.PI / 2, 0, 0], finish: 'china', sides: 40 }).ring(0.36, 0.026, BRASS, [0, -0.2, 0.045], { finish: 'metal' });
  around(8, (x, y) => arm.ball(0.022, '#ffe08a', [x * 0.36, -0.2 + y * 0.36, 0.068], { finish: 'metal' }));
  const mark = plate(Number(data.mark), 0.66);
  mark.position.set(0, -0.2, 0.065);
  const swing = arm.build();
  swing.add(mark);
  const root = new THREE.Group();
  root.add(k.build(), swing);
  let power = 0;
  const phase = Number(data.mark);
  return {
    root,
    extent: [1, 1.24],
    update(_d, t, dt) {
      power = damp(power, 0, 5, dt);
      swing.position.y = -power * 0.16;
      swing.rotation.z = Math.sin(t * 1.3 + phase) * 0.022 + Math.sin(t * 24) * power * 0.05;
    },
    pull: () => void (power = 1),
  };
}

function figureModel(figure: Figure, height: number, spin = 0): Model {
  const root = new THREE.Group();
  figure.root.position.y = -height / 2;
  root.add(figure.root);
  if (!spin) {
    const k = new Kit();
    k.tube(0.5, 0.58, 0.12, '#6b3f2a', [0, -height / 2 - 0.07, 0], { sides: 40 }).ring(0.52, 0.03, BRASS, [0, -height / 2 - 0.02, 0], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
    root.add(k.build());
  }
  return {
    root,
    extent: [height * 0.9, height * 1.16],
    update(_d, t) {
      figure.animate(t, 0);
      figure.root.rotation.y = Math.sin(t * 0.6) * 0.38;
      root.rotation.x = 0.13;
    },
  };
}

const BUILDERS: Record<string, (d: DOMStringMap) => Model> = {
  gear: gearModel,
  lamp: lampModel,
  clock: clockModel,
  moth: (d) => medalModel(svgTexture(mothBody(Number(d.moth)), '#3a1c2c', 2.2)),
  pendulum: pendulumModel,
  bell: bellModel,
  tanks: tanksModel,
  handle: handleModel,
  hero: (d) => figureModel(hero(Number(d.seat)), 1.4),
  landlord: () => figureModel(landlord(), 2.6, 1),
};

/** 벽 앞에 장치를 늘어놓은 장면. 모형은 화면의 data-prop 요소 자리에 놓인다. */
export class DeviceScene implements Play {
  readonly scene = new THREE.Scene();
  private models = new Map<string, Model>();
  private elements: HTMLElement[] = [];
  private dust: (t: number) => void;
  private wall: THREE.Mesh;

  constructor(section: number, dark = false) {
    const theme = THEMES[section];
    this.scene.environmentIntensity = 0.55;
    const map = paint(256, (c, s) => {
      c.fillStyle = theme.wall;
      c.fillRect(0, 0, s, s);
      c.fillStyle = 'rgba(255,240,210,.07)';
      for (let i = 0; i < 4; i++) c.fillRect((i * s) / 4, 0, s / 8, s);
      c.strokeStyle = 'rgba(255,236,196,.2)';
      c.fillStyle = 'rgba(255,236,196,.2)';
      c.lineWidth = 3;
      for (const [x, y] of [[s / 4, s / 4], [(s * 3) / 4, (s * 3) / 4]]) {
        for (let i = 0; i < 4; i++) {
          c.save();
          c.translate(x, y);
          c.rotate((i * Math.PI) / 2);
          c.beginPath();
          c.moveTo(0, -6);
          c.bezierCurveTo(22, -20, 16, -44, 0, -52);
          c.bezierCurveTo(-16, -44, -22, -20, 0, -6);
          c.stroke();
          c.beginPath();
          c.arc(0, -33, 4, 0, 7);
          c.fill();
          c.restore();
        }
      }
    });
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(9, 9);
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshStandardMaterial({ map, roughness: 0.9, color: dark ? '#4b4766' : '#8d86a0' }));
    this.wall.position.z = -1.1;
    this.wall.receiveShadow = true;
    this.scene.add(this.wall);
    this.scene.background = new THREE.Color(theme.sky[1]);
    addLights(this.scene, { key: '#ffe2b4', power: dark ? 1.5 : 2.2, ambient: 0.6, from: [-3.5, 6, 8], reach: 9, sky: '#a5a8ff', ground: theme.sky[0] });
    const lamp = new THREE.PointLight('#ffb760', 17, 16, 1.7);
    lamp.position.set(0, 3.2, 3);
    this.scene.add(lamp);
    this.dust = addDust(this.scene, 34, [9, 14, 1.5], '#ffe1a6', 0.035);
  }

  /** DOM이 새로 그려질 때마다 부른다. */
  sync(root: HTMLElement): void {
    this.elements = [...root.querySelectorAll<HTMLElement>('[data-prop]')];
    const live = new Set(this.elements.map((el) => el.dataset.key!));
    for (const [key, model] of this.models) {
      if (live.has(key)) continue;
      this.scene.remove(model.root);
      dispose(model.root);
      this.models.delete(key);
    }
    for (const el of this.elements) {
      const { key, prop } = el.dataset;
      if (this.models.has(key!)) continue;
      const model = BUILDERS[prop!](el.dataset);
      this.models.set(key!, model);
      this.scene.add(model.root);
    }
  }

  pull(key: string): void {
    this.models.get(key)?.pull?.();
  }

  framing(): Framing {
    return { target: new THREE.Vector3(0, 0, 0), points: [new THREE.Vector3(-2.2, -4, 0), new THREE.Vector3(2.2, 4, 0)], pitch: 0, yaw: 0, fov: 24 };
  }

  update(time: number, dt: number, stage: Stage): void {
    for (const el of this.elements) {
      const model = this.models.get(el.dataset.key!);
      if (!model) continue;
      const r = stage.worldRect(el);
      model.root.position.set(r.x, r.y, 0);
      model.root.scale.setScalar(Math.max(0.001, Math.min(r.w / model.extent[0], r.h / model.extent[1])));
      model.update(el.dataset, time, dt);
    }
    this.dust(time);
  }
}

