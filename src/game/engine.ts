import { DIFFICULTIES, FINAL_DOOR, MAP, type Difficulty } from '../shared/config';
import type { Action, Dir, EventKind, Phase, Role, Seat } from '../shared/protocol';
import { generateMansion, neighbor, safeSteps, type Mansion } from './map';
import {
  BELLS,
  LENSES,
  makeFinal,
  makeGears,
  makeLamps,
  solveBells,
  solveClock,
  solveGears,
  solveLamps,
  type FinalPuzzle,
  type GearPuzzle,
  type LampPuzzle,
} from './puzzles';
import { makeRng } from './rng';

export interface Stats {
  moves: number;
  trapsHit: number;
  catches: number;
  timeouts: number;
  startedAt: number;
  endedAt: number;
}

export interface GameState {
  difficulty: Difficulty;
  round: number;
  seed: number;
  moverSeat: Seat;
  phase: Phase;
  ready: [boolean, boolean];
  map: Mansion;
  pos: number;
  /** 안내 담당이 마지막으로 확인한 위치 */
  marker: number;
  visited: number[];
  trail: number[];
  sprung: number[];
  hearts: number;
  section: number;
  gap: number;
  gapMax: number;
  caughtHere: boolean;
  savedTurns: number;
  bonusSeconds: number;
  gears: GearPuzzle;
  lamps: LampPuzzle;
  final: FinalPuzzle;
  /** 흐르는 중이면 endsAt, 멈췄으면 remainingMs를 쓴다 */
  timer: { endsAt: number | null; remainingMs: number };
  event: { id: number; kind: EventKind } | null;
  stats: Stats;
}

export const roleOf = (state: GameState, seat: Seat): Role => (state.moverSeat === seat ? 'mover' : 'guide');
export const deviceRole = (section: number): Role => (section === 0 ? 'mover' : 'guide');
const config = (state: GameState) => DIFFICULTIES[state.difficulty];

/** 문을 여는 데 꼭 필요한 조작 수: 부품마다 한 번 + 손잡이 한 번 */
export function doorOperations(state: GameState, section: number): number {
  if (section === 0) return state.gears.device.gears.length + 1;
  if (section === 1) return state.lamps.device.lamps.length + 1;
  return 0;
}

function buildRound(difficulty: Difficulty, seed: number, round: number, moverSeat: Seat): GameState {
  const rng = makeRng(seed);
  const settings = DIFFICULTIES[difficulty];
  const map = generateMansion(rng, settings);
  const state: GameState = {
    difficulty,
    round,
    seed,
    moverSeat,
    phase: 'lobby',
    ready: [false, false],
    map,
    pos: map.entries[0],
    marker: map.entries[0],
    visited: [map.entries[0]],
    trail: [map.entries[0]],
    sprung: [],
    hearts: settings.hearts,
    section: 0,
    gap: 0,
    gapMax: 0,
    caughtHere: false,
    savedTurns: 0,
    bonusSeconds: 0,
    gears: makeGears(rng, settings),
    lamps: makeLamps(rng, settings),
    final: makeFinal(rng, settings),
    timer: { endsAt: null, remainingMs: 0 },
    event: null,
    stats: { moves: 0, trapsHit: 0, catches: 0, timeouts: 0, startedAt: 0, endedAt: 0 },
  };
  resetGap(state);
  return state;
}

export const createGame = (difficulty: Difficulty, seed: number) => buildRound(difficulty, seed, 1, 0);

/** 다음 상태를 돌려준다. 할 수 없는 행동이면 null. 원래 상태는 바꾸지 않는다. */
export function act(current: GameState, seat: Seat, action: Action, now: number, nextSeed: number): GameState | null {
  const state = structuredClone(current);
  return apply(state, seat, action, now, nextSeed);
}

function apply(state: GameState, seat: Seat, action: Action, now: number, nextSeed: number): GameState | null {
  const role = roleOf(state, seat);
  switch (action.t) {
    case 'ready':
      return readyUp(state, seat, now, nextSeed);
    case 'move':
      return role === 'mover' && state.phase === 'explore' ? move(state, action.dir) : null;
    case 'set':
      return state.phase === 'door' && role === deviceRole(state.section) ? setPart(state, action.index, action.value) : null;
    case 'lever':
      return state.phase === 'door' && role === deviceRole(state.section) ? pullLever(state) : null;
    case 'hand':
    case 'clock':
      return running(state, now) && role === 'mover' && !state.final.clock.done ? useClock(state, action, now, nextSeed) : null;
    case 'bell':
      return running(state, now) && role === 'guide' && !state.final.bells.done ? ringBell(state, action.bell, now, nextSeed) : null;
    default:
      return null;
  }
}

