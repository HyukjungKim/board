import { seeded } from './kit';

/** 액자와 접시에 들어가는 그림. 모두 붓질하듯 겹겹이 칠한다. */
type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

const wash = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, stops: string[]) => {
  const g = c.createLinearGradient(0, y, 0, y + h);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
};
const shape = (c: CanvasRenderingContext2D, fill: string | CanvasGradient, points: number[][]) => {
  c.fillStyle = fill;
  c.beginPath();
  points.forEach(([x, y, cx, cy], i) => (i === 0 ? c.moveTo(x, y) : cx === undefined ? c.lineTo(x, y) : c.quadraticCurveTo(cx, cy, x, y)));
  c.closePath();
  c.fill();
};
/** 주어진 띠 안에 붓 자국을 흩뿌린다. */
const strokes = (c: CanvasRenderingContext2D, rnd: () => number, n: number, [x, y, w, h]: number[], colors: string[], length: number, tilt = 0, width = 3) => {
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const [px, py, l] = [x + rnd() * w, y + rnd() * h, length * (0.5 + rnd())];
    c.globalAlpha = 0.25 + rnd() * 0.45;
    c.strokeStyle = colors[Math.floor(rnd() * colors.length)];
    c.lineWidth = width * (0.5 + rnd());
    c.beginPath();
    c.moveTo(px, py);
    c.quadraticCurveTo(px + l / 2, py - l * 0.12 + tilt * l * 0.5, px + l, py + tilt * l);
    c.stroke();
  }
  c.globalAlpha = 1;
};
const puff = (c: CanvasRenderingContext2D, x: number, y: number, r: number, light: string, dark: string) => {
  for (const [dx, dy, s, color] of [[-1.1, 0.25, 0.7, dark], [0.1, 0.3, 1, dark], [1.2, 0.3, 0.7, dark], [-0.8, 0, 0.66, light], [0, -0.3, 0.9, light], [0.9, 0.05, 0.66, light]] as [number, number, number, string][]) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x + dx * r, y + dy * r, r * s, r * s * 0.72, 0, 0, 7);
    c.fill();
  }
};
/** 캔버스 천의 결과 가장자리 그늘 */
const varnish: Draw = (c, w, h) => {
  c.globalAlpha = 0.05;
  c.fillStyle = '#000';
  for (let x = 0; x < w; x += 4) c.fillRect(x, 0, 1.4, h);
  c.fillStyle = '#fff';
  for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1.4);
  c.globalAlpha = 1;
  const g = c.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, w * 0.72);
  g.addColorStop(0, 'rgba(40,20,10,0)');
  g.addColorStop(1, 'rgba(40,18,8,.42)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
};

