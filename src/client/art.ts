import { keyParts } from '../shared/keys';
import type { Dir, Pulse } from '../shared/protocol';

/** 이 게임을 위해 새로 그린 SVG. 48x48 칸 기준. */
const svg = (body: string, cls = '', label = '') =>
  `<svg viewBox="0 0 48 48" class="art ${cls}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`;

/** 가구 그림. 3D 모형을 tools/portraits.mjs로 찍은 것이다. */
const PORTRAITS = import.meta.glob<string>('./furniture/*.webp', { eager: true, query: '?url', import: 'default' });
export const portrait = (id: number) => PORTRAITS[`./furniture/${id}.webp`];

/** 일부러 서로 닮게 만든 태엽 문양. 이름은 없다. 말로 설명해야 한다. */
export const GLYPH_BODIES = [
  '<path d="M33 9a16 16 0 1 0 0 30 19 19 0 0 1 0-30z"/><circle class="f" cx="35" cy="24" r="3.5"/>',
  '<path d="M33 9a16 16 0 1 0 0 30 19 19 0 0 1 0-30z"/><path d="M31 24h11M36.500 18v12"/>',
  '<path d="M24 6v36M24 14 10 6M24 14l14-8M24 27 10 19M24 27l14-8"/><circle class="f" cx="24" cy="40" r="4"/>',
  '<path d="M24 6v36M24 34 10 42M24 34l14 8M24 21 10 29M24 21l14 8"/><circle class="f" cx="24" cy="8" r="4"/>',
  '<path d="M24 24c0-4 6-4 6 1s-11 8-13-1 13-17 19-5-4 24-18 20"/>',
  '<path d="M24 24c0-4 6-4 6 1s-11 8-13-1 13-17 19-5-4 24-18 20"/><path d="M8 10l7 7M8 17l7-7"/>',
  '<path d="M24 6 42 38H6z"/><path d="M15 29c5-7 13-7 18 0-5 6-13 6-18 0z"/><circle class="f" cx="24" cy="29" r="2.600"/>',
  '<path d="M24 42 6 10h36z"/><path d="M15 19c5-7 13-7 18 0-5 6-13 6-18 0z"/><circle class="f" cx="24" cy="19" r="2.600"/>',
];
export const glyph = (id: number) => svg(GLYPH_BODIES[id], 'glyph');

export const METAL_NAMES = ['구리', '놋쇠', '은'];
export const LENS_NAMES = ['호박', '비취', '남청', '진홍'];
const LENS_SHAPES = [
  '<circle cx="24" cy="24" r="16"/>',
  '<path d="M24 6 43 39H5z"/>',
  '<path d="M9 9h30v30H9z"/>',
  '<path d="M24 4 41 24 24 44 7 24z"/>',
];
export const lens = (id: number) => svg(LENS_SHAPES[id], `lens lens-${id}`);

const ROTATION = [0, 90, 180, 270];
export const DIR_NAMES = ['위', '오른쪽', '아래', '왼쪽'];
export const arrow = (dir: Dir) =>
  svg(`<path transform="rotate(${ROTATION[dir]} 24 24)" d="M24 40V9M11 21 24 8l13 13"/>`, 'arrow', DIR_NAMES[dir]);

const TEETH = Array.from({ length: 12 }, (_, i) => `<path d="M43 2h14l3 12H40z" transform="rotate(${i * 30} 50 50)"/>`).join('');
export function gear(metal: number, glyphId: number, dir: Dir | null): string {
  const pointer = dir === null ? '' : `<path class="pointer" d="M50 7 60 23H40z" transform="rotate(${ROTATION[dir]} 50 50)"/>`;
  return `<svg viewBox="0 0 100 100" class="gear metal-${metal}" aria-hidden="true"><g class="teeth">${TEETH}</g><circle class="plate" cx="50" cy="50" r="40"/><circle class="ring" cx="50" cy="50" r="25"/>${pointer}<svg x="30" y="30" width="40" height="40" viewBox="0 0 48 48" class="art glyph">${GLYPH_BODIES[glyphId]}</svg></svg>`;
}

