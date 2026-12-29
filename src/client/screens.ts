import { CHAPTERS, DEFAULT_DIFFICULTY, DIFFICULTIES, FINAL_DOOR, WRONG_KEY_TURNS, type Chapter, type Difficulty } from '../shared/config';
import type { Dir, FullMap, GameView, GuideMap, GearDecoder, GearDevice, LampDecoder, LampDevice, ResultStats } from '../shared/protocol';
import * as art from './art';
import * as flood from './flood-screens';

export const DIRS: Dir[] = [0, 1, 2, 3];
export const clockText = (s: number) => `${Math.floor(s / 60)}분 ${String(s % 60).padStart(2, '0')}초`;
export const CHARACTERS = [
  { job: '태엽장이', name: '도로시', art: art.dorothy },
  { job: '등대지기', name: '바르톨로', art: art.bartholo },
];
const ROLE_NAMES = { mover: '이동 담당', guide: '안내 담당' };

/** 서버에 없는, 이 화면만의 상태 */
export interface LocalState {
  /** 가구를 가까이 보고 있는지 */
  close: boolean;
  difficulty: Difficulty;
  chapter: Chapter;
  /** 2장: 상대의 도면을 보고 있는지 */
  sheet: boolean;
  /** 2장: 집어 든 일기 조각 */
  piece: number | null;
  pin: number | null;
  /** 1장: 열쇠 꾸러미를 펼쳤는지와, 고른 열쇠 */
  ring: boolean;
  key: number | null;
  hand: 'hour' | 'minute';
  /** 3D를 못 쓰는 기기면 true. 그때는 평면 그림으로 보여 준다. */
  flat: boolean;
  muted: boolean;
  /** 혼자서 두 역할을 번갈아 맡는 중인지 */
  solo: boolean;
}

const soundButton = (local: LocalState) =>
  `<button class="quiet" data-act="mute" aria-pressed="${local.muted}">${local.muted ? '소리 켜기' : '소리 끄기'}</button>`;

/** 3D 모형이 놓일 자리 */
export const slot = (prop: string, key: string, data: Record<string, string | number | null> = {}, cls = '') =>
  `<div class="slot ${cls}" data-prop="${prop}" data-key="${key}" ${Object.entries(data)
    .map(([k, v]) => `data-${k}="${v ?? ''}"`)
    .join(' ')}></div>`;

const DIFFICULTY_LINES: Record<Chapter, Record<Difficulty, string>> = {
  1: {
    Easy: '말의 위치가 지도에 계속 보인다.',
    Normal: '어느 방에 있는지부터 찾아야 한다. 무너진 통로에 주의.',
    Hard: '두 지도가 서로 뒤집히고, 통로가 더 무너지고, 해독서는 얼룩졌다.',
  },
  2: {
    Easy: '상대의 자리와 물이 도면에 보인다.',
    Normal: '서로 어디에 있는지 모른다.',
    Hard: '도면이 뒤집히고, 일기는 물에 번졌다.',
  },
};

export function home(local: LocalState, back: string | null, notice: string): string {
  return `<main class="home">
  ${local.flat ? art.mansion() : '<div class="viewport"></div>'}
  <div class="home-body">
    <h1>거꾸로 저택</h1>
    <p class="lead">${CHAPTERS[local.chapter].line}</p>
    ${notice ? `<p class="notice" role="alert">${notice}</p>` : ''}
    ${back ? `<button class="primary" data-act="enter" data-code="${back}">${back}번 방으로 돌아가기</button>` : ''}
    <fieldset class="chapters"><legend class="sr">장</legend>
      ${([1, 2] as Chapter[]).map((c) => `<button type="button" data-act="chapter" data-value="${c}" aria-pressed="${c === local.chapter}"><small>${c}장</small> ${CHAPTERS[c].name}</button>`).join('')}
    </fieldset>
    <fieldset class="difficulty"><legend>난이도</legend>
      ${(Object.keys(DIFFICULTIES) as Difficulty[])
        .map(
          (d) =>
            `<button type="button" data-act="difficulty" data-value="${d}" aria-pressed="${d === local.difficulty}" lang="en">${d}${d === DEFAULT_DIFFICULTY ? '<small lang="ko">기본</small>' : ''}</button>`,
        )
        .join('')}
      <p>하트 ${DIFFICULTIES[local.difficulty].hearts}개. ${DIFFICULTY_LINES[local.chapter][local.difficulty]}</p>
    </fieldset>
    <button class="${back ? '' : 'primary'}" data-act="create">방 만들기</button>
    <button data-act="solo">혼자 해보기</button>
    <form class="join" data-form="join">
      <label for="code">받은 방 번호</label>
      <input id="code" name="code" inputmode="numeric" pattern="[1-9][0-9]{3}" maxlength="4" autocomplete="off" placeholder="0000" required>
      <button>입장</button>
    </form>
    ${soundButton(local)}
  </div></main>`;
}

