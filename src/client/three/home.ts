import * as THREE from 'three';
import { bartholo, dorothy } from './figures';
import { halo, Kit, seeded } from './kit';
import { addDust, addLights, backdrop } from './light';
import { addProp } from './props';
import { addRoom, floorGeometry, floorMaterial, THEMES } from './room';
import type { Framing, Play } from './stage';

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
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.85, 48), new THREE.MeshBasicMaterial({ color: '#fff0c9', fog: false, toneMapped: false }));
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
    const WALL = '#7d5a8f';
    const TRIM = '#f0dcb0';
    const ROOF = '#3f7680';
    const window = (x: number, y: number, z: number, lit: boolean, turn = 0, w = 0.24) =>
      k.group({ at: [x, y, z], turn: [0, turn, 0] }, () => {
        k.box([w + 0.1, 0.46, 0.06], TRIM, [0, 0, 0]).tube((w + 0.1) / 2, (w + 0.1) / 2, 0.06, TRIM, [0, 0.23, 0], { turn: [Math.PI / 2, 0, 0] });
        const color = lit ? '#ffcf6a' : '#2c2750';
        k.box([w, 0.4, 0.07], color, [0, 0, 0.006], { finish: 'glow' }).tube(w / 2, w / 2, 0.07, color, [0, 0.2, 0.006], { turn: [Math.PI / 2, 0, 0], finish: 'glow' });
        k.box([0.025, 0.6, 0.09], TRIM, [0, 0.04, 0.008]).box([w, 0.025, 0.09], TRIM, [0, 0.05, 0.008]);
        k.box([w + 0.18, 0.05, 0.13], TRIM, [0, -0.25, 0.02]);
      });
    const roof = (x: number, y: number, z: number, w: number, d: number, h: number) => {
      k.box([w + 0.14, 0.09, d + 0.14], TRIM, [x, y, z]);
      k.lathe([[0.74, 0], [0.62, 0.12], [0.36, 0.62], [0.05, 1], [0, 1]], ROOF, [x, y + 0.03, z], { sides: 4, scale: [w, h, d], turn: [0, 0, 0] });
      k.tube(0.012, 0.022, 0.36, BRASS, [x, y + h + 0.16, z], { finish: 'metal' }).ball(0.055, BRASS, [x, y + h + 0.05, z], { finish: 'metal' });
    };
    // 몸채
    k.box([2.7, 1.7, 1.5], WALL, [0, 0.85, 0], { r: 0.02 }).box([2.82, 0.1, 1.62], TRIM, [0, 0.9, 0]);
    k.group({ at: [0, 1.7, 0] }, () => {
      k.box([2.9, 0.09, 1.7], TRIM, [0, 0, 0]);
      k.slab([[-1.5, 0], [-1.05, 0.72], [1.05, 0.72], [1.5, 0]], 1.45, ROOF, [0, 0.03, 0], { bevel: 0.08 });
      k.box([2.1, 0.06, 0.95], TRIM, [0, 0.8, 0]);
    });
    window(-0.95, 0.45, 0.76, true);
    window(0.95, 0.45, 0.76, false);
    for (const [x, lit] of [[-0.95, false], [-0.42, true], [0.42, true], [0.95, true]] as const) window(x, 1.27, 0.76, lit);
    // 왼쪽 탑과 오른쪽 부속채
    k.tube(0.46, 0.5, 2.6, '#8d6697', [-1.55, 1.3, 0.35], { sides: 8, turn: [0, Math.PI / 8, 0] }).tube(0.54, 0.54, 0.1, TRIM, [-1.55, 2.6, 0.35], { sides: 8, turn: [0, Math.PI / 8, 0] });
    k.lathe([[0.66, 0], [0.42, 0.42], [0.2, 1], [0, 1.35]], ROOF, [-1.55, 2.62, 0.35], { sides: 8, turn: [0, Math.PI / 8, 0] }).ball(0.07, BRASS, [-1.55, 3.98, 0.35], { finish: 'metal' });
    window(-1.55, 0.6, 0.82, false, 0, 0.2);
    window(-1.55, 1.35, 0.8, true, 0, 0.2);
    window(-1.55, 2.12, 0.78, true, 0, 0.2);
    k.box([0.95, 1.25, 1.1], '#8d6697', [1.75, 0.62, 0.1], { r: 0.02 });
    roof(1.75, 1.27, 0.1, 0.95, 1.1, 0.75);
    window(1.75, 0.66, 0.66, true);
    // 시계탑
    k.box([0.86, 1.35, 0.86], '#8d6697', [0.05, 2.7, 0], { r: 0.02 });
    roof(0.05, 3.38, 0, 0.9, 0.9, 1.15);
    k.tube(0.33, 0.33, 0.06, BRASS, [0.05, 2.92, 0.44], { turn: [Math.PI / 2, 0, 0], finish: 'metal', sides: 32 }).tube(0.28, 0.28, 0.07, '#fff0c4', [0.05, 2.92, 0.445], { turn: [Math.PI / 2, 0, 0], finish: 'glow', sides: 32 });
    for (let i = 0; i < 12; i++) k.box([0.016, 0.045, 0.02], '#3a2233', [0.05 + Math.sin(i * 0.5236) * 0.235, 2.92 + Math.cos(i * 0.5236) * 0.235, 0.485], { turn: [0, 0, -i * 0.5236] });
    // 현관
    k.box([0.62, 0.95, 0.12], TRIM, [0, 0.47, 0.78]).box([0.46, 0.8, 0.14], '#a5403c', [0, 0.4, 0.79]).ball(0.032, BRASS, [0.15, 0.4, 0.87], { finish: 'metal' });
    k.box([0.95, 0.09, 0.5], TRIM, [0, 1.0, 0.98]);
    for (const x of [-0.4, 0.4]) k.tube(0.045, 0.05, 0.98, TRIM, [x, 0.49, 1.16]);
    // 굴뚝
    for (const [x, h] of [[-0.75, 0.55], [0.95, 0.42]]) k.box([0.22, h, 0.24], '#a5524a', [x, 2.45 + h / 2, -0.3]).box([0.28, 0.07, 0.3], TRIM, [x, 2.46 + h, -0.3]);
    // 매달린 땅
    k.lathe([[0, -0.02], [2.5, -0.02], [2.75, -0.12], [2.5, -0.35], [1.7, -0.75], [1.1, -1.5], [0, -1.9]], '#54405a', [0, 0, 0], { sides: 11, scale: [1.12, 1, 0.75] });
    k.tube(2.62, 2.66, 0.12, '#5f9070', [0, -0.05, 0], { sides: 22, scale: [1.12, 1, 0.75] });
    const rnd = seeded(4);
    for (let i = 0; i < 16; i++) {
      const a = rnd() * 6.28;
      const x = Math.cos(a) * 2.45;
      const z = Math.sin(a) * 1.6;
      if (z > 0.6 && Math.abs(x) < 0.8) continue;
      const s = 0.13 + rnd() * 0.13;
      k.ball(s, i % 3 ? '#4c8566' : '#77a870', [x, s * 0.7, z]);
    }
    this.house.add(k.build());
    for (const [x, y, z] of [[-0.42, 1.3, 1], [0.42, 1.3, 1], [0.95, 1.3, 1], [-0.95, 0.5, 1], [1.75, 0.7, 0.95], [-1.55, 1.7, 1.1]]) {
      const g = halo('#ffb84d', 1.3, 0.35);
      g.position.set(x, y, z);
      this.house.add(g);
    }
    const face = halo('#ffe5a0', 1.7, 0.5);
    face.position.set(0.05, 2.92, 0.7);
    this.house.add(face);
    const h = new Kit();
    h.box([0.028, 0.2, 0.02], '#3a2233', [0, 0.08, 0]).box([0.036, 0.13, 0.02], '#3a2233', [0.05, 0.03, 0.002], { turn: [0, 0, -1.1] });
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
    k.lathe([[0.85, 0], [0.62, -0.35], [0.24, -0.75], [0, -0.9]], '#54405a', [0, -0.27, 0], { sides: 7 });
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