export const lampArt = (square: boolean) =>
  svg(
    `<path d="M18 7h12M24 3v4M14 42h20M17 42l-2-5h18l-2 5"/>${
      square ? '<path class="glass" d="M10 10h28v26H10z"/>' : '<circle class="glass" cx="24" cy="23" r="15"/>'
    }`,
    'lamp',
  );

export const pulses = (pattern: Pulse[]) =>
  `<span class="pulses">${pattern.map((p) => `<i class="${p === 'L' ? 'long' : 'short'}"></i>`).join('')}</span>`;

/** 열쇠. 손잡이, 보석, 목의 고리, 이빨 모양이 저마다 다르다. engraved면 자물쇠 판에 새긴 모습이다. */
export function key(id: number, engraved = false): string {
  const { bow, gem, collars, teeth } = keyParts(id);
  const bows = {
    ring: 'M25 9a17 17 0 1 0 .1 0zM25 17a9 9 0 1 1-.1 0z',
    heart: 'M42 26C34 40 26 42 20 39 9 34 5 22 9 14c4-7 13-6 17 0 5-5 12-4 15 2 2 4 2 7 1 10zM33 26c2-5 0-9-3-8-2 0-4 3-4 6-2-4-5-7-8-5-4 3-1 11 4 14 4 2 8-1 11-7z',
    clover: '',
    diamond: 'M25 5 45 26 25 47 5 26zM25 16 15 26l10 10 10-10z',
  };
  const collar = Array.from({ length: collars }, (_, i) => `<rect x="${51 + i * 8}" y="18.500" width="4.500" height="15" rx="2"/>`).join('');
  const bits = teeth.map((n, i) => `<rect x="${92 + i * 10}" y="27" width="7" height="${3 + n * 5}" rx="1"/>`).join('');
  const petals = [[25, 14], [14, 32], [36, 32]].map(([x, y]) => `<path fill-rule="evenodd" d="M${x} ${y - 11}a11 11 0 1 0 .1 0zM${x} ${y - 4}a4 4 0 1 1-.1 0z"/>`).join('');
  const body = `${bow === 'clover' ? petals : `<path fill-rule="evenodd" d="${bows[bow]}"/>`}<rect x="40" y="22.500" width="83" height="7" rx="3"/>${collar}${bits}<circle cx="123" cy="26" r="4.600"/>`;
  const jewel = gem ? `<circle class="jewel" cx="25" cy="26" r="5.500"/><path class="shine" d="M22 24.500a4 4 0 0 1 3-2"/>` : '';
  return `<svg viewBox="0 0 132 52" class="key ${engraved ? 'engraved' : ''}" aria-hidden="true">${engraved ? '' : `<g class="under">${body}</g>`}<g class="metal">${body}</g>${engraved ? '' : '<path class="edge" d="M44 24h76"/>'}${jewel}</svg>`;
}

/** 나방 문양: 날개 점 0~2개, 더듬이 곧음/말림, 몸통 민무늬/줄무늬 */
export function mothBody(id: number): string {
  const spots = id % 3;
  const curled = Math.floor(id / 3) % 2 === 1;
  const striped = id >= 6;
  const spot = (x: number) =>
    spots === 0 ? '' : spots === 1 ? `<circle class="f" cx="${x}" cy="21" r="3.200"/>` : `<circle class="f" cx="${x}" cy="18" r="2.600"/><circle class="f" cx="${x + (x < 24 ? 2 : -2)}" cy="31" r="2.600"/>`;
  return `<path d="M22 17C14 8 3 9 4 17c1 9 9 10 17 9M26 17c8-9 19-8 18 0-1 9-9 10-17 9M21 26c-9 0-12 6-9 11 4 5 9-1 11-8M27 26c9 0 12 6 9 11-4 5-9-1-11-8"/>${spot(13)}${spot(35)}${
      curled
        ? '<path d="M23 14c-1-7-9-9-9-5 0 3 4 2 3 0M25 14c1-7 9-9 9-5 0 3-4 2-3 0"/>'
        : '<path d="M23 14 18 3M25 14l5-11"/>'
    }<ellipse class="body f" cx="24" cy="26" rx="3.400" ry="12"/>${striped ? '<path stroke="#f5e6c0" d="M21 21h6M21 26h6M21 31h6"/>' : ''}`;
}