export const ship = (sail: 'red' | 'blue', water: 'sea' | 'river'): Draw => (c, w, h) => {
  const rnd = seeded(5);
  const line = h * (water === 'sea' ? 0.6 : 0.5);
  wash(c, 0, 0, w, line, ['#7fb6d6', '#bfdde0', '#fbe6bf']);
  strokes(c, rnd, 150, [0, 0, w, line], ['#a7d0e2', '#ffffff', '#ffeccb', '#6fa8cc'], 60);
  puff(c, w * 0.18, h * 0.17, h * 0.085, '#ffffff', '#dcd3dc');
  puff(c, w * 0.85, h * 0.12, h * 0.065, '#fffaf0', '#d6d3e2');
  if (water === 'sea') {
    wash(c, 0, line, w, h - line, ['#3f86a6', '#1f5f86', '#123f63']);
    strokes(c, rnd, 200, [-20, line, w, h - line], ['#5fa8c0', '#8fd0d8', '#174f76', '#0f3a5c'], 46, 0, 4);
    // 큰 파도와 흰 물마루
    for (let row = 0; row < 4; row++) {
      const y = line + (h - line) * (0.16 + row * 0.24);
      const size = 26 + row * 12;
      for (let x = -size * (row % 2 ? 0.5 : 0.1); x < w; x += size * 2) {
        shape(c, ['#2f7698', '#286a90', '#1d5880', '#164a70'][row], [[x, y + size * 0.6], [x + size, y - size * 0.22, x + size * 0.45, y + size * 0.42], [x + size * 2, y + size * 0.6, x + size * 1.15, y + size * 0.5], [x + size, y + size * 1.1]]);
        c.strokeStyle = '#f4fbf8';
        c.lineWidth = 3 + row;
        c.beginPath();
        c.moveTo(x + size * 0.42, y + size * 0.2);
        c.quadraticCurveTo(x + size * 0.8, y - size * 0.1, x + size * 1.06, y - size * 0.18);
        c.stroke();
      }
    }
    c.strokeStyle = '#4a4a58';
    c.lineWidth = 4;
    for (const [x, y, s] of [[0.72, 0.28, 1], [0.8, 0.34, 0.75], [0.14, 0.4, 0.7]]) {
      c.beginPath();
      c.moveTo(w * x - 15 * s, h * y - 6 * s);
      c.quadraticCurveTo(w * x - 6 * s, h * y - 12 * s, w * x, h * y);
      c.quadraticCurveTo(w * x + 6 * s, h * y - 12 * s, w * x + 15 * s, h * y - 6 * s);
      c.stroke();
    }
  } else {
    // 산과 강둑 사이를 흐르는 강
    shape(c, '#8fa9b8', [[0, line], [0, h * 0.36], [w * 0.17, h * 0.2], [w * 0.36, line]]);
    shape(c, '#7f9bae', [[w * 0.6, line], [w * 0.82, h * 0.18], [w, h * 0.36], [w, line]]);
    shape(c, '#eef4f4', [[w * 0.775, h * 0.238], [w * 0.82, h * 0.18], [w * 0.875, h * 0.238], [w * 0.82, h * 0.262]]);
    wash(c, 0, line - 8, w, h, ['#8dba6a', '#6d9f4e', '#4c7f3a']);
    strokes(c, rnd, 220, [0, line, w, h - line], ['#a5cb74', '#5b8f42', '#7fb158', '#3d6e34'], 20, -0.5, 4);
    const g = c.createLinearGradient(0, line, 0, h);
    g.addColorStop(0, '#cfe6e4');
    g.addColorStop(1, '#4f9db8');
    shape(c, g, [[w * 0.45, line - 7], [w * 0.55, line - 7], [w * 0.86, h * 0.75, w * 0.62, h * 0.6], [w * 0.8, h, w * 0.98, h * 0.88], [w * 0.1, h], [w * 0.16, h * 0.72, w * 0.02, h * 0.86], [w * 0.45, line - 7, w * 0.4, h * 0.6]]);
    strokes(c, rnd, 60, [w * 0.24, h * 0.72, w * 0.46, h * 0.27], ['#ffffff', '#a9d8de', '#3a86a4'], 44, 0, 3);
    for (const [x, y, s] of [[0.07, 0.6, 1.1], [0.2, 0.55, 0.75], [0.93, 0.62, 1.2], [0.82, 0.54, 0.7]]) {
      c.fillStyle = '#6a4428';
      c.fillRect(w * x - 5 * s, h * y - 12, 10 * s, 46 * s);
      puff(c, w * x, h * y - 28 * s, 26 * s, '#5f9a48', '#386a34');
    }
    c.strokeStyle = '#7a8a3c';
    c.lineWidth = 4;
    for (let i = 0; i < 16; i++) {
      const x = w * (i < 8 ? 0.02 + i * 0.013 : 0.86 + (i - 8) * 0.017);
      c.beginPath();
      c.moveTo(x, h);
      c.quadraticCurveTo(x + 2, h * 0.92, x + (i % 2 ? 9 : -7), h * (0.84 + (i % 3) * 0.02));
      c.stroke();
    }
  }
  // 배
  const [x, y, s] = [w * 0.48, h * 0.75, h / 384];
  c.save();
  c.translate(x, y);
  c.scale(s * 1.18, s * 1.18);
  if (water === 'sea') c.rotate(-0.06);
  const cloth = sail === 'red' ? ['#e8503f', '#b92f2a', '#ff8a6c'] : ['#3f7fd8', '#234f9c', '#7db4f2'];
  c.strokeStyle = '#4b2e1e';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(0, -20);
  c.lineTo(0, -196);
  c.moveTo(-62, -20);
  c.lineTo(-62, -140);
  c.stroke();
  const main = c.createLinearGradient(0, 0, 105, 0);
  cloth.slice(0, 2).forEach((color, i) => main.addColorStop(i, color));
  shape(c, main, [[7, -186], [104, -38, 96, -116], [7, -34, 52, -22]]);
  shape(c, cloth[1], [[-7, -176], [-54, -44, -50, -112], [-7, -38, -30, -32]]);
  shape(c, cloth[0], [[-68, -134], [-112, -40, -112, -88], [-68, -36, -90, -30]]);
  c.strokeStyle = cloth[2];
  c.lineWidth = 3;
  for (const t of [0.3, 0.52, 0.74]) {
    c.beginPath();
    c.moveTo(8, -186 + 150 * t);
    c.quadraticCurveTo(45 * t + 12, -176 + 150 * t, 8 + 92 * t ** 0.9, -184 + 148 * t);
    c.stroke();
  }
  shape(c, '#f6e7c4', [[0, -196], [30, -188, 16, -200], [0, -180, 16, -182]]);
  const hull = c.createLinearGradient(0, -20, 0, 34);
  hull.addColorStop(0, '#a2643a');
  hull.addColorStop(1, '#4a2817');
  shape(c, hull, [[-128, -26], [122, -26, 0, -6], [84, 32, 112, 20], [-88, 32, 0, 40], [-128, -26, -118, 16]]);
  c.strokeStyle = '#f0d49a';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-124, -14);
  c.quadraticCurveTo(0, 6, 114, -14);
  c.stroke();
  c.fillStyle = '#ffd97a';
  for (const px of [-70, -30, 10, 50]) {
    c.beginPath();
    c.arc(px, 12, 6, 0, 7);
    c.fill();
  }
  c.restore();
  strokes(c, rnd, 26, [w * 0.24, h * 0.815, w * 0.42, h * 0.05], ['#ffffff', '#cfeef0', cloth[2]], 44, 0, 4);
  varnish(c, w, h);
};