const running = (state: GameState, now: number) =>
  state.phase === 'final' && state.timer.endsAt !== null && state.timer.endsAt > now;

function readyUp(state: GameState, seat: Seat, now: number, nextSeed: number): GameState | null {
  if (state.phase === 'explore' || state.phase === 'door' || state.phase === 'final') return null;
  if (state.ready[seat]) return null;
  state.ready[seat] = true;
  if (!state.ready[0] || !state.ready[1]) return state;
  state.ready = [false, false];

  if (state.phase === 'lobby') {
    state.phase = 'explore';
    state.stats.startedAt = now;
    return state;
  }
  if (state.phase === 'ready') {
    state.phase = 'final';
    const ms = (FINAL_DOOR.seconds + state.bonusSeconds) * 1000;
    state.timer = { endsAt: now + ms, remainingMs: ms };
    return state;
  }
  // 탈출했으면 역할을 바꾸고, 실패했으면 같은 역할로 새 지도에서 시작한다.
  const moverSeat = (state.phase === 'won' ? 1 - state.moverSeat : state.moverSeat) as Seat;
  return buildRound(state.difficulty, nextSeed, state.round + 1, moverSeat);
}

function emit(state: GameState, kind: EventKind): void {
  state.event = { id: (state.event?.id ?? 0) + 1, kind };
}

function resetGap(state: GameState): void {
  state.gap =
    safeSteps(state.map, state.pos, state.section, state.sprung) +
    doorOperations(state, state.section) +
    config(state).slackTurns;
  state.gapMax = state.gap;
}

function loseHeart(state: GameState): void {
  state.hearts -= 1;
  if (state.hearts > 0) return;
  state.phase = 'lost';
  state.ready = [false, false];
}

/** 추격자가 한 칸 다가온다. alreadyHurt면 이번 행동에서 하트를 또 잃지 않는다. */
function chase(state: GameState, alreadyHurt = false): void {
  state.gap -= 1;
  if (state.gap > 0) return;
  state.caughtHere = true;
  state.stats.catches += 1;
  if (!alreadyHurt) loseHeart(state);
  if (state.phase !== 'lost') resetGap(state);
  emit(state, 'caught');
}

function move(state: GameState, dir: Dir): GameState | null {
  if (![0, 1, 2, 3].includes(dir) || !(state.map.exits[state.pos] & (1 << dir))) return null;
  state.pos = neighbor(state.pos, dir);
  state.stats.moves += 1;
  state.trail.push(state.pos);
  if (!state.visited.includes(state.pos)) state.visited.push(state.pos);

  const trapped = state.map.traps.includes(state.pos) && !state.sprung.includes(state.pos);
  if (trapped) {
    state.sprung.push(state.pos);
    state.stats.trapsHit += 1;
    emit(state, 'trap');
    loseHeart(state);
    if (state.phase === 'lost') return state;
  }
  // 마지막 문에 닿으면 추격자는 더 움직이지 않는다.
  if (state.pos === state.map.doors[MAP.sections - 1]) {
    state.gap -= 1;
    bankTurns(state);
    state.bonusSeconds = Math.min(FINAL_DOOR.maxBonusSeconds, state.savedTurns * config(state).secondsPerSavedTurn);
    state.marker = state.pos;
    state.phase = 'ready';
    return state;
  }
  chase(state, trapped);
  if (state.phase !== 'lost' && state.pos === state.map.doors[state.section]) {
    state.phase = 'door';
    state.marker = state.pos;
  }
  return state;
}

function bankTurns(state: GameState): void {
  if (!state.caughtHere) state.savedTurns += Math.max(0, state.gap);
}