export const message = (title: string, body: string, action = '') =>
  `<main class="center"><h2>${title}</h2><p>${body}</p>${action}</main>`;

export const leave = '<button class="quiet" data-act="leave">나가기</button>';

export const readyButton = (view: GameView, label: string, solo: boolean) =>
  solo
    ? `<button class="primary" data-act="ready">${label}</button>`
    : view.ready.me
    ? '<button class="primary" disabled>상대를 기다리는 중</button>'
    : `<button class="primary" data-act="ready">${label}</button><p class="hint">${
        view.ready.partner ? '상대는 준비를 마쳤다.' : '두 사람이 모두 누르면 시작한다.'
      }</p>`;

function soloLobby(view: GameView, local: LocalState): string {
  const cast = [0, 1].map((seat) => {
    const role = seat === view.seat ? view.role : view.role === 'mover' ? 'guide' : 'mover';
    const who = CHARACTERS[seat];
    return `<div>${local.flat ? who.art : slot('hero', `hero${seat}`, { seat })}<p class="job">${who.name}</p><p>${ROLE_NAMES[role]}</p></div>`;
  });
  return `<main class="briefing"><h2>혼자 해보기</h2><div class="cast">${cast.join('')}</div>
    <ul><li>두 역할을 혼자 번갈아 맡는다.</li><li>위쪽의 <b>이동 담당</b>, <b>안내 담당</b>을 눌러 화면을 바꾼다.</li><li>규칙과 난이도는 둘이 할 때와 같다. 화면을 바꾸는 것은 턴을 쓰지 않는다.</li></ul>
    ${readyButton(view, '시작하기', true)}${leave}</main>`;
}

function lobby(view: GameView, local: LocalState): string {
  if (!view.partner.joined) {
    return `<main class="center">${local.flat ? '' : slot('hero', `hero${view.seat}`, { seat: view.seat }, 'tall')}<p>상대에게 이 번호를 알려 주세요</p><strong class="code" data-code="${view.code}">${view.code}</strong><p class="hint">${view.chapter}장 ${CHAPTERS[view.chapter].name}, <span lang="en">${view.difficulty}</span></p>${leave}</main>`;
  }
  if (view.chapter === 2) return flood.lobby(view, local);
  if (local.solo) return soloLobby(view, local);
  const me = CHARACTERS[view.seat];
  const mover = view.role === 'mover';
  const { flippedView, guideSeesPosition, smudges } = DIFFICULTIES[view.difficulty];
  return `<main class="briefing long">
    ${local.flat ? me.art : slot('hero', `hero${view.seat}`, { seat: view.seat }, 'tall')}
    <p class="job">${me.job} ${me.name}</p>
    <h2>${ROLE_NAMES[view.role]}</h2>
    <ul>
      ${
        mover
          ? `<li>말은 당신만 움직인다. 함정은 보이지 않으니 물어보자.</li><li>상대의 지도는 찢겨 있다. 저택에서 조각을 주워 채워 주자.</li><li>쇠창살의 열쇠는 상대에게 있다. 자물쇠에 새겨진 모양을 말해 주자.</li>${guideSeesPosition ? '' : '<li>어느 방에서 시작하는지 아무도 모른다. 무너진 통로는 당신에게만 보인다.</li>'}`
          : `<li>길과 함정은 당신에게만 보인다. 말로 이끌자.</li><li>지도가 찢겨 있다. 떨어진 조각은 상대만 주울 수 있다.</li><li>쇠창살의 열쇠는 당신에게 있다. 틀린 열쇠를 꽂으면 집주인이 ${WRONG_KEY_TURNS}칸 다가온다.</li>${guideSeesPosition ? '' : '<li>말이 어느 방에 있는지 모른다. 주변을 물어 찾아내자. 무너진 통로도 지도에는 없다.</li>'}`
      }
      ${flippedView ? '<li><b>두 사람의 지도는 서로 거꾸로다.</b> 한쪽의 오른쪽은 다른 쪽의 왼쪽이다.</li>' : ''}
      ${smudges ? '<li>해독서의 얼룩진 줄은 장치 쪽 쪽지를 함께 읽어야 풀린다.</li>' : ''}
      <li>움직이거나 장치를 만질 때마다 자정의 집주인이 한 칸 다가온다. 말하는 동안에는 멈춰 있다.</li>
    </ul>
    <p class="hint">서로의 화면은 보지 않기로 약속!</p>
    ${readyButton(view, '준비됐어요', false)}
  </main>`;
}

