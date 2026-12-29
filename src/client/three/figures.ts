import * as THREE from 'three';
import { halo, Kit } from './kit';

/** 태엽 인형처럼 움직이는 말. 키는 약 1.35, 앞은 +z. */
export interface Figure {
  root: THREE.Group;
  /** stride: 걷는 정도 0~1 */
  animate(time: number, stride: number): void;
}

const SKIN = '#f2c7a0';
const INK = '#241c2b';
const BRASS = '#dca746';

function face(k: Kit, y: number, z: number): void {
  for (const x of [-0.105, 0.105]) {
    k.ball(0.042, INK, [x, y, z], { scale: [0.85, 1.25, 0.5] });
    k.ball(0.013, '#ffffff', [x + 0.014, y + 0.02, z + 0.02], { finish: 'glow' });
    k.ball(0.045, '#e88f7c', [x * 1.75, y - 0.085, z - 0.045], { scale: [1.15, 0.7, 0.35] });
  }
}

function limb(build: (k: Kit) => void, at: [number, number, number]): THREE.Group {
  const k = new Kit();
  build(k);
  const g = k.build();
  g.position.set(...at);
  return g;
}

function lantern(): THREE.Group {
  const k = new Kit();
  k.ring(0.05, 0.009, BRASS, [0, -0.03, 0], { finish: 'metal' });
  k.lathe([[0.02, 0], [0.09, -0.05], [0.08, -0.06]], BRASS, [0, -0.06, 0], { finish: 'metal', sides: 8 });
  k.tube(0.055, 0.055, 0.12, '#ffd782', [0, -0.18, 0], { finish: 'glow', sides: 8 });
  for (let i = 0; i < 4; i++) k.tube(0.007, 0.007, 0.13, BRASS, [Math.cos(i * 1.57 + 0.78) * 0.068, -0.18, Math.sin(i * 1.57 + 0.78) * 0.068], { finish: 'metal', sides: 5 });
  k.tube(0.09, 0.09, 0.025, BRASS, [0, -0.25, 0], { finish: 'metal', sides: 8 });
  const g = k.build(false);
  const light = halo('#ffc765', 0.95, 0.6);
  light.position.y = -0.18;
  g.add(light);
  return g;
}

interface Rig {
  body: THREE.Group;
  head: THREE.Group;
  arms: [THREE.Group, THREE.Group];
  legs: [THREE.Group, THREE.Group];
  key?: THREE.Group;
  lamp: THREE.Group;
}

function assemble({ body, head, arms, legs, key, lamp }: Rig): Figure {
  const root = new THREE.Group();
  const upper = new THREE.Group();
  upper.add(body, head, ...arms);
  if (key) upper.add(key);
  root.add(upper, ...legs);
  arms[1].add(lamp);
  return {
    root,
    animate(time, stride) {
      const step = time * 11;
      const swing = Math.sin(step) * stride;
      legs[0].rotation.x = swing * 0.75;
      legs[1].rotation.x = -swing * 0.75;
      arms[0].rotation.x = -swing * 0.8;
      // 등불 든 팔은 늘 앞으로 들고 있다.
      arms[1].rotation.x = -1.15 + swing * 0.18 + Math.sin(time * 1.8) * 0.03;
      lamp.rotation.x = 1.15 - swing * 0.3 + Math.sin(time * 2.3) * 0.08;
      upper.position.y = Math.abs(Math.cos(step)) * 0.055 * stride + Math.sin(time * 2.2) * 0.009 * (1 - stride);
      upper.rotation.z = Math.sin(step) * 0.055 * stride;
      upper.rotation.x = 0.07 * stride;
      head.rotation.y = Math.sin(time * 0.7) * 0.16 * (1 - stride);
      head.rotation.z = Math.sin(time * 1.1) * 0.035;
      // 태엽은 움직일 때 빠르게 풀린다.
      if (key) key.rotation.z = -(time * 0.7 + (stride > 0.02 ? step * 0.35 : 0));
    },
  };
}

