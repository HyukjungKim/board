import type { Dir, Pulse } from '../shared/protocol';

/** 모든 그림은 이 게임을 위해 새로 그린 SVG다. 48x48 칸 기준. */
const svg = (body: string, cls = '', label = '') =>
  `<svg viewBox="0 0 48 48" class="art ${cls}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`;

export const LANDMARKS: { name: string; body: string }[] = [
  { name: '괘종시계', body: '<path d="M15 44V12l9-8 9 8v32z"/><circle cx="24" cy="18" r="7"/><path d="M24 13v5h4M24 28v6"/><circle class="f" cx="24" cy="36" r="2.6"/>' },
  { name: '금 간 거울', body: '<ellipse cx="24" cy="21" rx="12" ry="17"/><path d="M24 38v6M15 44h18M19 8l6 10-5 5 7 12M25 18l8-4"/>' },
  { name: '축음기', body: '<path d="M10 32h26v11H10z"/><path d="M26 32c0-8-4-10-9-13"/><path class="f" d="M20 21 6 20C5 11 12 4 21 5z"/><path d="M36 37h5v-5"/>' },
  { name: '빈 새장', body: '<path d="M11 41V22a13 13 0 0 1 26 0v19zM18 41V12M24 41V9M30 41V12M11 28h26"/><circle cx="24" cy="6" r="2.6"/>' },
  { name: '세 갈래 촛대', body: '<path d="M24 18v24M15 43h18M9 18c0 9 6 11 15 11s15-2 15-11M6 18h6M21 18h6M36 18h6"/><path class="f" d="M9 6c3 4 3 9 0 9s-3-5 0-9zM24 5c3 4 3 10 0 10s-3-6 0-10zM39 6c3 4 3 9 0 9s-3-5 0-9z"/>' },
  { name: '찻주전자', body: '<path class="f" d="M12 21h22c3 9-1 19-11 19S9 30 12 21z"/><path d="M34 25c4-1 5-5 9-7M12 24c-8-2-9 9 0 11M17 21c1-5 11-5 12 0M23 16v-4"/>' },
  { name: '흔들의자', body: '<path d="M14 5c-2 9 0 16 2 25h18M16 30l-3 10M33 30l2 10M15 20h15v10M6 37c10 8 26 8 36 0M20 6l3 14M14 12h7"/>' },
  { name: '우산꽂이', body: '<path class="f" d="M14 26h20l-3 18H17z"/><path d="M19 26 14 6M24 26V8c0-5 7-5 7 0M29 26l6-16M11 8l5-3"/>' },
  { name: '피아노', body: '<path d="M6 12h36v30H6zM6 26h36M10 42V33M38 42V33"/><path class="f" d="M6 26h36v6H6z"/><path d="M14 26v3M20 26v3M28 26v3M34 26v3M17 17h14"/>' },
  { name: '지구본', body: '<circle cx="23" cy="19" r="13"/><path d="M12 5c-12 16 3 34 21 26M23 34v8M14 43h18"/><path class="f" d="M17 11c6-3 8 1 5 5s2 6-3 8-8-8-2-13zM29 20c4 0 4 5 1 7s-4-6-1-7z"/>' },
  { name: '인형의 집', body: '<path d="M7 21 24 5l17 16M11 18v25h26V18M11 30h26M24 18v25"/><path d="M33 13V5h5v12"/><path class="f" d="M15 22h5v5h-5zM28 34h5v9h-5z"/>' },
  { name: '선인장', body: '<path d="M20 32V13c0-7 8-7 8 0v19M20 25h-4c-4 0-5-3-5-8M28 22h4c4 0 5-3 5-7"/><path class="f" d="M14 32h20l-3 12H17z"/><path d="M24 14v3M24 22v3"/>' },
  { name: '기사 투구', body: '<path d="M12 42V22C12 4 36 4 36 22v20l-8-4h-8z"/><path class="f" d="M13 21h22v5H13z"/><path d="M24 26v12M18 31v4M30 31v4M24 9c4-8 11-5 12-1"/>' },
  { name: '망원경', body: '<path class="f" d="m7 23 24-14 5 8-24 14z"/><path d="m31 7 8 12M23 25v6M23 30 13 44M23 30l10 14M23 30v14"/>' },
  { name: '어항', body: '<path d="M15 9h18M15 9c-14 12-9 33 9 33s23-21 9-33M8 23c6-3 9 3 16 0s10 3 16 0"/><path class="f" d="M17 32c4-5 9-4 12 0-3 4-8 5-12 0zM29 32l5-4v8z"/>' },
  { name: '재봉틀', body: '<path d="M6 38h36v5H6zM34 38V13H12v10M12 13c0-4 4-5 8-5h14v5M12 23v12M9 23h6"/><circle class="f" cx="38" cy="19" r="5"/>' },
];

/** 한 군데만 다른 쌍둥이 가구. [원래 그림의 조각, 바꿔 넣을 조각] */
const TWINS: Record<number, [string, string]> = {
  0: ['v5h4M', 'v5h-4M'],
  3: ['<circle cx="24" cy="6"', '<path class="f" d="M17 33c0-6 8-8 10-3l5 1-5 2c-1 5-9 5-10 0z"/><circle cx="24" cy="6"'],
  4: ['zM24 5c3 4 3 10 0 10s-3-6 0-10z', 'z'],
  7: ['M29 26l6-16', ''],
  10: ['<path d="M33 13V5h5v12"/>', ''],
  11: ['M28 22h4c4 0 5-3 5-7', ''],
  12: ['M24 9c4-8 11-5 12-1', ''],
  14: ['<path class="f" d="M17 32', '<path class="f" d="M18 17c3-3 7-3 9 0-2 3-6 3-9 0zM27 17l4-3v6z"/><path class="f" d="M17 32'],
};
export const furniture = (id: number) => {
  const base = LANDMARKS[id % 16];
  return id < 16 ? base : { name: base.name, body: base.body.replace(...TWINS[id - 16]) };
};
/** 이름 없이 그림만. 닮은 가구는 이름만으로 가려낼 수 없다. */
export const furnitureArt = (id: number) => svg(furniture(id).body, 'landmark');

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
