import { DIFFICULTIES, MAP, RULES_VERSION, WRONG_KEY_TURNS, type Difficulty } from '../shared/config';
import { KEY_SHAPES, similarKeys } from '../shared/keys';
import type { Action, Dir, Role, Seat } from '../shared/protocol';
import { bankTurns, chase as chaseCore, emit, finishHalf, freshCore, loseHeart, pressReady, reachFinal, roleOf, running, startFinal, timeUp, wrongFinal, type Core } from './core';
import { generateMansion, neighbor, openExits, safeSteps, type Mansion } from './map';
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
import { int, makeRng, shuffle, type Rng } from './rng';

/** 쇠창살의 자물쇠. cell에서 dir 쪽 통로를 막고 있다. */
export interface Lock {
  section: number;
  cell: number;
  dir: Dir;
  /** 맞는 열쇠의 생김새 */
  key: number;
  open: boolean;
}

/** 1장의 상태 */
export interface GameState extends Core {
  chapter: 1;
  map: Mansion;
  pos: number;
  visited: number[];
  trail: number[];
  sprung: number[];
  /** 구역마다 지도 조각을 주웠는지 */
  scraps: boolean[];
  locks: Lock[];
  /** 구역마다 안내 담당이 쥔 열쇠들 */
  keyrings: number[][];
  gears: GearPuzzle;
  lamps: LampPuzzle;
  final: FinalPuzzle;
}

export const deviceRole = (section: number): Role => (section === 0 ? 'mover' : 'guide');
const config = (state: GameState) => DIFFICULTIES[state.difficulty];

/** 정답 열쇠와, 그 열쇠와 한 군데만 다른 열쇠들을 섞는다. */
function makeKeyring(rng: Rng, answers: number, size: number): { ring: number[]; keys: number[] } {
  const keys: number[] = [];
  while (keys.length < answers) {
    const key = int(rng, KEY_SHAPES);
    if (!keys.includes(key)) keys.push(key);
  }
  const ring = [...keys];
  for (let i = 0; ring.length < size; i++) {
    const near = shuffle(rng, similarKeys(keys[i % keys.length])).find((k) => !ring.includes(k));
    ring.push(near!);
  }
  return { keys, ring: shuffle(rng, ring) };
}

/** 지금 선 방에서 손이 닿는 잠긴 자물쇠 */
export const lockAt = (state: GameState): Lock | undefined =>
  state.locks.find((l) => !l.open && l.section === state.section && (l.cell === state.pos || neighbor(l.cell, l.dir) === state.pos));

/** 쇠창살이 내려온 통로의 비트 */
export function barredExits(state: GameState, cell: number): number {
  let bits = 0;
  for (const l of state.locks) {
    if (l.open) continue;
    if (l.cell === cell) bits |= 1 << l.dir;
    if (neighbor(l.cell, l.dir) === cell) bits |= 1 << ((l.dir + 2) % 4);
  }
  return bits;
}

/** 문을 여는 데 꼭 필요한 조작 수: 부품마다 한 번 + 손잡이 한 번 */
export function doorOperations(state: GameState, section: number): number {
  if (section === 0) return state.gears.device.gears.length + 1;
  if (section === 1) return state.lamps.device.lamps.length + 1;
  return 0;
}

export function buildRound(difficulty: Difficulty, seed: number, round: number, moverSeat: Seat): GameState {
  const rng = makeRng(seed);
  const settings = DIFFICULTIES[difficulty];
  const map = generateMansion(rng, settings);
  const rings = map.bars.map((bars) => makeKeyring(rng, bars.length, settings.keysOnRing));
  const state: GameState = {
    ...freshCore(),
    chapter: 1,
    rules: RULES_VERSION,
    difficulty,
    round,
    seed,
    moverSeat,
    map,
    pos: map.entries[0],
    visited: [map.entries[0]],
    trail: [map.entries[0]],
    sprung: [],
    scraps: map.scraps.map(() => false),
    locks: map.bars.flatMap((bars, section) => bars.map((bar, i) => ({ section, ...bar, key: rings[section].keys[i], open: false }))),
    keyrings: rings.map((r) => r.ring),
    hearts: settings.hearts,
    gears: makeGears(rng, settings),
    lamps: makeLamps(rng, settings),
    final: makeFinal(rng, settings),
  };
  resetGap(state);
  return state;
}

/** 다음 상태를 돌려준다. 할 수 없는 행동이면 null. 원래 상태는 바꾸지 않는다. */
export function act(current: GameState, seat: Seat, action: Action, now: number, nextSeed: number): GameState | null {
  const state = structuredClone(current);
  return apply(state, seat, action, now, nextSeed);
}