export const night = (moon: 'crescent' | 'full', place: 'castle' | 'lighthouse'): Draw => (c, w, h) => {
  const rnd = seeded(9);
  wash(c, 0, 0, w, h, ['#10163e', '#26326e', '#5a5590', '#c98a86']);
  // 소용돌이치는 밤하늘
  c.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const [x, y] = [rnd() * w, rnd() * h * 0.62];
    const a = Math.atan2(y - h * 0.24, x - w * 0.66) + Math.PI / 2;
    c.globalAlpha = 0.2 + rnd() * 0.35;
    c.strokeStyle = ['#4a62b0', '#7f8fd0', '#1b2558', '#a9a4d6'][i % 4];
    c.lineWidth = 2 + rnd() * 4;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16, x + Math.cos(a + 0.4) * 34, y + Math.sin(a + 0.4) * 34);
    c.stroke();
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [rnd() * w, rnd() * h * 0.5, 2 + rnd() * 4];
    c.fillStyle = '#fff3c0';
    c.beginPath();
    for (let p = 0; p < 8; p++) c.lineTo(x + Math.cos((p * Math.PI) / 4) * (p % 2 ? r * 0.45 : r * 1.6), y + Math.sin((p * Math.PI) / 4) * (p % 2 ? r * 0.45 : r * 1.6));
    c.fill();
  }
  const [mx, my, mr] = [w * 0.68, h * 0.24, w * 0.145];
  const glow = c.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 2.6);
  glow.addColorStop(0, 'rgba(255,236,160,.75)');
  glow.addColorStop(1, 'rgba(255,236,160,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, w, h * 0.7);
  c.fillStyle = '#ffeeb0';
  c.beginPath();
  if (moon === 'full') {
    c.arc(mx, my, mr, 0, 7);
    c.fill();
    c.fillStyle = 'rgba(214,176,98,.5)';
    for (const [dx, dy, s] of [[-0.35, -0.25, 0.24], [0.3, 0.1, 0.3], [-0.15, 0.45, 0.17], [0.35, -0.45, 0.13]]) {
      c.beginPath();
      c.arc(mx + dx * mr, my + dy * mr, s * mr, 0, 7);
      c.fill();
    }
  } else {
    c.arc(mx, my, mr, Math.PI * 0.32, Math.PI * 1.52);
    c.quadraticCurveTo(mx - mr * 0.75, my + mr * 0.12, mx + Math.cos(Math.PI * 0.32) * mr, my + Math.sin(Math.PI * 0.32) * mr);
    c.fill();
  }
  if (place === 'castle') {
    shape(c, '#3a3a68', [[0, h * 0.72], [w * 0.3, h * 0.55, w * 0.1, h * 0.56], [w * 0.7, h * 0.62, w * 0.5, h * 0.52], [w, h * 0.66], [w, h], [0, h]]);
    shape(c, '#24284e', [[0, h * 0.86], [w * 0.44, h * 0.7, w * 0.16, h * 0.7], [w, h * 0.88, w * 0.75, h * 0.7], [w, h], [0, h]]);
    const tower = (x: number, y: number, tw: number, th: number, roof: string) => {
      const g = c.createLinearGradient(x, 0, x + tw, 0);
      g.addColorStop(0, '#4d4470');
      g.addColorStop(1, '#8a7a9c');
      c.fillStyle = g;
      c.fillRect(x, y, tw, th);
      shape(c, roof, [[x - 7, y + 2], [x + tw / 2, y - tw * 1.25], [x + tw + 7, y + 2]]);
      c.fillStyle = '#ffd772';
      c.fillRect(x + tw * 0.38, y + th * 0.2, tw * 0.24, th * 0.1);
    };
    c.fillStyle = '#625886';
    c.fillRect(w * 0.25, h * 0.57, w * 0.42, h * 0.18);
    for (let i = 0; i < 7; i++) c.fillRect(w * (0.25 + i * 0.0645), h * 0.55, w * 0.034, h * 0.03);
    tower(w * 0.2, h * 0.46, w * 0.12, h * 0.3, '#a83a48');
    tower(w * 0.6, h * 0.49, w * 0.12, h * 0.27, '#a83a48');
    tower(w * 0.385, h * 0.4, w * 0.15, h * 0.35, '#c44c50');
    shape(c, '#2a1c30', [[w * 0.42, h * 0.75], [w * 0.42, h * 0.69], [w * 0.5, h * 0.69, w * 0.46, h * 0.63], [w * 0.5, h * 0.75]]);
    shape(c, '#c9a87e', [[w * 0.42, h * 0.75], [w * 0.5, h * 0.75], [w * 0.74, h, w * 0.4, h * 0.86], [w * 0.5, h], [w * 0.42, h * 0.75, w * 0.3, h * 0.88]]);
    strokes(c, rnd, 70, [0, h * 0.8, w, h * 0.2], ['#39406e', '#161a38', '#4a5a78'], 24, -0.4, 4);
  } else {
    wash(c, 0, h * 0.66, w, h * 0.34, ['#8a6c96', '#33427c', '#141c46']);
    strokes(c, rnd, 130, [0, h * 0.67, w, h * 0.33], ['#5a68a8', '#ffe6a8', '#1c2656', '#8b86c0'], 38, 0, 3);
    const beam = c.createLinearGradient(w * 0.36, 0, w, 0);
    beam.addColorStop(0, 'rgba(255,238,160,.85)');
    beam.addColorStop(1, 'rgba(255,238,160,0)');
    shape(c, beam, [[w * 0.36, h * 0.43], [w, h * 0.36], [w, h * 0.55]]);
    shape(c, '#2a2440', [[0, h * 0.8], [w * 0.2, h * 0.74, w * 0.08, h * 0.72], [w * 0.52, h * 0.76, w * 0.38, h * 0.7], [w * 0.66, h * 0.9, w * 0.58, h * 0.8], [0, h * 0.94]]);
    for (let i = 0; i < 6; i++) {
      const [t, b] = [i / 6, (i + 1) / 6];
      const y = (v: number) => h * (0.47 + v * 0.28);
      const half = (v: number) => w * (0.05 + v * 0.036);
      shape(c, i % 2 ? '#f4ead8' : '#d0433e', [[w * 0.33 - half(t), y(t)], [w * 0.33 + half(t), y(t)], [w * 0.33 + half(b), y(b)], [w * 0.33 - half(b), y(b)]]);
    }
    shape(c, 'rgba(24,18,52,.4)', [[w * 0.28, h * 0.47], [w * 0.31, h * 0.47], [w * 0.295, h * 0.75], [w * 0.244, h * 0.75]]);
    c.fillStyle = '#fff0a8';
    c.fillRect(w * 0.29, h * 0.405, w * 0.08, h * 0.055);
    c.fillStyle = '#2a2038';
    c.fillRect(w * 0.268, h * 0.457, w * 0.124, h * 0.016);
    shape(c, '#2a2038', [[w * 0.272, h * 0.407], [w * 0.33, h * 0.352], [w * 0.388, h * 0.407]]);
  }
  varnish(c, w, h);
};