/** 태엽장이 도로시: 곱슬 붉은 머리, 놋쇠 고글, 등에 꽂힌 태엽 */
export function dorothy(): Figure {
  const COAT = '#d9893a';
  const body = new Kit();
  body
    .lathe([[0, 0.24], [0.31, 0.24], [0.33, 0.28], [0.25, 0.46], [0.18, 0.64], [0.15, 0.72], [0, 0.74]], COAT, [0, 0, 0])
    .ring(0.322, 0.022, '#fff0cf', [0, 0.275, 0], { turn: [Math.PI / 2, 0, 0] })
    .lathe([[0, 0.5], [0.232, 0.47], [0.215, 0.53], [0, 0.54]], '#5d3525', [0, 0, 0])
    .box([0.09, 0.08, 0.03], BRASS, [0, 0.5, 0.225], { finish: 'metal' })
    .box([0.13, 0.13, 0.07], '#7b4a2e', [-0.21, 0.42, 0.13], { turn: [0, -0.8, 0] })
    .ring(0.135, 0.04, '#3f8f8b', [0, 0.72, 0], { turn: [Math.PI / 2, 0, 0] })
    .slab([[0, 0], [0.1, -0.2], [-0.04, -0.22]], 0.025, '#3f8f8b', [0.08, 0.7, 0.16], { turn: [-0.15, 0, 0.2] })
    .ball(0.02, BRASS, [0, 0.62, 0.187], { finish: 'metal' })
    .ball(0.02, BRASS, [0, 0.4, 0.27], { finish: 'metal' });

  const head = new Kit();
  head.ball(0.285, SKIN, [0, 0.2, 0], { scale: [1, 0.96, 0.95] }).ball(0.032, '#e9a988', [0, 0.155, 0.272]);
  face(head, 0.2, 0.255);
  head.wire([[-0.045, 0.085, 0.258], [0, 0.068, 0.267], [0.045, 0.085, 0.258]], 0.0095, '#a3493f');
  const curls: [number, number, number, number][] = [];
  for (let i = 0; i < 15; i++) {
    const a = Math.PI * 0.94 + (i / 14) * Math.PI * 1.12;
    curls.push([Math.cos(a) * 0.29, 0.2 + Math.sin(i * 2.1) * 0.05, Math.sin(a) * 0.27, 0.115]);
    curls.push([Math.cos(a) * 0.29, 0.03 + Math.sin(i * 1.7) * 0.04, Math.sin(a) * 0.28, 0.11]);
  }
  for (let i = 0; i < 12; i++) curls.push([Math.cos(i * 0.524) * 0.19, 0.42 + Math.sin(i * 3) * 0.02, Math.sin(i * 0.524) * 0.18 - 0.02, 0.12]);
  for (const x of [-0.17, -0.06, 0.06, 0.17]) curls.push([x, 0.41 - Math.abs(x) * 0.3, 0.2, 0.08]);
  curls.push([0, 0.48, -0.02, 0.13]);
  for (const [x, y, z, r] of curls) head.ball(r, '#b8462c', [x, y, z]);
  head.ring(0.293, 0.024, '#4b2b20', [0, 0.36, 0.015], { turn: [Math.PI / 2 - 0.16, 0, 0] });
  for (const x of [-0.095, 0.095])
    head
      .tube(0.083, 0.09, 0.07, BRASS, [x, 0.4, 0.27], { turn: [Math.PI / 2 - 0.35, 0, 0], finish: 'metal' })
      .tube(0.064, 0.064, 0.02, '#79d8d2', [x, 0.413, 0.307], { turn: [Math.PI / 2 - 0.35, 0, 0], finish: 'glow' });

  const arm = (side: number) =>
    limb((k) => k.wire([[0, 0, 0], [side * 0.05, -0.1, 0], [side * 0.035, -0.21, 0]], 0.058, COAT).tube(0.066, 0.07, 0.05, '#fff0cf', [side * 0.034, -0.215, 0]).ball(0.058, '#7b4a2e', [side * 0.032, -0.275, 0]), [side * 0.17, 0.66, 0]);
  const leg = (x: number) =>
    limb((k) => k.tube(0.05, 0.05, 0.17, '#f3e6cd', [0, -0.08, 0]).tube(0.057, 0.064, 0.09, '#5d3525', [0, -0.18, 0]).ball(0.075, '#5d3525', [0, -0.215, 0.03], { scale: [0.9, 0.62, 1.35] }), [x, 0.26, 0]);

  const key = new Kit();
  key.tube(0.025, 0.025, 0.2, BRASS, [0, 0, 0.05], { turn: [Math.PI / 2, 0, 0], finish: 'metal' });
  for (const x of [-0.085, 0.085]) key.ring(0.07, 0.024, BRASS, [x, 0, -0.06], { finish: 'metal' });
  key.ball(0.036, BRASS, [0, 0, -0.06], { finish: 'metal' });
  const keyGroup = key.build();
  keyGroup.position.set(0, 0.55, -0.31);

  const headGroup = head.build();
  headGroup.position.y = 0.72;
  const lamp = lantern();
  lamp.position.set(0.032, -0.3, 0.01);
  return assemble({ body: body.build(), head: headGroup, arms: [arm(-1), arm(1)], legs: [leg(-0.09), leg(0.09)], key: keyGroup, lamp });
}