export const moth = (id: number) => svg(mothBody(id), 'moth');

export const PAPER_BODIES = [
  '<path d="M10 0v48M24 0v48M38 0v48"/>',
  '<g class="f"><circle cx="10" cy="10" r="3"/><circle cx="34" cy="10" r="3"/><circle cx="22" cy="24" r="3"/><circle cx="46" cy="24" r="3"/><circle cx="10" cy="38" r="3"/><circle cx="34" cy="38" r="3"/></g>',
  '<path d="M12 2l10 10-10 10L2 12zM36 2l10 10-10 10-10-10zM12 26l10 10-10 10L2 36zM36 26l10 10-10 10-10-10z"/>',
  '<path d="M0 10q6-8 12 0t12 0 12 0 12 0M0 24q6-8 12 0t12 0 12 0 12 0M0 38q6-8 12 0t12 0 12 0 12 0"/>',
  '<path d="M0 14 12 4l12 10L36 4l12 10M0 29l12-10 12 10 12-10 12 10M0 44l12-10 12 10 12-10 12 10"/>',
  '<path d="M0 0l48 48M24 0l24 24M0 24l24 24"/>',
];
export const wallpaper = (id: number) =>
  svg(`<rect class="ground" width="48" height="48"/>${PAPER_BODIES[id]}`, 'wallpaper');

export const BELL_NAMES = ['깃털', '열쇠', '별', '물결'];
export const BELL_MARKS = [
  '<path d="M17 35c0-10 4-17 14-19 0 10-5 16-13 16M20 32l7-10"/>',
  '<circle cx="24" cy="20" r="4"/><path d="M24 24v11M24 30h4M24 34h4"/>',
  '<path class="f" d="m24 16 2.600 6 6.400.500-5 4.200 1.600 6.300-5.600-3.500-5.600 3.500 1.600-6.300-5-4.200 6.400-.500z"/>',
  '<path d="M15 23q4.500-6 9 0t9 0M15 31q4.500-6 9 0t9 0"/>',
];
export const bell = (id: number) =>
  svg(`<path d="M8 40c5-5 4-10 5-18C14 8 34 8 35 22c1 8 0 13 5 18zM20 5h8M20 43q4 4 8 0"/>${BELL_MARKS[id]}`, 'bell', `${BELL_NAMES[id]} 종`);

export const heart = (full: boolean) =>
  `<svg viewBox="0 0 24 24" class="heart ${full ? 'full' : 'empty'}" aria-hidden="true"><path d="M12 21C3 14 2 9 4 6c2-3 6-2 8 1 2-3 6-4 8-1 2 3 1 8-8 15z"/></svg>`;

export const trap = '<path class="trap" d="M8 33h32M9 33l4-13 5 9 6-14 6 14 5-9 4 13M12 38h24"/>';

export const landlord = `<svg viewBox="0 0 40 60" class="landlord" aria-hidden="true"><path d="M12 14V2h16v12h5v3H7v-3zM13 19h14c1 5 0 8-2 10 8 3 10 10 11 31H4c1-21 3-28 11-31-2-2-3-5-2-10z"/><circle class="eye" cx="17" cy="22" r="1.500"/><circle class="eye" cx="23" cy="22" r="1.500"/><circle class="watch" cx="20" cy="42" r="4.500"/><path class="hand" d="M20 39.500V42h2"/></svg>`;

export const pawn = '<path class="pawn" d="M24 5a8 8 0 0 1 4 15c1 9 4 14 8 17v6H12v-6c4-3 7-8 8-17a8 8 0 0 1 4-15z"/>';