export const plate = (animal: 'fish' | 'bird', ink: string): Draw => (c, w, h) => {
  c.fillStyle = '#f8f0dc';
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h / 2);
  c.scale(w / 512, h / 512);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const flower = (x: number, y: number, s: number) => {
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? '#e8a23a' : ink;
      c.beginPath();
      c.ellipse(x + Math.cos(i * 1.047) * 15 * s, y + Math.sin(i * 1.047) * 15 * s, 13 * s, 7 * s, i * 1.047, 0, 7);
      c.fill();
    }
    c.fillStyle = '#f7d76a';
    c.beginPath();
    c.arc(x, y, 8 * s, 0, 7);
    c.fill();
  };
  c.strokeStyle = '#4b8a62';
  c.lineWidth = 6;
  for (let i = 0; i < 10; i++) {
    c.save();
    c.rotate((i * Math.PI) / 5);
    c.beginPath();
    c.arc(0, 0, 212, -0.26, 0.26);
    c.stroke();
    c.fillStyle = '#5fa372';
    for (const t of [-0.17, 0.17]) {
      c.beginPath();
      c.ellipse(Math.cos(t) * 200, Math.sin(t) * 200, 15, 6, t + 0.8, 0, 7);
      c.fill();
    }
    flower(212, 0, 0.82);
    c.restore();
  }
  if (animal === 'fish') {
    const g = c.createLinearGradient(0, -70, 0, 80);
    g.addColorStop(0, '#f08a3c');
    g.addColorStop(1, '#f9d27a');
    shape(c, '#e2622f', [[78, 0], [150, -72, 96, -52], [132, 0, 124, -24], [150, 72, 124, 24], [78, 0, 96, 52]]);
    shape(c, '#e2622f', [[-46, -56], [42, -46, 8, -122], [24, -30]]);
    shape(c, '#e2622f', [[-20, 58], [36, 44, 26, 104], [16, 34]]);
    shape(c, g, [[-138, 4], [92, 0, -40, -118], [-138, 4, -40, 122]]);
    c.strokeStyle = '#b8481f';
    c.lineWidth = 5;
    for (let col = 0; col < 5; col++)
      for (let row = -2; row <= 2; row++) {
        if (Math.abs(row) * 18 > 62 - col * 9) continue;
        c.beginPath();
        c.arc(-44 + col * 27, row * 22 + (col % 2) * 8, 13, -1.3, 1.3);
        c.stroke();
      }
    c.beginPath();
    c.arc(-88, 0, 46, -0.9, 0.9);
    c.stroke();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(-94, -16, 14, 0, 7);
    c.fill();
    c.fillStyle = '#20202c';
    c.beginPath();
    c.arc(-96, -16, 8, 0, 7);
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 6;
    for (const [x, y, r] of [[-158, -50, 11], [-142, -86, 7], [-168, -20, 6]]) {
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.stroke();
    }
    for (const y of [116, 140]) {
      c.beginPath();
      for (let x = -110; x <= 110; x += 6) c.lineTo(x, y + Math.sin(x * 0.09) * 8);
      c.stroke();
    }
  } else {
    c.strokeStyle = '#7a4c2c';
    c.lineWidth = 11;
    c.beginPath();
    c.moveTo(-142, 96);
    c.quadraticCurveTo(0, 62, 142, 98);
    c.stroke();
    for (const [x, y, r] of [[-108, 72, -0.7], [-74, 100, 0.6], [92, 66, -0.5], [120, 110, 0.7]]) {
      c.fillStyle = '#5fa372';
      c.beginPath();
      c.ellipse(x, y, 26, 11, r, 0, 7);
      c.fill();
    }
    shape(c, '#2c5f96', [[62, 28], [148, 112, 110, 50], [96, 108], [44, 58, 74, 88]]);
    const g = c.createLinearGradient(-60, -80, 60, 80);
    g.addColorStop(0, '#5fb0e0');
    g.addColorStop(1, '#2f77b4');
    shape(c, g, [[-92, -62], [-20, -92, -70, -118], [86, 48, 78, -52], [-44, 66, 20, 96], [-92, -62, -96, 10]]);
    shape(c, '#f6b46a', [[-88, -22], [-30, 66, -84, 44], [-18, 0, 6, 50], [-88, -22, -40, -30]]);
    shape(c, '#22598c', [[-22, -40], [84, 48, 70, -34], [6, 42, 40, 66], [-22, -40, -24, 8]]);
    c.strokeStyle = '#a9d8f2';
    c.lineWidth = 5;
    for (const t of [0, 1, 2]) {
      c.beginPath();
      c.moveTo(-4 + t * 4, -14 + t * 20);
      c.quadraticCurveTo(34, -6 + t * 18, 58 - t * 6, 26 + t * 10);
      c.stroke();
    }
    shape(c, '#f0a02e', [[-90, -76], [-134, -60], [-90, -54]]);
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(-62, -72, 12, 0, 7);
    c.fill();
    c.fillStyle = '#20202c';
    c.beginPath();
    c.arc(-64, -72, 7, 0, 7);
    c.fill();
    c.strokeStyle = '#c87a2a';
    c.lineWidth = 7;
    for (const x of [-26, 0]) {
      c.beginPath();
      c.moveTo(x, 62);
      c.lineTo(x - 4, 82);
      c.stroke();
    }
    flower(-120, -120, 1.1);
    flower(118, -108, 1.2);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
};