/** 등대지기 바르톨로: 둥근 몸집, 흰 수염, 등대 불빛이 달린 모자 */
export function bartholo(): Figure {
  const COAT = '#2f6673';
  const body = new Kit();
  body
    .lathe([[0, 0.2], [0.3, 0.2], [0.355, 0.3], [0.35, 0.44], [0.26, 0.64], [0.17, 0.74], [0, 0.76]], COAT, [0, 0, 0])
    .ring(0.338, 0.022, '#e9d6a4', [0, 0.26, 0], { turn: [Math.PI / 2, 0, 0] })
    .wire([[0, 0.24, 0.325], [0, 0.4, 0.362], [0, 0.58, 0.3], [0, 0.7, 0.2]], 0.011, '#1f4752')
    .ring(0.17, 0.052, '#e4d4b2', [0, 0.73, 0], { turn: [Math.PI / 2, 0, 0] });
  for (const y of [0.32, 0.44, 0.56]) for (const x of [-0.085, 0.085]) body.ball(0.026, BRASS, [x, y, 0.352 - Math.max(0, y - 0.4) * 0.36], { finish: 'metal' });
  body.wire([[0.12, 0.33, 0.34], [0.2, 0.28, 0.32], [0.27, 0.36, 0.25]], 0.008, BRASS, { finish: 'metal' });

  const head = new Kit();
  head.ball(0.265, SKIN, [0, 0.19, 0]).ball(0.052, '#e39c81', [0, 0.17, 0.262], { scale: [1.15, 0.9, 1] });
  face(head, 0.235, 0.238);
  const beard = '#f0ecee';
  for (const [x, y, z, r] of [[0, -0.03, 0.17, 0.15], [-0.13, 0.03, 0.14, 0.125], [0.13, 0.03, 0.14, 0.125], [-0.22, 0.1, 0.05, 0.09], [0.22, 0.1, 0.05, 0.09], [0, -0.14, 0.18, 0.1], [-0.08, -0.1, 0.18, 0.1], [0.08, -0.1, 0.18, 0.1], [0, -0.21, 0.18, 0.06]])
    head.ball(r, beard, [x, y, z]);
  head.ball(0.07, '#ffffff', [-0.06, 0.105, 0.267], { scale: [1.2, 0.55, 0.6], turn: [0, 0, 0.3] }).ball(0.07, '#ffffff', [0.06, 0.105, 0.267], { scale: [1.2, 0.55, 0.6], turn: [0, 0, -0.3] });
  for (const x of [-0.105, 0.105]) head.ball(0.05, beard, [x, 0.31, 0.226], { scale: [1.2, 0.42, 0.5], turn: [0, 0, x > 0 ? -0.18 : 0.18] });
  head
    .lathe([[0.27, 0], [0.285, 0.05], [0.28, 0.07], [0.33, 0.17], [0.27, 0.23], [0, 0.26]], '#25405f', [0, 0.33, -0.015])
    .ring(0.284, 0.026, BRASS, [0, 0.365, -0.015], { turn: [Math.PI / 2, 0, 0], finish: 'metal' })
    .slab(new THREE.Shape().absarc(0, 0, 0.235, Math.PI, 0, true) as THREE.Shape, 0.03, '#17283c', [0, 0.35, 0.15], { turn: [-Math.PI / 2 + 0.25, 0, 0], scale: [1, -1, 1] })
    .tube(0.06, 0.07, 0.09, BRASS, [0, 0.47, 0.285], { turn: [Math.PI / 2 - 0.2, 0, 0], finish: 'metal' })
    .tube(0.052, 0.052, 0.02, '#fff0b8', [0, 0.48, 0.337], { turn: [Math.PI / 2 - 0.2, 0, 0], finish: 'glow' });

  const arm = (side: number) =>
    limb((k) => k.wire([[0, 0, 0], [side * 0.09, -0.1, 0.01], [side * 0.08, -0.24, 0.02]], 0.076, COAT).tube(0.083, 0.086, 0.055, '#e9d6a4', [side * 0.08, -0.235, 0.02]).ball(0.07, SKIN, [side * 0.08, -0.3, 0.02]), [side * 0.22, 0.64, 0]);
  const leg = (x: number) =>
    limb((k) => k.tube(0.075, 0.075, 0.14, '#273348', [0, -0.05, 0]).tube(0.09, 0.085, 0.12, '#e0b24a', [0, -0.13, 0]).ball(0.095, '#e0b24a', [0, -0.18, 0.04], { scale: [0.9, 0.62, 1.35] }), [x, 0.24, 0]);

  const headGroup = head.build();
  headGroup.position.y = 0.75;
  const glow = halo('#fff0b8', 0.6, 0.55);
  glow.position.set(0, 0.48, 0.36);
  headGroup.add(glow);
  const lamp = lantern();
  lamp.position.set(0.08, -0.33, 0.02);
  return assemble({ body: body.build(), head: headGroup, arms: [arm(-1), arm(1)], legs: [leg(-0.12), leg(0.12)], lamp });
}

