import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { damp, dispose } from './kit';

export interface Framing {
  /** 화면에 모두 들어와야 하는 점들 */
  points: THREE.Vector3[];
  target: THREE.Vector3;
  /** 내려다보는 각도와 좌우 각도(라디안) */
  pitch: number;
  yaw: number;
  fov: number;
}

export interface Play {
  readonly scene: THREE.Scene;
  framing(): Framing;
  update(time: number, dt: number, stage: Stage): void;
  /** 화면을 눌렀을 때. 처리했으면 true */
  tap?(ray: THREE.Raycaster): boolean;
  effect?(kind: string): void;
}

const Y = new THREE.Vector3(0, 1, 0);
const MOST_PIXELS = 6_000_000;

/**
 * 화면 전체를 덮는 캔버스 하나. DOM의 .viewport 자리에 장면의 초점을 맞추고,
 * 나머지 화면은 같은 장면이 자연스럽게 이어져 배경이 된다.
 */
export class Stage {
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  play: Play | null = null;
  private renderer: THREE.WebGLRenderer;
  private odd = false;
  private environment: THREE.Texture;
  private frame = document.documentElement as HTMLElement;
  private raycaster = new THREE.Raycaster();
  private clock = { last: performance.now(), time: 0 };
  private ratio = Math.min(devicePixelRatio || 1, 2);
  private slow = 0;
  private distance = 0;
  private angle = { pitch: 0, yaw: 0, fov: 30 };
  private shake = 0;
  private center = new THREE.Vector3();
  private snap = true;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.resize();
    addEventListener('resize', () => this.resize());
    this.renderer.setAnimationLoop(() => this.draw());
  }

  show(play: Play | null): void {
    if (play === this.play) return;
    this.play = play;
    this.odd = false;
    this.snap = true;
    this.shake = 0;
    if (play) {
      play.scene.environment = this.environment;
      play.scene.environmentIntensity ||= 0.4;
    }
  }

  /** 다시 쓰지 않을 장면의 자원을 돌려준다. */
  retire(play: Play): void {
    dispose(play.scene);
  }

  /** 초점을 맞출 DOM 요소 */
  focus(el: HTMLElement | null): void {
    this.frame = el ?? document.documentElement;
  }

  rumble(amount: number): void {
    this.shake = Math.max(this.shake, amount);
  }

  tap(x: number, y: number): boolean {
    if (!this.play?.tap) return false;
    this.raycaster.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), this.camera);
    return this.play.tap(this.raycaster);
  }

  /** DOM 요소가 z=0 평면에서 차지하는 자리. 정면을 보는 장면에서 모형을 버튼에 맞출 때 쓴다. */
  worldRect(el: Element): { x: number; y: number; w: number; h: number } {
    const r = el.getBoundingClientRect();
    const at = (x: number, y: number) => {
      const p = new THREE.Vector3((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(this.camera);
      const dir = p.sub(this.camera.position);
      return this.camera.position.clone().addScaledVector(dir, -this.camera.position.z / dir.z);
    };
    const a = at(r.left, r.top);
    const b = at(r.right, r.bottom);
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: b.x - a.x, h: a.y - b.y };
  }

  private resize(): void {
    // 큰 모니터에서도 한 번에 그리는 점이 너무 많아지지 않게 한다. 폰은 이 한도에 닿지 않는다.
    this.renderer.setPixelRatio(Math.min(this.ratio, Math.max(1, Math.sqrt(MOST_PIXELS / (innerWidth * innerHeight)))));
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.snap = true;
  }

  private draw(): void {
    const now = performance.now();
    const raw = (now - this.clock.last) / 1000;
    this.clock.last = now;
    if (!this.play || document.hidden) return;
    const dt = Math.min(raw, 0.05);
    this.clock.time += dt;
    this.adapt(raw);
    this.aim(dt);
    this.play.update(this.clock.time, dt, this);
    // 그림자는 두 번에 한 번만 다시 그린다.
    this.odd = !this.odd;
    this.renderer.shadowMap.needsUpdate = this.odd;
    this.renderer.render(this.play.scene, this.camera);
  }

  /** 느린 폰에서는 해상도를 낮춰 움직임을 지킨다. */
  private adapt(raw: number): void {
    this.slow = damp(this.slow, raw > 0.034 && raw < 0.4 ? 1 : 0, 0.6, Math.min(raw, 0.1));
    if (this.slow > 0.75 && this.ratio > 1) {
      this.ratio = Math.max(1, this.ratio - 0.35);
      this.slow = 0;
      this.resize();
    }
  }

  private aim(dt: number): void {
    const { points, target, ...goal } = this.play!.framing();
    // 가까이 들여다볼 때 각도도 부드럽게 바뀐다.
    for (const k of ['pitch', 'yaw', 'fov'] as const) this.angle[k] = this.snap ? goal[k] : damp(this.angle[k], goal[k], 5, dt);
    const { pitch, yaw, fov } = this.angle;
    const box = this.frame.isConnected ? this.frame.getBoundingClientRect() : document.documentElement.getBoundingClientRect();
    const w = Math.max(40, box.width);
    const h = Math.max(40, box.height);
    const camera = this.camera;
    const back = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const right = new THREE.Vector3().crossVectors(Y, back).normalize();
    const up = new THREE.Vector3().crossVectors(back, right);
    const ty = Math.tan((fov * Math.PI) / 360);
    const tx = (ty * w) / h;
    let need = 0;
    for (const p of points) {
      const v = p.clone().sub(target);
      need = Math.max(need, v.dot(back) + Math.abs(v.dot(right)) / tx, v.dot(back) + Math.abs(v.dot(up)) / ty);
    }
    if (this.snap) {
      this.distance = need;
      this.center.copy(target);
      this.snap = false;
    } else {
      this.distance = damp(this.distance, need, 4, dt);
      this.center.lerp(target, 1 - Math.exp(-5.5 * dt));
    }
    camera.fov = fov;
    camera.aspect = w / h;
    camera.position.copy(this.center).addScaledVector(back, this.distance);
    camera.lookAt(this.center);
    if (this.shake > 0.002) {
      camera.position.x += (Math.random() - 0.5) * this.shake;
      camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake *= Math.exp(-7 * dt);
    }
    camera.setViewOffset(w, h, -box.left, -box.top, innerWidth, innerHeight);
    camera.updateMatrixWorld();
  }
}