/** 괘종시계 문자판 */
export const dial: Draw = (c, w) => {
  const g = c.createRadialGradient(w / 2, w / 2, w * 0.05, w / 2, w / 2, w / 2);
  g.addColorStop(0, '#fffaf0');
  g.addColorStop(0.75, '#f6ead0');
  g.addColorStop(1, '#d9c093');
  c.fillStyle = g;
  c.fillRect(0, 0, w, w);
  c.save();
  c.translate(w / 2, w / 2);
  c.scale(w / 512, w / 512);
  c.strokeStyle = '#8a5a2c';
  c.lineWidth = 4;
  for (const r of [238, 212, 118]) {
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.stroke();
  }
  c.fillStyle = '#2a1c22';
  c.font = "700 54px 'Gowun Batang', serif";
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => {
    c.save();
    c.rotate((i * Math.PI) / 6);
    c.translate(0, -166);
    c.scale(0.8, 1);
    c.fillText(t, 0, 0);
    c.restore();
  });
  for (let i = 0; i < 60; i++) {
    c.save();
    c.rotate((i * Math.PI) / 30);
    c.fillRect(i % 5 ? -1.5 : -4, -236, i % 5 ? 3 : 8, 22);
    c.restore();
  }
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    c.fillStyle = i % 2 ? '#e3d3ae' : '#ead9b8';
    c.beginPath();
    c.ellipse(0, -72, 13, 38, 0, 0, 7);
    c.fill();
  }
  c.restore();
};