export const hero = (seat: number): Figure => (seat === 0 ? dorothy() : bartholo());

/** 자정의 집주인: 얼굴 대신 어둠이 있고, 가슴에 자정을 가리키는 시계를 달았다. 키 약 2.4 */
export function landlord(): Figure {
  const COAT = '#1c1830';
  const EDGE = '#3a3160';
  const k = new Kit();
  // 바닥에 닿지 않고 갈라지는 외투 자락
  k.lathe([[0, 0.3], [0.4, 0.22], [0.46, 0.2], [0.4, 0.5], [0.27, 1.0], [0.25, 1.35], [0.33, 1.62], [0.2, 1.76], [0, 1.8]], COAT, [0, 0, 0], { sides: 14 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    k.lathe([[0.13, 0], [0.09, -0.16], [0, -0.32 - (i % 3) * 0.07]], COAT, [Math.cos(a) * 0.33, 0.28, Math.sin(a) * 0.33], { sides: 6 });
  }
  k.wire([[0, 0.24, 0.45], [0, 0.6, 0.38], [0, 1.0, 0.275], [0, 1.4, 0.26]], 0.014, EDGE);
  k.slab([[-0.02, 0], [-0.32, 0.12], [-0.3, 0.42], [-0.1, 0.3]], 0.05, EDGE, [-0.02, 1.45, 0.17], { turn: [-0.25, -0.35, 0] });
  k.slab([[0.02, 0], [0.32, 0.12], [0.3, 0.42], [0.1, 0.3]], 0.05, EDGE, [0.02, 1.45, 0.17], { turn: [-0.25, 0.35, 0] });
  k.tube(0.16, 0.16, 0.05, BRASS, [0, 1.22, 0.27], { turn: [Math.PI / 2, 0, 0], finish: 'metal', sides: 28 });
  k.tube(0.132, 0.132, 0.055, '#ffe6a0', [0, 1.22, 0.275], { turn: [Math.PI / 2, 0, 0], finish: 'glow', sides: 28 });
  k.box([0.022, 0.1, 0.02], INK, [-0.006, 1.265, 0.31]).box([0.015, 0.12, 0.02], INK, [0.008, 1.275, 0.312]);
  for (let i = 0; i < 12; i++) k.box([0.01, 0.022, 0.01], INK, [Math.sin(i * 0.5236) * 0.11, 1.22 + Math.cos(i * 0.5236) * 0.11, 0.306], { turn: [0, 0, -i * 0.5236] });
  const body = k.build();

  const h = new Kit();
  h.ball(0.2, '#07060d', [0, 0.12, 0], { scale: [0.9, 1.15, 0.9] });
  h.lathe([[0.36, 0], [0.37, 0.03], [0.22, 0.045], [0.2, 0.2], [0.23, 0.52], [0, 0.53]], '#16122a', [0, 0.25, 0]);
  h.lathe([[0.212, 0], [0.206, 0.08]], '#9c2f35', [0, 0.3, 0]);
  for (const x of [-0.07, 0.07]) h.ball(0.03, '#ff5a3c', [x, 0.13, 0.165], { scale: [1.35, 0.7, 0.6], turn: [0, 0, x > 0 ? 0.3 : -0.3], finish: 'glow' });
  const head = h.build();
  head.position.y = 1.76;
  const eyes = halo('#ff4a2e', 0.75, 0.55);
  eyes.position.set(0, 0.13, 0.25);
  head.add(eyes);
  const chest = halo('#ffce6a', 1.0, 0.45);
  chest.position.set(0, 1.22, 0.36);
  body.add(chest);

  const arm = (side: number) => {
    const g = limb((a) => {
      a.wire([[0, 0, 0], [side * 0.2, -0.32, 0.05], [side * 0.16, -0.72, 0.22]], 0.075, COAT);
      a.lathe([[0.075, 0], [0.12, -0.13]], EDGE, [side * 0.16, -0.68, 0.21], { turn: [-0.4, 0, 0], sides: 10 });
      for (let f = -1.5; f <= 1.5; f++) a.wire([[side * 0.16, -0.76, 0.24], [side * 0.16 + f * 0.045, -0.92, 0.32], [side * 0.16 + f * 0.05, -1.06, 0.29]], 0.017, '#cfc6de');
    }, [side * 0.27, 1.58, 0.02]);
    return g;
  };
  const arms = [arm(-1), arm(1)];
  const root = new THREE.Group();
  const float = new THREE.Group();
  float.add(body, head, ...arms);
  root.add(float);
  return {
    root,
    animate(time, stride) {
      float.position.y = 0.18 + Math.sin(time * 1.3) * 0.07;
      float.rotation.z = Math.sin(time * 0.8) * 0.035;
      float.rotation.x = 0.1 + stride * 0.3;
      head.rotation.y = Math.sin(time * 0.55) * 0.22;
      head.rotation.z = Math.sin(time * 0.43) * 0.12;
      arms[0].rotation.x = -0.25 - stride * 1.1 + Math.sin(time * 1.1) * 0.12;
      arms[1].rotation.x = -0.25 - stride * 1.1 + Math.sin(time * 1.1 + 1.6) * 0.12;
      arms[0].rotation.z = -0.08 - Math.sin(time * 0.9) * 0.05;
      arms[1].rotation.z = 0.08 + Math.sin(time * 0.9) * 0.05;
    },
  };
}
