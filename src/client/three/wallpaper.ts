import { seeded } from './kit';

export type Paper = 'damask' | 'garden' | 'stars';
type C = CanvasRenderingContext2D;

const petal = (c: C, w: number, h: number) => {
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(w, h * 0.4, 0, h);
  c.quadraticCurveTo(-w, h * 0.4, 0, 0);
  c.fill();
};

/** 응접실: 붉은 다마스크 */
function damask(c: C): void {
  c.fillStyle = '#c0626a';
  c.beginPath();
  c.moveTo(0, -46);
  c.bezierCurveTo(38, -20, 30, 24, 0, 46);
  c.bezierCurveTo(-30, 24, -38, -20, 0, -46);
  c.fill();
  c.fillStyle = '#a04a54';
  c.beginPath();
  c.moveTo(0, -34);
  c.bezierCurveTo(26, -14, 20, 18, 0, 34);
  c.bezierCurveTo(-20, 18, -26, -14, 0, -34);
  c.fill();
  c.fillStyle = '#e3b077';
  for (let i = -2; i <= 2; i++) {
    c.save();
    c.translate(0, 8);
    c.rotate(Math.PI + i * 0.5);
    petal(c, 7, 30 - Math.abs(i) * 5);
    c.restore();
  }
  c.beginPath();
  c.arc(0, 12, 4, 0, 7);
  c.fill();
  c.strokeStyle = '#e3b077';
  c.lineWidth = 2;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(0, 44);
    c.bezierCurveTo(s * 34, 40, s * 40, 10, s * 22, 6);
    c.stroke();
  }
}
/** 온실: 격자 울타리와 들꽃 */
function garden(c: C, i: number): void {
  c.strokeStyle = '#47836f';
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(0, 52);
  c.bezierCurveTo(22, 24, -22, -14, 0, -52);
  c.stroke();
  for (let j = 0; j < 7; j++) {
    const y = 42 - j * 14;
    c.save();
    c.translate(Math.sin(j * 1.05) * 8, y);
    c.rotate(j % 2 ? -1.9 : 1.9);
    c.fillStyle = j % 3 ? '#86bf9c' : '#4a8a74';
    petal(c, 8, 21);
    c.restore();
  }
  for (const [x, y, r] of [[8, -20, 10], [-10, 18, 8]]) {
    c.save();
    c.translate(x, y);
    for (let p = 0; p < 5; p++) {
      c.rotate((Math.PI * 2) / 5);
      c.fillStyle = i % 2 ? '#f3e6c0' : '#f0b6a8';
      petal(c, r * 0.6, r);
    }
    c.fillStyle = '#e0a83c';
    c.beginPath();
    c.arc(0, 0, r * 0.26, 0, 7);
    c.fill();
    c.restore();
  }
}
/** 시계 다락: 별과 달, 톱니 */
function stars(c: C, i: number): void {
  const star = (x: number, y: number, r: number) => {
    c.beginPath();
    for (let j = 0; j < 8; j++) c.lineTo(x + Math.sin((j * Math.PI) / 4) * (j % 2 ? r * 0.3 : r), y + Math.cos((j * Math.PI) / 4) * (j % 2 ? r * 0.3 : r));
    c.fill();
  };
  c.fillStyle = '#e0bd6c';
  if (i % 3 === 0) {
    c.beginPath();
    c.arc(0, 0, 19, 0.6, 5.7);
    c.arc(8, 0, 15, 5.3, 1, true);
    c.fill();
  } else if (i % 3 === 1) star(0, 0, 24);
  else {
    c.strokeStyle = '#8f9be0';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, 0, 14, 0, 7);
    c.stroke();
    c.fillStyle = '#8f9be0';
    for (let j = 0; j < 8; j++) {
      c.save();
      c.rotate((j * Math.PI) / 4);
      c.fillRect(-4, 14, 8, 8);
      c.restore();
    }
  }
  c.fillStyle = '#aeb8f0';
  for (const [x, y, r] of [[-26, 30, 5], [28, -26, 7], [30, 34, 4]]) star(x, y, r);
}

/** 벽 폭 w(방 단위)에 맞춰 같은 크기의 무늬가 이어지게 그린다. */
export const wallpaper = (paper: Paper, w: number) => (c: C, pw: number, ph: number) => {
  const unit = pw / w / 512; // 방 한 단위를 512로 본다.
  const [W, H] = [w * 512, ph / unit];
  const rnd = seeded(paper.length);
  c.save();
  c.scale(unit, unit);
  const [base, stripe] = { damask: ['#a8525a', '#9c4751'], garden: ['#6cab96', '#64a18d'], stars: ['#4a5698', '#434e8c'] }[paper];
  c.fillStyle = base;
  c.fillRect(0, 0, W, H);
  c.fillStyle = stripe;
  for (let x = 0; x < W; x += 58) c.fillRect(x, 0, 29, H);
  if (paper === 'garden') {
    c.strokeStyle = 'rgba(240,235,205,.3)';
    c.lineWidth = 4;
    for (let x = -H; x < W + H; x += 58) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + H, H);
      c.moveTo(x, 0);
      c.lineTo(x - H, H);
      c.stroke();
    }
  }
  const draw = { damask, garden, stars }[paper];
  const n = Math.max(2, Math.round(W / 104));
  let i = 0;
  for (let row = -1; row * 92 < H + 60; row++)
    for (let col = 0; col <= n; col++, i++) {
      c.save();
      c.translate(((col + (row & 1 ? 0.5 : 0)) * W) / n, row * 92 + 40);
      c.scale(0.86, 0.86);
      draw(c, i);
      c.restore();
    }
  // 세월의 얼룩과 종이 결
  for (let j = 0; j < 700; j++) {
    c.fillStyle = j % 2 ? 'rgba(255,240,215,.05)' : 'rgba(20,8,24,.06)';
    c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 4 + rnd() * 16);
  }
  // 처마 밑과 허리 몰딩 위의 그늘
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(16,4,26,.62)');
  g.addColorStop(0.2, 'rgba(16,4,26,.1)');
  g.addColorStop(0.75, 'rgba(16,4,26,0)');
  g.addColorStop(1, 'rgba(16,4,26,.38)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.restore();
};