function header(view: GameView, local: LocalState): string {
  const progress = Math.max(0, Math.min(1, 1 - view.gap / view.gapMax));
  const near = view.gap <= 3;
  const hearts = Array.from({ length: view.maxHearts }, (_, i) => art.heart(i < view.hearts)).join('');
  const chase =
    view.phase === 'final' || view.phase === 'ready' || view.phase === 'page'
      ? ''
      : `<div class="chase ${near ? 'near' : ''}" role="img" aria-label="자정의 집주인까지 ${view.gap}칸">
          <div class="track"><span class="stalker" style="left:${(progress * 86).toFixed(1)}%">${art.landlord}</span><svg viewBox="0 0 48 48" class="runner">${art.pawn}</svg></div>
          <p>자정의 집주인까지 <b data-gap="${view.gap}">${view.gap}</b>칸</p></div>`;
  const tabs = local.solo
    ? `<div class="tabs" role="group" aria-label="보는 화면">${(['mover', 'guide'] as const)
        .map((role) => {
          const who = role === view.role ? view.seat : 1 - view.seat;
          return `<button data-act="swap" data-value="${role}" aria-pressed="${role === view.role}">${view.chapter === 2 ? CHARACTERS[who].name : ROLE_NAMES[role]}</button>`;
        })
        .join('')}</div>`
    : '';
  return `<header class="${local.solo ? 'solo' : ''}"><div class="status"><span class="who">${view.chapter === 2 ? flood.HOUSE_NAMES[view.role] : ROLE_NAMES[view.role]}</span><span class="hearts" role="img" aria-label="하트 ${view.hearts}개">${hearts}</span><span class="menu">${soundButton(local)}<button class="quiet" data-act="leave">나가기</button></span></div>${tabs}${chase}</header>`;
}

export const iconAt = (id: number, x: number, y: number, size: number) =>
  `<image href="${art.portrait(id)}" x="${x}" y="${y}" width="${size}" height="${size}"/>`;

function explore(view: GameView, local: LocalState): string {
  const S = 60;
  const rooms = view.rooms!;
  const here = rooms.find((r) => r.dx === 0 && r.dy === 0)!;
  const cells = (local.flat ? rooms : [])
    .filter((r) => Math.abs(r.dx) <= 2 && Math.abs(r.dy) <= 2)
    .map((r) => {
      const x = (r.dx + 2) * S;
      const y = (r.dy + 2) * S;
      const current = r === here;
      const barred = r.barred ?? [];
      const passages = [...r.exits, ...r.blocked, ...barred]
        .map((d) => {
          const [px, py, w, h] = [
            [18, -8, 24, 16],
            [52, 18, 16, 24],
            [18, 52, 24, 16],
            [-8, 18, 16, 24],
          ][d];
          return `<rect class="passage ${r.blocked.includes(d) ? 'fallen' : barred.includes(d) ? 'barred' : ''}" x="${x + px}" y="${y + py}" width="${w}" height="${h}"/>`;
        })
        .join('');
      return `<g class="room ${current ? 'here' : ''}" ${current && r.landmark !== null ? 'data-act="inspect" role="button" tabindex="0"' : ''}><rect class="floor" x="${x + 4}" y="${y + 4}" width="52" height="52" rx="3"/>${passages}${
        r.landmark === null ? '' : iconAt(r.landmark, x + 6, y + 6, 48)
      }${r.sprung ? `<svg x="${x + 6}" y="${y + 34}" width="20" height="20" viewBox="0 0 48 48">${art.trap}</svg>` : ''}</g>`;
    })
    .join('');
  const { landmark } = here;
  const fallen = here.blocked.length ? `<p class="here-name"><strong>${here.blocked.map((d) => art.DIR_NAMES[d]).join(', ')} 통로가 무너졌다</strong></p>` : '';
  const flatView = () => `<svg class="dark" viewBox="0 0 300 300" role="img" aria-label="지나온 방"><defs><radialGradient id="glow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>${cells}<circle cx="150" cy="150" r="95" fill="url(#glow)" pointer-events="none"/><svg x="152" y="146" width="28" height="28" viewBox="0 0 48 48">${art.pawn}</svg></svg>`;
  // 어떤 물건이 단서인지는 화면에서 알려 주지 않는다. 두 사람이 스스로 알아내야 한다.
  return `<main class="walk" data-landmark="${landmark ?? ''}" data-close="${local.close}" data-lock="${view.lock ?? ''}">
    ${!local.flat ? '<div class="viewport"></div>' : local.close && landmark !== null ? `<img class="dark" data-act="inspect" src="${art.portrait(landmark)}" alt="방에 있는 가구">` : flatView()}
    ${fallen}
    ${view.lock === undefined ? '' : `<div class="plate" role="img" aria-label="자물쇠">${art.key(view.lock, true)}</div>`}
    <div class="dpad">${DIRS.map((d) => `<button data-act="move" data-dir="${d}" data-blocked="${here.blocked.includes(d)}" data-barred="${here.barred?.includes(d) ?? false}" ${here.exits.includes(d) ? '' : 'disabled'}>${art.arrow(d)}</button>`).join('')}</div>
  </main>`;
}

