import * as THREE from 'three';
import { paint, seeded } from './kit';

export function backdrop(top: string, bottom: string, stars = 0): THREE.Texture {
  return paint(
    stars ? 512 : 64,
    (c, s) => {
      const h = c.canvas.height;
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, top);
      g.addColorStop(1, bottom);
      c.fillStyle = g;
      c.fillRect(0, 0, s, h);
      const rnd = seeded(21);
      for (let i = 0; i < stars; i++) {
        const r = rnd() ** 4 * 1.9 + 0.5;
        c.fillStyle = `rgba(255,${235 + rnd() * 20},${200 + rnd() * 55},${0.25 + rnd() * 0.65})`;
        c.beginPath();
        c.arc(rnd() * s, rnd() ** 1.3 * h, r, 0, 7);
        c.fill();
      }
    },
    stars ? 1024 : 256,
  );
}

/** 그림자를 드리우는 큰 빛 하나와 은은한 주변 빛 */
export function addLights(scene: THREE.Scene, opts: { key: string; power: number; ambient: number; from: [number, number, number]; reach: number; sky?: string; ground?: string }): THREE.DirectionalLight {
  const key = new THREE.DirectionalLight(opts.key, opts.power);
  key.position.set(...opts.from);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -opts.reach, right: opts.reach, top: opts.reach, bottom: -opts.reach, near: 0.5, far: 60 });
  scene.add(key, key.target, new THREE.HemisphereLight(opts.sky ?? '#8f9bff', opts.ground ?? '#5a2f3a', opts.ambient));
  return key;
}

/** 공기 중에 떠다니는 반짝이는 먼지 */
export function addDust(scene: THREE.Scene, count: number, box: [number, number, number], color = '#ffdf9e', size = 0.035): (time: number) => void {
  const rnd = seeded(count);
  const base = Array.from({ length: count }, () => [(rnd() - 0.5) * box[0], rnd() * box[1], (rnd() - 0.5) * box[2], rnd() * 6.28]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const points = new THREE.Points(g, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false }));
  points.frustumCulled = false;
  scene.add(points);
  return (time) => {
    const p = g.attributes.position as THREE.BufferAttribute;
    base.forEach(([x, y, z, o], i) => p.setXYZ(i, x + Math.sin(time * 0.3 + o) * 0.4, (y + time * 0.08) % box[1], z + Math.cos(time * 0.25 + o) * 0.4));
    p.needsUpdate = true;
  };
}

export function label(text: string): THREE.Sprite {
  const map = paint(
    256,
    (c) => {
      c.font = "700 34px 'Gowun Batang', serif";
      const w = Math.min(248, c.measureText(text).width + 34);
      c.fillStyle = '#fff3d6';
      c.strokeStyle = '#3a2233';
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(128 - w / 2, 8, w, 48, 14);
      c.fill();
      c.stroke();
      c.fillStyle = '#2b1a2c';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, 128, 33);
    },
    64,
  );
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, toneMapped: false }));
  sprite.scale.set(2.5, 0.625, 1);
  sprite.renderOrder = 5;
  return sprite;
}

export function svgTexture(body: string, color: string, stroke = 3): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const image = new Image();
  image.onload = () => {
    canvas.getContext('2d')!.drawImage(image, 0, 0, 256, 256);
    texture.needsUpdate = true;
  };
  image.src = `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="256" height="256" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"><style>.f{fill:${color};stroke:none}</style>${body}</svg>`,
  )}`;
  return texture;
}