/** 손으로 베낀 악보 */
export const score: Draw = (c, w, h) => {
  const rnd = seeded(17);
  wash(c, 0, 0, w, h, ['#fffaf0', '#f3e6c8']);
  c.fillStyle = 'rgba(120,80,40,.25)';
  c.fillRect(w / 2 - 2, 0, 4, h);
  c.strokeStyle = c.fillStyle = '#3a2a30';
  for (const side of [0, 1])
    for (let row = 0; row < 4; row++) {
      const [x, y] = [w * (0.04 + side * 0.5), h * (0.13 + row * 0.215)];
      c.lineWidth = 1.5;
      for (let l = 0; l < 5; l++) {
        c.beginPath();
        c.moveTo(x, y + l * 8);
        c.lineTo(x + w * 0.42, y + l * 8);
        c.stroke();
      }
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x + 10, y + 36);
      c.bezierCurveTo(x - 4, y + 10, x + 24, y + 4, x + 12, y - 6);
      c.bezierCurveTo(x + 2, y + 6, x + 10, y + 30, x + 12, y + 42);
      c.stroke();
      for (let n = 0; n < 9; n++) {
        const [nx, ny] = [x + 34 + n * 20, y + 4 + rnd() * 26];
        c.beginPath();
        c.ellipse(nx, ny, 6, 4.4, -0.4, 0, 7);
        c.fill();
        c.fillRect(nx + 4.4, ny - 26, 2, 26);
        if (n % 3 === 1) c.fillRect(nx + 4.4, ny - 26, 21, 4);
      }
    }
};