export const dorothy = `<svg viewBox="0 0 100 100" class="portrait" role="img" aria-label="도로시"><path class="hair" d="M22 62C10 30 30 10 51 11c22 1 39 22 27 53l-9 9H31z"/><path class="coat" d="M12 100c2-20 16-26 38-26s36 6 38 26z"/><path class="skin" d="M34 40c0-11 32-11 32 0v14c0 12-7 19-16 19s-16-7-16-19z"/><path class="hair" d="M31 45c3-14 12-15 20-16 9 1 15 6 18 17-9-1-14-5-18-10-4 6-11 9-20 9z"/><g class="line"><circle cx="42" cy="51" r="6.500"/><circle cx="58" cy="51" r="6.500"/><path d="M48.500 50h3M44 64q6 3 11 0"/></g><circle class="ink" cx="42" cy="51" r="1.800"/><circle class="ink" cx="58" cy="51" r="1.800"/><g class="brass"><path d="M70 18h7v7h-7zM66 25h15v5H66z"/><circle cx="73.500" cy="13" r="6"/></g><path class="line" d="m42 76 8 9 8-9"/></svg>`;

export const bartholo = `<svg viewBox="0 0 100 100" class="portrait" role="img" aria-label="바르톨로"><path class="coat alt" d="M8 100c2-22 18-28 42-28s40 6 42 28z"/><path class="skin" d="M32 38h36v18c0 11-8 18-18 18s-18-7-18-18z"/><path class="beard" d="M31 51c6 4 12-2 19 2 7-4 13 2 19-2 2 19-7 34-19 34S29 70 31 51z"/><path class="line" d="M44 62q6 3 12 0"/><path class="cap" d="M27 37c-1-19 9-25 23-25s24 6 23 25z"/><path class="brass" d="M24 35h52v6H24z"/><circle class="ink" cx="42" cy="47" r="2"/><circle class="ink" cx="58" cy="47" r="2"/><path class="line" d="M37 43q4-2 8 0M55 43q4-2 8 0"/><path class="brass" d="M44 19h12v9H44z"/></svg>`;

/** 하늘에 매달린, 거꾸로 선 저택 */
export function mansion(): string {
  const window = (x: number, y: number, lit: boolean) =>
    `<path class="${lit ? 'lit' : 'dim'}" d="M${x} ${y}h16v19a8 8 0 0 1-16 0z"/>`;
  return `<svg viewBox="0 0 390 300" class="mansion" aria-hidden="true">
  <path class="ground" d="M0 0h390v26c-30 8-52-3-86 5s-60-6-98 2-64-7-102 1-70-6-104 0z"/>
  <path class="far" d="M66 30h38v96l-19 40-19-40zM290 30h34v78l-17 46-17-46z"/>
  <path class="house" d="M96 28h198v124H96z"/>
  <path class="roof" d="M84 152h222l-34 54H118z"/>
  <path class="house" d="M170 206h50v28h-50z"/><path class="roof" d="M162 234h66l-33 52z"/>
  <path class="roof" d="M58 126h54l-27 48zM282 108h50l-25 54z"/>
  <path class="house" d="M136 186h14v40h-14zM250 180h12v36h-12z"/>
  ${window(112, 48, true)}${window(146, 48, false)}${window(228, 48, true)}${window(262, 48, false)}
  ${window(112, 100, false)}${window(146, 100, true)}${window(187, 100, true)}${window(228, 100, false)}${window(262, 100, true)}
  ${window(77, 62, true)}${window(299, 58, false)}${window(187, 208, true)}
  <path class="door" d="M181 28h28v40a14 14 0 0 1-28 0z"/><circle class="lit" cx="203" cy="50" r="2"/>
  <path class="smoke" d="M143 228c-7 12 8 16 1 28s6 14 2 24M256 218c6 10-7 15 0 26s-5 13-1 20"/>
  </svg>`;
}

/** 지나온 길을 이어진 토막으로 나눈다. */
export function trailParts(cells: number[], cols: number): number[][] {
  const parts: number[][] = [];
  cells.forEach((cell, i) => {
    if (i && [1, cols].includes(Math.abs(cell - cells[i - 1]))) parts[parts.length - 1].push(cell);
    else parts.push([cell]);
  });
  return parts;
}

const petals = (n: number) =>
  Array.from({ length: n }, (_, i) => `<path transform="rotate(${((i * 360) / n).toFixed(1)} 24 24)" d="M24 19c-6-4-5-11 0-15 5 4 6 11 0 15z"/>`).join('');