function board(map: FullMap & Partial<GuideMap>, opts: { marker?: number | null; pin?: number | null; trail?: number[] }): string {
  const S = 40;
  const at = (cell: number) => [(cell % map.cols) * S, Math.floor(cell / map.cols) * S];
  const walls: string[] = [];
  const cells = map.exits
    .map((exits, cell) => {
      const [x, y] = at(cell);
      if (map.torn?.includes(cell)) return `<g data-cell="${cell}" data-exits="" data-trap="false" data-landmark="" data-torn="true"><rect class="tile torn" x="${x}" y="${y}" width="${S}" height="${S}"/></g>`;
      if (!(exits & 2) && !map.torn?.includes(cell + 1)) walls.push(`M${x + S} ${y}v${S}`);
      if (!(exits & 4) && !map.torn?.includes(cell + map.cols)) walls.push(`M${x} ${y + S}h${S}`);
      const trap = map.traps.includes(cell);
      const sprung = map.sprung.includes(cell);
      const mark = map.landmarks[cell];
      return `<g data-cell="${cell}" data-exits="${exits}" data-trap="${trap && !sprung}" data-landmark="${mark ?? ''}" ${opts.trail ? '' : 'data-act="pin"'}><rect class="tile ${trap ? (sprung ? 'sprung' : 'danger') : ''}" x="${x}" y="${y}" width="${S}" height="${S}"/>${
        mark === null ? '' : iconAt(mark, x + 3, y + 2, 35)
      }${trap ? `<svg x="${x + 6}" y="${y + 5}" width="28" height="28" viewBox="0 0 48 48">${art.trap}</svg>` : ''}</g>`;
    })
    .join('');
  const fallen = map.exits
    .map((_, cell) => {
      const [x, y] = at(cell);
      const bits = map.rubble?.[cell] ?? 0;
      return `${bits & 2 ? `M${x + S - 6} ${y + 14}l12 12m0-12l-12 12` : ''}${bits & 4 ? `M${x + 14} ${y + S - 6}l12 12m0-12l-12 12` : ''}`;
    })
    .join('');
  const doors = map.doors
    .map((cell, i) => {
      const [x, y] = at(cell);
      return `<g class="gate" data-door="${cell}"><rect x="${x + 8}" y="${y + S - 5}" width="24" height="10" rx="2"/><text x="${x + 20}" y="${y + S + 3}">${i + 1}</text></g>`;
    })
    .join('');
  const token = (cell: number, cls: string, body: string) => {
    const [x, y] = at(cell);
    return `<svg class="${cls}" x="${x + 17}" y="${y + 1}" width="22" height="24" viewBox="0 0 48 48">${body}</svg>`;
  };
  const trail = opts.trail
    ? `<path class="trail" d="${art.trailParts(opts.trail, map.cols).map((part) => `M${part.map((c) => at(c).map((v) => v + S / 2).join(' ')).join('L')}`).join('')}"/><path class="fallen" d="${fallen}"/>`
    : '';
  const scraps = (map.scraps ?? []).map((cell) => (cell === null ? '' : `<g data-scrap="${cell}">${token(cell, 'scrap-mark', '<path d="M8 10l7 3 6-4 8 3 5-3 7 4-2 9 3 7-4 9-8-2-6 3-7-3-8 3-3-9 3-7z"/><path class="ink" d="M15 21h9v8h9M29 18l5 5m0-5-5 5"/>')}</g>`)).join('');
  const bars = (map.bars ?? [])
    .map(({ cell, dir, open }) => {
      const [x, y] = at(cell);
      const [cx, cy] = dir === 1 ? [x + S, y + S / 2] : [x + S / 2, y + S];
      return `<g class="bars ${open ? 'open' : ''}" data-bars="${cell}" data-dir="${dir}" data-open="${open}" transform="translate(${cx} ${cy}) rotate(${dir === 1 ? 90 : 0})"><path d="M-13 0h26M-10-6V6M-3.300-6V6M3.300-6V6M10-6V6"/></g>`;
    })
    .join('');
  const marker = opts.marker == null ? '' : token(opts.marker, 'marker live', art.pawn);
  const pin = opts.pin == null ? '' : token(opts.pin, 'pin', '<path d="M24 44C10 28 8 22 8 17a16 16 0 0 1 32 0c0 5-2 11-16 27z"/><circle cx="24" cy="17" r="6"/>');
  return `<svg class="plan" viewBox="-3 -3 ${map.cols * S + 6} ${map.rows * S + 9}" data-marker="${opts.marker ?? ''}">${cells}${trail}<path class="walls" d="M0 0h${map.cols * S}v${map.rows * S}H0z${walls.join('')}"/>${doors}${bars}${scraps}${pin}${marker}</svg>`;
}