/** 이 세상에 없는 대륙을 그린 지구본 */
export const globe: Draw = (c, w, h) => {
  const rnd = seeded(23);
  wash(c, 0, 0, w, h, ['#7fb3bd', '#3f87a5', '#2f7598', '#3f87a5', '#8fbcc0']);
  strokes(c, rnd, 200, [0, 0, w, h], ['#6fb0c4', '#2a6a8c', '#8cc4d0'], 22, 0, 2);
  const blob = (x: number, y: number, r: number, fill: string, edge: string) => {
    c.beginPath();
    const [p, q] = [rnd() * 6, rnd() * 6];
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      const d = r * (1 + 0.24 * Math.sin(t * 3 + p) + 0.14 * Math.sin(t * 5 + q) + 0.07 * Math.sin(t * 11));
      c.lineTo(x + Math.cos(t) * d * 1.2, y + Math.sin(t) * d);
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = edge;
    c.lineWidth = 4;
    c.stroke();
  };
  for (const [x, y, r, color] of [[0.13, 0.4, 62, '#d9bf72'], [0.2, 0.66, 40, '#8fae5c'], [0.42, 0.36, 72, '#c9a25a'], [0.5, 0.64, 48, '#d98f5a'], [0.7, 0.42, 58, '#9db866'], [0.83, 0.66, 38, '#d9bf72'], [0.92, 0.32, 34, '#c9a25a'], [0.33, 0.8, 22, '#8fae5c']] as [number, number, number, string][]) {
    blob(w * x, h * y, r, color, '#6b4a28');
    // 산맥과 숲
    c.strokeStyle = '#7a5530';
    c.lineWidth = 3;
    for (let i = 0; i < r / 9; i++) {
      const [mx, my] = [w * x + (rnd() - 0.5) * r, h * y + (rnd() - 0.5) * r * 0.8];
      c.beginPath();
      c.moveTo(mx - 9, my + 7);
      c.lineTo(mx, my - 7);
      c.lineTo(mx + 9, my + 7);
      c.stroke();
    }
  }
  c.fillStyle = '#f2f4ee';
  c.fillRect(0, 0, w, h * 0.07);
  c.fillRect(0, h * 0.93, w, h * 0.07);
  c.strokeStyle = 'rgba(255,240,200,.5)';
  c.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) {
    c.beginPath();
    c.moveTo((i * w) / 12, 0);
    c.lineTo((i * w) / 12, h);
    c.moveTo(0, (i * h) / 12);
    c.lineTo(w, (i * h) / 12);
    c.stroke();
  }
  // 붉은 뱃길
  c.strokeStyle = '#b8382f';
  c.lineWidth = 3.5;
  c.setLineDash([10, 8]);
  c.beginPath();
  c.moveTo(w * 0.17, h * 0.5);
  c.bezierCurveTo(w * 0.28, h * 0.72, w * 0.36, h * 0.52, w * 0.45, h * 0.55);
  c.bezierCurveTo(w * 0.6, h * 0.6, w * 0.6, h * 0.4, w * 0.68, h * 0.5);
  c.stroke();
  c.setLineDash([]);
};