function apply(state: GameState, seat: Seat, action: Action, now: number, nextSeed: number): GameState | null {
  const role = roleOf(state, seat);
  switch (action.t) {
    case 'ready':
      return readyUp(state, seat, now);
    case 'move':
      return role === 'mover' && state.phase === 'explore' ? move(state, action.dir) : null;
    case 'key':
      return role === 'guide' && state.phase === 'explore' ? useKey(state, action.index) : null;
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

function readyUp(state: GameState, seat: Seat, now: number): GameState | null {
  if (state.phase !== 'lobby' && state.phase !== 'ready') return null;
  const both = pressReady(state, seat);
  if (!both) return both === null ? null : state;
  if (state.phase === 'ready') startFinal(state, now);
  else {
    state.phase = 'explore';
    state.stats.startedAt = now;
  }
  return state;
}

function resetGap(state: GameState): void {
  state.gap =
    safeSteps(state.map, state.pos, state.section, state.sprung) +
    doorOperations(state, state.section) +
    (state.phase === 'door' ? 0 : state.map.detours[state.section] + (state.locks.some((l) => l.section === state.section && l.open) ? 0 : 1)) +
    config(state).slackTurns;
  state.gapMax = state.gap;
}

const chase = (state: GameState, alreadyHurt = false) => chaseCore(state, resetGap, alreadyHurt);

function move(state: GameState, dir: Dir): GameState | null {
  if (![0, 1, 2, 3].includes(dir) || !(openExits(state.map)[state.pos] & ~barredExits(state, state.pos) & (1 << dir))) return null;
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
  if (state.pos === state.map.scraps[state.section] && !state.scraps[state.section]) {
    state.scraps[state.section] = true;
    emit(state, 'scrap');
  }
  // 마지막 문에 닿으면 추격자는 더 움직이지 않는다.
  if (state.pos === state.map.doors[MAP.sections - 1]) {
    reachFinal(state);
    return state;
  }
  chase(state, trapped);
  if (state.phase !== 'lost' && state.pos === state.map.doors[state.section]) {
    state.phase = 'door';
  }
  return state;
}

/** 안내 담당이 이동 담당 앞의 자물쇠에 열쇠를 꽂는다. */
function useKey(state: GameState, index: number): GameState | null {
  const key = state.keyrings[state.section][index];
  if (key === undefined) return null;
  const lock = lockAt(state);
  if (!lock) {
    emit(state, 'noLock');
    return state;
  }
  lock.open = lock.key === key;
  emit(state, lock.open ? 'unlock' : 'wrongKey');
  if (!lock.open) state.gap = Math.max(1, state.gap - (WRONG_KEY_TURNS - 1));
  chase(state);
  return state;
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
  state.section += 1;
  state.pos = state.map.entries[state.section];
  state.caughtHere = false;
  state.visited.push(state.pos);
  state.trail.push(state.pos);
  state.phase = 'explore';
  resetGap(state);
  emit(state, 'door');
  return state;
}

const renew = (seed: number) => (state: GameState) => void (state.final = makeFinal(makeRng(seed), config(state)));

function useClock(state: GameState, action: Extract<Action, { t: 'hand' | 'clock' }>, now: number, nextSeed: number): GameState | null {
  const { clock } = state.final;
  if (action.t === 'hand') {
    if (!Number.isInteger(action.value) || action.value < 0 || action.value > 11) return null;
    if (action.hand !== 'hour' && action.hand !== 'minute') return null;
    clock[action.hand] = action.value;
    return state;
  }
  const answer = solveClock(state.final);
  if (clock.hour !== answer.hour || clock.minute !== answer.minute) return wrongFinal(state, now, renew(nextSeed));
  clock.done = true;
  finishHalf(state, state.final.bells.done, now);
  return state;
}

function ringBell(state: GameState, bell: number, now: number, nextSeed: number): GameState | null {
  const { bells } = state.final;
  if (!Number.isInteger(bell) || bell < 0 || bell >= BELLS || bells.rung.includes(bell)) return null;
  bells.rung.push(bell);
  if (bells.rung.length < BELLS) return state;
  const correct = solveBells(state.final, bells.round).every((b, i) => b === bells.rung[i]);
  bells.rung = [];
  if (!correct) return wrongFinal(state, now, renew(nextSeed));
  bells.round += 1;
  if (bells.round < bells.wallpapers.length) return state;
  bells.done = true;
  finishHalf(state, state.final.clock.done, now);
  return state;
}

export const expire = (current: GameState, now: number, nextSeed: number) => timeUp(current, now, renew(nextSeed));