/** 3D 판 위에는 같은 지도를 보이지 않게 얹어, 화면 읽기 도구로도 읽을 수 있게 한다. */
export const mapView = (local: LocalState, plan: string) => (local.flat ? plan : `<div class="viewport"><div class="unseen">${plan}</div></div>`);

function guide(view: GameView, local: LocalState): string {
  const map = view.map!;
  const picked = local.pin === null ? null : map.landmarks[local.pin];
  const live = map.marker !== null;
  const caption = live
    ? '말이 있는 곳이 실시간으로 보인다.'
    : local.pin === null
      ? '말이 어느 방에 있는지 모른다.'
      : picked === null
        ? '핀을 꽂은 방'
        : `<span>핀을 꽂은 방</span><img data-act="inspect" role="button" tabindex="0" src="${art.portrait(picked)}" alt="핀을 꽂은 방의 가구">`;
  const keys = map.keys
    .map((id, i) => `<button data-act="key" data-value="${i}" data-shape="${id}" aria-pressed="${local.key === i}" aria-label="${i + 1}번째 열쇠">${art.key(id)}</button>`)
    .join('');
  return `<main class="chart ${live ? '' : 'lost'}">${mapView(local, board(map, { marker: map.marker, pin: live ? null : local.pin }))}
    <div class="desk"><p class="caption">${caption}</p><button class="ring-toggle" data-act="ring" aria-expanded="${local.ring}">열쇠 꾸러미</button></div>
    <section class="keyring ${local.ring ? 'open' : ''}" aria-label="열쇠 꾸러미"><div class="keys">${keys}</div><div class="keyring-foot"><button class="ring-close" data-act="ring">접기</button><button class="primary" data-act="turn" ${local.key === null ? 'disabled' : ''}>자물쇠에 꽂기</button></div></section>
    ${local.close && picked !== null ? `<div class="closeup" data-act="inspect"><img src="${art.portrait(picked)}" alt="핀을 꽂은 방의 가구"></div>` : ''}</main>`;
}

const TURNS = { 1: '시계 방향으로 한 칸', 2: '정반대', 3: '시계 반대 방향으로 한 칸' };
const notes = (lines: string[], about = '해독서의 얼룩진 줄을 메운다') =>
  lines.length ? `<div class="paper notes"><h3>문틈에서 나온 쪽지 <small>${about}</small></h3>${lines.join('')}</div>` : '';
const smudge = '<span class="smudge">얼룩</span>';

function gearDevice(data: GearDevice, local: LocalState): string {
  return `<h2>태엽 자물쇠</h2><p>톱니 문양을 설명하고, 알려 준 방향으로 맞추자.</p>
  <div class="gears">${data.gears
    .map(
      (g, i) =>
        `<div class="gear-box" data-box="${g.glyph}" data-alloy="${g.metal}">${local.flat ? art.gear(g.metal, g.glyph, g.dir) : slot('gear', `gear${i}`, { glyph: g.glyph, metal: g.metal, dir: g.dir })}${DIRS.map(
          (d) => `<button class="d${d}" data-act="set" data-index="${i}" data-value="${d}" aria-pressed="${g.dir === d}">${art.arrow(d)}</button>`,
        ).join('')}<span class="metal">${art.METAL_NAMES[g.metal]}</span></div>`,
    )
    .join('')}</div>${notes(
    data.notes.map((n) => `<div data-note="${n.glyph}" data-like="${n.like}" data-turn="${n.turn}">${art.glyph(n.glyph)}<b>=</b>${art.glyph(n.like)}<span>에서 <b>${TURNS[n.turn]}</b></span></div>`),
  )}${lever(data.gears.every((g) => g.dir !== null))}`;
}

const lever = (enabled: boolean) =>
  `<button class="primary" data-act="lever" ${enabled ? '' : 'disabled'}>손잡이 당기기</button><p class="hint">부품을 맞추거나 손잡이를 당길 때마다 한 칸씩 다가온다.</p>`;

function gearDecoder(data: GearDecoder): string {
  const rules = [
    data.oppositeMetal === null ? '' : `<li data-opposite="${data.oppositeMetal}"><b>${art.METAL_NAMES[data.oppositeMetal]}</b> 톱니는 표와 <b>정반대</b> 방향이다.</li>`,
    data.extraTurnRow === null ? '' : `<li data-extra="${data.extraTurnRow}"><b>${['윗줄', '아랫줄'][data.extraTurnRow]}</b>의 톱니 두 개는 끝으로 <b>시계 방향 한 칸</b> 더 돌린다.</li>`,
  ].join('');
  return `<h2>태엽 해독서</h2><p>상대의 톱니에 새겨진 문양을 물어 찾자.</p><div class="paper"><div class="glyph-table">${data.table
    .map((r) => `<div data-glyph="${r.glyph}" data-dir="${r.dir ?? ''}">${art.glyph(r.glyph)}${r.dir === null ? smudge : art.arrow(r.dir)}</div>`)
    .join('')}</div>${rules && `<ol class="rules">${rules}</ol>`}</div>`;
}