function setPart(state: GameState, index: number, value: number): GameState | null {
  if (!Number.isInteger(index) || !Number.isInteger(value) || value < 0) return null;
  if (state.section === 0) {
    const gear = state.gears.device.gears[index];
    if (!gear || value > 3 || gear.dir === value) return null;
    gear.dir = value as Dir;
  } else {
    const lamp = state.lamps.device.lamps[index];
    if (!lamp || value >= LENSES || lamp.lens === value) return null;
    lamp.lens = value;
  }
  chase(state);
  return state;
}

function pullLever(state: GameState): GameState | null {
  const given = state.section === 0 ? state.gears.device.gears.map((g) => g.dir) : state.lamps.device.lamps.map((l) => l.lens);
  if (given.includes(null)) return null;
  const answer: number[] = state.section === 0 ? solveGears(state.gears) : solveLamps(state.lamps);
  if (!answer.every((value, i) => value === given[i])) {
    emit(state, 'wrong');
    chase(state);
    return state;
  }
  state.gap -= 1;
  bankTurns(state);
  state.pos = state.map.doors[state.section] + state.map.cols;
  state.section += 1;
  state.caughtHere = false;
  state.marker = state.pos;
  state.visited.push(state.pos);
  state.trail.push(state.pos);
  state.phase = 'explore';
  resetGap(state);
  emit(state, 'door');
  return state;
}

function wrongFinal(state: GameState, now: number, nextSeed: number): GameState {
  state.timer.endsAt! -= FINAL_DOOR.wrongAnswerSeconds * 1000;
  emit(state, 'finalWrong');
  return expire(state, now, nextSeed) ?? state;
}

function useClock(state: GameState, action: Extract<Action, { t: 'hand' | 'clock' }>, now: number, nextSeed: number): GameState | null {
  const { clock } = state.final;
  if (action.t === 'hand') {
    if (!Number.isInteger(action.value) || action.value < 0 || action.value > 11) return null;
    if (action.hand !== 'hour' && action.hand !== 'minute') return null;
    clock[action.hand] = action.value;
    return state;
  }
  const answer = solveClock(state.final);
  if (clock.hour !== answer.hour || clock.minute !== answer.minute) return wrongFinal(state, now, nextSeed);
  clock.done = true;
  return finishHalf(state, now);
}

function ringBell(state: GameState, bell: number, now: number, nextSeed: number): GameState | null {
  const { bells } = state.final;
  if (!Number.isInteger(bell) || bell < 0 || bell >= BELLS || bells.rung.includes(bell)) return null;
  bells.rung.push(bell);
  if (bells.rung.length < BELLS) return state;
  const correct = solveBells(state.final, bells.round).every((b, i) => b === bells.rung[i]);
  bells.rung = [];
  if (!correct) return wrongFinal(state, now, nextSeed);
  bells.round += 1;
  if (bells.round < bells.wallpapers.length) return state;
  bells.done = true;
  return finishHalf(state, now);
}

function finishHalf(state: GameState, now: number): GameState {
  if (!state.final.clock.done || !state.final.bells.done) {
    emit(state, 'halfDone');
    return state;
  }
  state.phase = 'won';
  state.ready = [false, false];
  state.timer = { endsAt: null, remainingMs: Math.max(0, state.timer.endsAt! - now) };
  state.stats.endedAt = now;
  return state;
}

/** 시간이 다 됐으면 하트를 하나 잃고, 새 퍼즐로 마지막 문 앞에 다시 선다. */
export function expire(current: GameState, now: number, nextSeed: number): GameState | null {
  if (current.phase !== 'final' || current.timer.endsAt === null || current.timer.endsAt > now) return null;
  const state = structuredClone(current);
  state.stats.timeouts += 1;
  state.timer = { endsAt: null, remainingMs: 0 };
  state.phase = 'ready';
  state.ready = [false, false];
  state.final = makeFinal(makeRng(nextSeed), config(state));
  loseHeart(state);
  emit(state, 'timeout');
  return state;
}

/** 두 사람이 모두 연결돼 있을 때만 마지막 문의 시간이 흐른다. */
export function setPaused(current: GameState, paused: boolean, now: number): GameState | null {
  if (current.phase !== 'final' || (current.timer.endsAt === null) === paused) return null;
  const state = structuredClone(current);
  state.timer = paused
    ? { endsAt: null, remainingMs: Math.max(1, state.timer.endsAt! - now) }
    : { endsAt: now + state.timer.remainingMs, remainingMs: state.timer.remainingMs };
  return state;
}
