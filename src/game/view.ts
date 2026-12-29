import { DIFFICULTIES, RANKS } from '../shared/config';
import type { Dir, FinalView, FullMap, GuideMap, GameResult, GameView, PuzzleView, ResultStats, RoomCell, Seat } from '../shared/protocol';
import { roleOf, type Core } from './core';
import { barredExits, deviceRole, lockAt, type GameState } from './engine';
import { DIRS, openExits } from './map';

export interface Presence {
  code: string;
  joined: [boolean, boolean];
  online: [boolean, boolean];
  rejoinRequest: boolean;
}

/** 뒤집힌 지도에서는 이동 담당의 방향이 안내 담당과 반대다. */
export function toMansionDir(state: Core, dir: Dir): Dir {
  return DIFFICULTIES[state.difficulty].flippedView ? (((dir + 2) % 4) as Dir) : dir;
}

function moverRooms(state: GameState): RoomCell[] {
  const { map, pos, section } = state;
  const { cols } = map;
  const size = map.exits.length / map.entries.length;
  const open = openExits(map);
  const dirsOf = (bits: number) => DIRS.filter((dir) => bits & (1 << dir)).map((dir) => toMansionDir(state, dir)).sort();
  const sign = DIFFICULTIES[state.difficulty].flippedView ? -1 : 1;
  return state.visited
    .filter((cell) => Math.floor(cell / size) === section)
    .map((cell) => ({
      dx: sign * ((cell % cols) - (pos % cols)) + 0,
      dy: sign * (Math.floor(cell / cols) - Math.floor(pos / cols)) + 0,
      exits: dirsOf(open[cell] & ~barredExits(state, cell)),
      blocked: dirsOf(map.rubble[cell]),
      landmark: map.landmarks[cell],
      sprung: state.sprung.includes(cell),
      barred: dirsOf(barredExits(state, cell)),
    }));
}

/** 저택 전체의 지도. 말이 출발한 방과 무너진 통로는 넣지 않는다. */
function fullMap(state: GameState): FullMap {
  const { cols, rows, exits, landmarks, traps, doors } = state.map;
  return { cols, rows, exits, landmarks, traps, sprung: state.sprung, doors };
}

/** 안내 담당의 지도. 조각을 줍기 전에는 찢겨 나간 방에 무엇이 있는지 보내지 않는다. */
function guideMap(state: GameState): GuideMap {
  const { map } = state;
  const size = map.exits.length / map.entries.length;
  const torn = map.torn.filter((cell) => !state.scraps[Math.floor(cell / size)]);
  const gone = new Set(torn);
  const full = fullMap(state);
  return {
    ...full,
    exits: full.exits.map((bits, cell) => (gone.has(cell) ? 0 : bits)),
    landmarks: full.landmarks.map((id, cell) => (gone.has(cell) ? null : id)),
    traps: full.traps.filter((cell) => !gone.has(cell)),
    marker: DIFFICULTIES[state.difficulty].guideSeesPosition ? state.pos : null,
    torn,
    scraps: map.scraps.map((cell, i) => (state.scraps[i] ? null : cell)),
    bars: state.locks.map(({ cell, dir, open }) => ({ cell, dir, open })),
    keys: state.keyrings[state.section],
  };
}

function puzzleView(state: GameState, seat: Seat): PuzzleView {
  const puzzle = state.section === 0 ? state.gears : state.lamps;
  return roleOf(state, seat) === deviceRole(state.section)
    ? { side: 'device', data: puzzle.device }
    : { side: 'decoder', data: puzzle.decoder };
}

function finalView(state: GameState, seat: Seat): FinalView {
  const { clock, clockDecoder, bells, bellDecoder } = state.final;
  if (roleOf(state, seat) === 'mover') return { side: 'clock', clock, bells: { ...bellDecoder, done: bells.done } };
  return {
    side: 'bells',
    clock: { ...clockDecoder, done: clock.done },
    bells: {
      wallpaper: bells.wallpapers[Math.min(bells.round, bells.wallpapers.length - 1)],
      rung: bells.rung,
      round: bells.round,
      rounds: bells.wallpapers.length,
      done: bells.done,
    },
  };
}

/** 어느 장이든 결과 화면에 나오는 기록 */
export function resultStats(state: Core, ranks: typeof RANKS): ResultStats {
  const maxHearts = DIFFICULTIES[state.difficulty].hearts;
  const rank = ranks.find((r) => maxHearts - state.hearts <= r.maxHeartsLost)!;
  return {
    title: rank.title,
    line: rank.line,
    seconds: Math.round((state.stats.endedAt - state.stats.startedAt) / 1000),
    moves: state.stats.moves,
    hearts: state.hearts,
    maxHearts,
    trapsHit: state.stats.trapsHit,
    catches: state.stats.catches,
    timeouts: state.stats.timeouts,
    savedTurns: state.savedTurns,
    bonusSeconds: state.bonusSeconds,
    finalSecondsLeft: Math.floor(state.timer.remainingMs / 1000),
  };
}

const result = (state: GameState): GameResult => ({ ...resultStats(state, RANKS), map: { ...fullMap(state), rubble: state.map.rubble }, trail: state.trail });

/** 어느 장이든 두 사람에게 똑같이 보내는 정보 */
export function baseView(state: Core, seat: Seat, presence: Presence, now: number): GameView {
  const other = (1 - seat) as Seat;
  const view: GameView = {
    chapter: state.chapter,
    code: presence.code,
    seat,
    role: roleOf(state, seat),
    difficulty: state.difficulty,
    phase: state.phase,
    round: state.round,
    section: state.section,
    hearts: state.hearts,
    maxHearts: DIFFICULTIES[state.difficulty].hearts,
    gap: state.gap,
    gapMax: state.gapMax,
    savedTurns: state.savedTurns,
    bonusSeconds: state.bonusSeconds,
    ready: { me: state.ready[seat], partner: state.ready[other] },
    pick: { me: state.pick[seat], partner: state.pick[other] },
    partner: { joined: presence.joined[other], online: presence.online[other] },
    rejoinRequest: presence.rejoinRequest,
    event: state.event && { id: state.event.id, kind: state.event.kind, ...(state.event.by === undefined ? {} : { mine: state.event.by === seat }) },
  };
  if (state.phase === 'final') {
    const paused = state.timer.endsAt === null;
    view.timer = { paused, remainingMs: paused ? state.timer.remainingMs : Math.max(0, state.timer.endsAt! - now) };
  }
  return view;
}

/** 한 자리에 보낼 정보. 상대 역할만 알아야 하는 것은 여기서 아예 넣지 않는다. */
export function mansionView(state: GameState, seat: Seat, presence: Presence, now: number): GameView {
  const view = baseView(state, seat, presence, now);
  const { role } = view;
  if (state.phase === 'explore') {
    if (role === 'mover') {
      view.rooms = moverRooms(state);
      view.lock = lockAt(state)?.key;
    } else view.map = guideMap(state);
  }
  if (state.phase === 'door') view.puzzle = puzzleView(state, seat);
  // 멈춘 동안 풀지 못하도록 퍼즐을 보내지 않는다.
  if (view.timer && !view.timer.paused) view.final = finalView(state, seat);
  if (state.phase === 'won') view.result = result(state);
  return view;
}