function lampDevice(data: LampDevice, local: LocalState): string {
  return `<h2>등대 신호</h2><p>깜빡이는 길이와 등의 모양을 말해 주자.</p>
  <div class="lamps">${data.lamps
    .map(
      (l, i) =>
        `<div class="lamp-box" data-signal="${l.pattern.join('')}" data-angular="${l.square}">${local.flat ? art.lampArt(l.square) : slot('lamp', `lamp${i}`, { pattern: l.pattern.join(''), square: String(l.square), lens: l.lens })}<div class="lenses">${art.LENS_NAMES.map(
          (n, v) => `<button data-act="set" data-index="${i}" data-value="${v}" aria-pressed="${l.lens === v}">${art.lens(v)}<span>${n}</span></button>`,
        ).join('')}</div></div>`,
    )
    .join('')}</div>${notes(
    data.notes.map((n) => `<div data-note="${n.pattern.join('')}" data-like="${n.like.join('')}">${art.pulses(n.pattern)}<b>=</b>${art.pulses(n.like)}</div>`),
    '두 줄은 렌즈가 같다',
  )}${lever(data.lamps.every((l) => l.lens !== null))}`;
}

function lampDecoder(data: LampDecoder): string {
  const rules = [
    data.reversed ? '<li>이 저택의 신호는 <b>뒤에서부터</b> 읽는다.</li>' : '',
    data.squareReadsNext ? '<li><b>각진 등</b>은 찾은 줄의 <b>바로 아랫줄</b> 렌즈를 쓴다. 맨 아래라면 맨 윗줄로 간다.</li>' : '',
  ].join('');
  return `<h2>신호 해독서</h2><p>등불이 길게, 짧게 어떻게 깜빡이는지 물어보자.</p><div class="paper" data-reversed="${data.reversed}" data-next="${data.squareReadsNext}"><div class="signal-table">${data.table
    .map((r) => `<div data-pattern="${r.pattern.join('')}" data-lens="${r.lens ?? ''}">${art.pulses(r.pattern)}${r.lens === null ? smudge : `${art.lens(r.lens)}<span>${art.LENS_NAMES[r.lens]}</span>`}</div>`)
    .join('')}</div>${rules && `<ol class="rules">${rules}</ol>`}</div>`;
}

function door(view: GameView, local: LocalState): string {
  const { side, data } = view.puzzle!;
  const body =
    side === 'device'
      ? data.kind === 'gears'
        ? gearDevice(data, local)
        : lampDevice(data, local)
      : data.kind === 'gears'
        ? gearDecoder(data)
        : lampDecoder(data);
  return `<main class="puzzle">${body}</main>`;
}

function gettingReady(view: GameView, local: LocalState): string {
  const again = view.event?.kind === 'timeout';
  return `<main class="center final-gate">${local.flat ? '' : slot('clock', 'gate-clock', { hour: 0, minute: 0 }, 'tall')}<p class="hint">마지막 문</p><h2>자정의 시계</h2>
    <p>${again ? '종이 다시 감겼다. 문제도 새로 바뀌었다.' : `아낀 ${view.savedTurns}턴이 시간이 되었다.`}</p>
    <strong class="countdown">${FINAL_DOOR.seconds}<small>초</small>${view.bonusSeconds ? ` + ${view.bonusSeconds}<small>초</small>` : ''}</strong>
    <p>시계와 종탑이 한꺼번에 움직인다.<br>${
      view.role === 'mover' ? '당신은 시곗바늘을 맞추고, 상대에게 종의 순서를 읽어 준다.' : '당신은 종을 울리고, 상대에게 시각을 읽어 준다.'
    }</p>
    <p class="hint">틀리면 ${FINAL_DOOR.wrongAnswerSeconds}초가 사라진다.</p>${readyButton(view, '시작하기', local.solo)}</main>`;
}

const timeOf = (hour: number, minute: number) => `${hour === 0 ? 12 : hour}시 ${String(minute * 5).padStart(2, '0')}분`;

const timer = '<div class="timer"><b id="timer"></b><span class="bar"><i id="timer-bar"></i></span></div>';

