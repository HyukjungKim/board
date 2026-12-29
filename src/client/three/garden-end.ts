import * as THREE from 'three';
import { hero, type Figure } from './figures';
import { addGlassRoom, addHatch, blade, flower, gardenFloor, GARDENS, lilyPad, orchid } from './glasshouse';
import { halo, Kit } from './kit';
import { addDust, addLights, backdrop } from './light';
import { around } from './props-families';
import { CELL, floorGeometry } from './room';
import type { Framing, Play } from './stage';
import { flow, pool, setLevel } from './water';

/** 2장의 끝: 물이 빠진 유리 돔에 나란히 선 두 사람 */
export class GardenEnd implements Play {
  readonly scene = new THREE.Scene();
  private people: Figure[];
  private boat: THREE.Group;
  private dust: (t: number) => void;

  constructor() {
    const theme = GARDENS[2];
    const { scene } = this;
    scene.background = backdrop('#3b3a86', '#0d0b24', 240);
    scene.environmentIntensity = 0.3;
    addLights(scene, { key: '#ffe6c0', power: 2.1, ambient: 0.8, from: [-4, 8, 6], reach: 6, ground: theme.sky[0] });
    const lamp = new THREE.PointLight('#ffc36b', 12, 8, 1.6);
    lamp.position.set(0, 1.6, 1.4);
    scene.add(lamp);
    const k = new Kit();
    [[-1, 0b0010], [0, 0b1010], [1, 0b1000]].forEach(([x, exits]) => {
      addGlassRoom(k, theme, [x * CELL, 0, 0], { exits, seed: x + 7, stained: x !== 0 });
      const floor = new THREE.Mesh(floorGeometry, gardenFloor(2));
      floor.position.set(x * CELL, 0.001, 0);
      floor.receiveShadow = true;
      scene.add(floor);
    });
    addHatch(k, [0, 0, -0.62], 1.1);
    orchid(k, [-0.72, 0, -0.5], 0.75, theme.greens, theme.blooms[0]);
    around(9, (a, b, _t, i) => flower(k, [a * 0.86, 0.02, 0.1 + b * 0.62], 0.07, theme.blooms[i % 3]));
    for (let i = 0; i < 24; i++) blade(k, [Math.sin(i * 5.1) * 2.7, 0, 0.72 + Math.cos(i * 2.3) * 0.12], [0.5, i, 0], 0.2, 0.05, theme.greens[i % 3], 0.8);
    scene.add(k.build());
    // 발치를 흐르는 얕은 물과 종이배
    const stream = pool(9, 1.5);
    setLevel(stream, 0.2);
    stream.position.set(0, -0.2, 1.85);
    const floats = new Kit();
    [[-1.9, 1.7, 0.2], [1.5, 2.1, 0.17], [2.3, 1.6, 0.14], [-0.9, 2.3, 0.15]].forEach(([x, z, r], i) => lilyPad(floats, [x, -0.08, z], r, theme.greens, i % 2 ? theme.blooms[i % 3] : undefined, i));
    const paper = new Kit();
    paper.slab([[-0.3, 0.12], [-0.17, -0.02], [0.17, -0.02], [0.3, 0.12]], 0.13, '#f6ecd0', [0, 0, 0], { bevel: 0.004 }).slab([[-0.14, 0.05], [0, 0.32], [0.14, 0.05]], 0.012, '#fffaea', [0, 0, 0], { bevel: 0.003 }).ball(0.035, '#ffd98a', [0.16, 0.13, 0], { finish: 'glow' });
    this.boat = paper.build();
    const glow = halo('#ffcf7a', 0.9, 0.5);
    glow.position.set(0.16, 0.15, 0.05);
    this.boat.add(glow);
    scene.add(stream, floats.build(), this.boat);
    const moon = halo('#cfe0ff', 5, 0.35);
    moon.position.set(0, 1.6, -2.4);
    scene.add(moon);
    this.people = [0, 1].map((seat) => {
      const f = hero(seat);
      f.root.scale.setScalar(0.86);
      f.root.position.set(seat ? 0.34 : -0.34, 0, 0.42);
      f.root.rotation.y = seat ? -0.28 : 0.28;
      scene.add(f.root);
      return f;
    });
    this.dust = addDust(scene, 60, [8, 4, 5], '#ffe3f4', 0.04);
  }

  framing(): Framing {
    return { target: new THREE.Vector3(0, 0.5, 0.4), points: [new THREE.Vector3(-1.35, 0, 1.6), new THREE.Vector3(1.35, 0, 1.6), new THREE.Vector3(0, 1.5, 0)], pitch: 0.42, yaw: 0, fov: 30 };
  }

  update(time: number): void {
    flow(time);
    this.people.forEach((f, i) => f.animate(time + i, 0));
    this.boat.position.set(((time * 0.16 + 2) % 7) - 3.5, -0.03 + Math.sin(time * 1.8) * 0.014, 1.95);
    this.boat.rotation.set(0, 0.25 + Math.sin(time * 0.6) * 0.15, Math.sin(time * 1.4) * 0.05);
    this.dust(time);
  }
}