/** 물길의 문양. 2n과 2n+1은 한 군데만 다르다. */
export const MARK_BODIES = [
  // 물고기: 줄무늬 둘, 셋
  ...['<path d="M20 18v13M26 17v14"/>', '<path d="M18 19v11M23 17v15M28 18v12"/>'].map((s) => `<path d="M6 24c6-10 20-12 28 0-8 12-22 10-28 0zM34 24l8-8v16z"/><circle class="f" cx="12" cy="23" r="1.900"/>${s}`),
  // 달팽이: 집이 감긴 쪽
  ...[1, -1].map((f) => `<path d="M5 39h33c5 0 6-6 4-11M42 28l-3-6M42 28l4-5"/><path transform="translate(${f < 0 ? 44 : 0} 0) scale(${f} 1)" d="M22 25c0-3 5-3 5 1 0 5-9 6-10-1-1-8 10-11 15-4 6 9-1 18-10 18-10 0-16-9-14-18"/>`),
  // 물방울: 아래에 퍼진 물결 둘, 셋
  ...[2, 3].map((n) => `<path d="M24 4c5 8 9 12 9 17a9 9 0 0 1-18 0c0-5 4-9 9-17z"/>${['M15 36q9 4 18 0', 'M10 40q14 6 28 0', 'M5 44q19 7 38 0'].slice(0, n).map((d) => `<path d="${d}"/>`).join('')}`),
  // 수련: 꽃잎 다섯, 여섯
  ...[5, 6].map((n) => `${petals(n)}<circle class="f" cx="24" cy="24" r="3.500"/>`),
  // 달과 물결: 달이 열린 쪽
  ...[1, -1].map((f) => `<path transform="translate(${f < 0 ? 48 : 0} 0) scale(${f} 1)" d="M29 5a12 12 0 1 0 0 22 13 13 0 0 1 0-22z"/><path d="M6 35q6-6 12 0t12 0 12 0M6 43q6-6 12 0t12 0 12 0"/>`),
  // 닻: 고리에 묶인 밧줄이 흐르는 쪽
  ...[1, -1].map((f) => `<circle cx="24" cy="9" r="4"/><path d="M24 13v29M16 20h16M8 29c1 9 8 13 16 13s15-4 16-13M8 29l-3 5M8 29l5 4M40 29l3 5M40 29l-5 4"/><path transform="translate(${f < 0 ? 48 : 0} 0) scale(${f} 1)" d="M28 8c7-4 8 3 13 0"/>`),
];
export const MARK_NAMES = ['물고기', '달팽이', '물방울', '수련', '달', '닻'];
export const mark = (id: number) => svg(MARK_BODIES[id], 'mark');

/** 찢어진 가장자리. 앞쪽 조각은 오른쪽, 뒤쪽 조각은 왼쪽이 뜯겨 있다. 숫자는 px */
export function tornEdge(tear: readonly number[], front: boolean): string {
  const depth = 15;
  const mid = 18;
  const points: string[] = [];
  const at = (x: number, y: number) => points.push(`${front ? `calc(100% - ${(mid - x).toFixed(1)}px)` : `${(mid + x).toFixed(1)}px`} ${y.toFixed(1)}%`);
  tear.forEach((v, i) => {
    const bump = v === 0 ? 0 : v === 1 ? depth : -depth;
    const top = (i * 100) / 3;
    // 손으로 찢은 종이처럼 조금씩 떨리는 선
    for (const [t, r] of [[0.06, 0], [0.24, 0.12], [0.36, 0.86], [0.52, 1], [0.66, 0.84], [0.78, 0.1], [0.95, 0]]) at(bump * r + Math.sin((i * 7 + t * 23) * 2.1) * 1.1, top + (t * 100) / 3);
  });
  return front ? `polygon(0 0, calc(100% - ${mid}px) 0, ${points.join(', ')}, calc(100% - ${mid}px) 100%, 0 100%)` : `polygon(100% 0, ${mid}px 0, ${points.join(', ')}, ${mid}px 100%, 100% 100%)`;
}