function final(view: GameView, local: LocalState): string {
  if (view.sluice) return `${timer}${flood.sluice(view.sluice, local)}`;
  if (!view.final) return `${timer}<main class="center"><h2>시간이 멈췄다</h2><p>상대가 돌아오면 바로 이어진다.</p></main>`;
  const solved = (text: string) => `<p class="solved">${text}</p>`;
  let mine: string;
  let theirs: string;
  if (view.final.side === 'clock') {
    const { clock, bells } = view.final;
    const face = Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      const [x, y] = [100 + Math.sin(a) * 77, 100 - Math.cos(a) * 77];
      return `<g class="numeral" role="button" tabindex="0" aria-label="${local.hand === 'hour' ? `${i || 12}시` : `${i * 5}분`}" data-act="hand" data-value="${i}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="19"/><text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}">${local.hand === 'hour' ? i || 12 : i * 5}</text></g>`;
    }).join('');
    mine = clock.done
      ? solved('시계가 맞았다')
      : `<div class="clock" data-emblem="${clock.moth}" data-lean="${clock.pendulum}" data-hour="${clock.hour}" data-minute="${clock.minute}">
        <div class="dial-box">${local.flat ? '' : slot('clock', 'clock', { hour: clock.hour, minute: clock.minute, hand: local.hand }, 'fill')}<svg viewBox="0 0 200 200" class="dial"><circle class="face" cx="100" cy="100" r="98"/>${face}<path class="hand-h ${local.hand === 'hour' ? 'on' : ''}" d="M100 100V62" transform="rotate(${clock.hour * 30} 100 100)"/><path class="hand-m ${local.hand === 'minute' ? 'on' : ''}" d="M100 100V46" transform="rotate(${clock.minute * 30} 100 100)"/><circle class="pivot" cx="100" cy="100" r="5"/></svg></div>
        <div class="clock-side"><figure>${local.flat ? art.moth(clock.moth) : slot('moth', `moth${clock.moth}`, { moth: clock.moth })}<figcaption>나방 문양</figcaption></figure>
        <figure>${local.flat ? `<svg viewBox="0 0 48 48" class="art"><path d="M8 5h32M24 5 ${clock.pendulum === 'left' ? 11 : 37} 36"/><circle class="f" cx="${clock.pendulum === 'left' ? 11 : 37}" cy="37" r="6"/></svg>` : slot('pendulum', 'pendulum', { pendulum: clock.pendulum })}<figcaption>추가 멈춘 쪽</figcaption></figure></div></div>
        <div class="hands"><button data-act="pick" data-value="hour" aria-pressed="${local.hand === 'hour'}">시침</button><button data-act="pick" data-value="minute" aria-pressed="${local.hand === 'minute'}">분침</button><button class="primary" data-act="clock">${timeOf(clock.hour, clock.minute)} 확정</button></div>`;
    theirs = bells.done
      ? solved('종이 모두 울렸다')
      : `<div class="paper"><h3>종의 순서 <small>상대에게 벽지 무늬를 묻자</small></h3><div class="bell-table">${bells.table
          .map((r) => `<div data-wallpaper="${r.wallpaper}" data-order="${r.order.join('')}">${art.wallpaper(r.wallpaper)}<ol>${r.order.map((b) => `<li>${art.BELL_NAMES[b]}</li>`).join('')}</ol></div>`)
          .join('')}</div></div>`;
  } else {
    const { clock, bells } = view.final;
    mine = bells.done
      ? solved('종이 모두 울렸다')
      : `<div class="belfry" data-wallpaper="${bells.wallpaper}" data-round="${bells.round}" data-rung="${bells.rung.length}"><div class="wall">${art.wallpaper(bells.wallpaper)}<p>종탑의 벽지<br><small>${bells.rounds}번 가운데 ${bells.round + 1}번째</small></p></div>
        <div class="bells">${art.BELL_NAMES.map((n, b) => `<button data-act="bell" data-value="${b}" ${bells.rung.includes(b) ? 'disabled' : ''}>${local.flat ? art.bell(b) : slot('bell', `bell${b}`, { bell: b, rung: String(bells.rung.includes(b)) })}<span>${n}</span></button>`).join('')}</div></div>`;
    theirs = clock.done
      ? solved('시계가 맞았다')
      : `<div class="paper"><h3>시각표 <small>상대에게 나방 문양을 묻자</small></h3><div class="moth-table">${clock.table
          .map((r) => `<div data-moth="${r.moth}" data-hour="${r.hour}" data-minute="${r.minute}">${art.moth(r.moth)}<b>${timeOf(r.hour, r.minute)}</b></div>`)
          .join('')}</div>${
          clock.oppositeSide
            ? `<p class="rules" data-opposite="${clock.oppositeSide}">추가 <b>${clock.oppositeSide === 'left' ? '왼쪽' : '오른쪽'}</b>에 멈춰 있으면 시침만 <b>정반대</b>로 돌린다. (6시간 차이)</p>`
            : ''
        }</div>`;
  }
  return `${timer}<main class="last">${mine}${theirs}</main>`;
}

const row = (name: string, value: string) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
/** 끝난 뒤 다음에 할 장을 고른다. 두 사람이 같은 것을 고르면 시작한다. */
function next(view: GameView, local: LocalState): string {
  const { me, partner } = view.pick;
  const other = (3 - view.chapter) as Chapter;
  const again = view.phase === 'lost' ? '다시 도전하기' : view.chapter === 1 ? '역할 바꿔 다시 하기' : '온실을 바꿔 다시 하기';
  const go = `${other}장 ${CHAPTERS[other].name}${other === 2 ? '으로' : '로'}`;
  const first = view.phase === 'won' && view.chapter === 1 ? other : view.chapter;
  const button = (c: Chapter) => `<button class="${c === first ? 'primary' : ''}" data-act="ready" data-chapter="${c}" ${me === c ? 'disabled' : ''}>${c === view.chapter ? again : go}</button>`;
  const picked = (c: Chapter) => (c === view.chapter ? again : go);
  const hint = local.solo ? '' : partner ? `상대는 “${picked(partner)}”를 골랐다.` : me ? '상대가 고르기를 기다리는 중' : '두 사람이 같은 것을 고르면 시작한다.';
  return `${button(first)}${button((3 - first) as Chapter)}${hint && `<p class="hint">${hint}</p>`}${leave}`;
}

const statRows = (r: ResultStats) =>
  row('걸린 시간', clockText(r.seconds)) + row('남은 하트', `${r.hearts} / ${r.maxHearts}`) + row('이동', `${r.moves}칸`);
const tailRows = (r: ResultStats) =>
  row('집주인에게 잡힘', `${r.catches}번`) + row('시간 초과', `${r.timeouts}번`) + row('아낀 턴', `${r.savedTurns}턴 (+${r.bonusSeconds}초)`) + row('문이 열린 순간', `${r.finalSecondsLeft}초 남음`);

function won(view: GameView, local: LocalState): string {
  const r = view.result ?? view.ending!;
  const head = `<p class="escaped">탈출 성공 <span lang="en">${view.difficulty}</span></p><h2>${r.title}</h2><p>${r.line}</p>`;
  if (view.ending) {
    return `<main class="result">${local.flat ? '' : '<div class="viewport garden-end"></div>'}${head}${flood.diaryBook(view.ending.pages)}
    <dl>${statRows(r)}${row('돌린 밸브', `${view.ending.valves}번`)}${row('물에 휩쓸림', `${r.trapsHit}번`)}${tailRows(r)}</dl>${next(view, local)}</main>`;
  }
  const { map, trail } = view.result!;
  return `<main class="result">${head}
    ${mapView(local, board(map, { trail }))}<p class="hint">둘이 지나온 길과, 숨어 있던 함정</p>
    <dl>${statRows(r)}${row('밟은 함정', `${r.trapsHit}개`)}${tailRows(r)}</dl>
    ${next(view, local)}</main>`;
}

const lost = (view: GameView, local: LocalState) =>
  `<main class="center">${local.flat ? art.landlord : slot('landlord', 'landlord', {}, 'tall big')}<h2>자정이 되었다</h2><p>${view.chapter === 2 ? '“밖에는 아직 물이 깊습니다. 이리 오시지요.”' : '“늦었군요. 방은 많으니 천천히 쉬다 가시지요.”'}</p><p class="hint">같은 역할로, 새 지도에서 다시 시작한다.</p>${next(view, local)}</main>`;

export function game(view: GameView, local: LocalState): string {
  const banner =
    view.partner.joined && !view.partner.online
      ? view.rejoinRequest
        ? '<div class="banner" role="alertdialog" aria-label="재입장 요청"><p>새 기기가 상대의 자리로 들어오려고 해요.</p><button class="primary" data-act="admit">상대가 맞아요</button><button data-act="deny">아니에요</button></div>'
        : '<div class="banner" role="alert"><p>상대의 연결이 끊겼다. 돌아올 때까지 잠시 멈춘다.</p></div>'
      : '';
  switch (view.phase) {
    case 'lobby':
      return banner + lobby(view, local);
    case 'won':
      return banner + won(view, local);
    case 'lost':
      return banner + lost(view, local);
    case 'explore':
      return header(view, local) + banner + (view.chapter === 2 ? flood.explore(view, local) : view.role === 'mover' ? explore(view, local) : guide(view, local));
    case 'door':
      return header(view, local) + banner + (view.diary ? flood.diary(view.diary, local) : door(view, local));
    case 'page':
      return header(view, local) + banner + flood.page(view, local);
    case 'ready':
      return header(view, local) + banner + (view.chapter === 2 ? flood.gettingReady(view, local) : gettingReady(view, local));
    case 'final':
      return header(view, local) + banner + final(view, local);
  }
}
