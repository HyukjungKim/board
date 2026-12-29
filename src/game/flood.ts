import { DIFFICULTIES, FLOOD, GREENHOUSE, RULES_VERSION, type Difficulty } from '../shared/config';
import type { Action, Dir, Seat } from '../shared/protocol';
import { bankTurns, chase as chaseCore, emit, finishHalf, freshCore, loseHeart, pressReady, reachFinal, running, startFinal, timeUp, wrongFinal, type Core } from './core';
import { makeDiary, makeSluice, pour, poursAllowed, solveDiary, type Diary, type Sluice } from './flood-puzzles';
import { generateGardens, isFlooded, neighborIn, turnsFrom, type Garden } from './greenhouse';
import { makeRng, range } from './rng';

/** 2장의 상태. 짝을 이룬 값은 모두 [서쪽 온실, 동쪽 온실] 순서다. */
export interface FloodState extends Core {
  chapter: 2;
  gardens: Garden[];
  water: number[];
  pos: [number, number];
  visited: [number[], number[]];
  valves: number;
  diaries: Diary[];
  /** 서쪽 사람의 물탱크, 동쪽 사람의 물탱크 */
  sluices: [Sluice, Sluice];
}

export const sideOf = (state: FloodState, seat: Seat) => (state.moverSeat === seat ? 0 : 1);
const seatAt = (state: FloodState, side: number) => (side === 0 ? state.moverSeat : 1 - state.moverSeat) as Seat;
/** 뒤쪽 조각을 맞추는 온실. 문마다 번갈아 맡는다. */
export const pasterSide = (section: number) => 1 - (section % 2);

export function buildFlood(difficulty: Difficulty, seed: number, round: number, moverSeat: Seat): FloodState {
  const rng = makeRng(seed);
  const state: FloodState = {
    ...freshCore(),
    chapter: 2,
    rules: RULES_VERSION,
    difficulty,
    round,
    seed,
    moverSeat,
    hearts: DIFFICULTIES[difficulty].hearts,
    gardens: generateGardens(rng, difficulty),
    water: [],
    pos: [0, 0],
    visited: [[], []],
    valves: 0,
    diaries: range(GREENHOUSE.sections - 1).map((page) => makeDiary(rng, difficulty, page)),
    sluices: [makeSluice(rng, difficulty), makeSluice(rng, difficulty)],
  };
  enterSection(state, 0);
  return state;
}

function enterSection(state: FloodState, section: number): void {
  const { houses, water } = state.gardens[section];
  state.section = section;
  state.phase = section ? 'explore' : 'lobby';
  state.water = [...water];
  state.pos = [houses[0].entry, houses[1].entry];
  state.visited = [[houses[0].entry], [houses[1].entry]];
  state.caughtHere = false;
  resetGap(state);
}

function resetGap(state: FloodState): void {
  const { slackTurns, guideSeesPosition } = DIFFICULTIES[state.difficulty];
  // 일기를 맞추는 데 드는 턴도 처음부터 함께 센다.
  let needed = state.section < state.diaries.length ? state.diaries[state.section].lines.length + 1 : 0;
  if (state.phase !== 'door') needed += turnsFrom(state.gardens[state.section], state.pos, state.water) + (guideSeesPosition ? 0 : FLOOD[state.difficulty].searchTurns);
  state.gap = state.gapMax = needed + slackTurns;
}
const chase = (state: FloodState) => chaseCore(state, resetGap);

/** 다음 상태를 돌려준다. 할 수 없는 행동이면 null. 원래 상태는 바꾸지 않는다. */
export function actFlood(current: FloodState, seat: Seat, action: Action, now: number, nextSeed: number): FloodState | null {
  const state = structuredClone(current);
  const side = sideOf(state, seat);
  switch (action.t) {
    case 'ready':
      return readyUp(state, seat, now);
    case 'move':
      return state.phase === 'explore' ? move(state, side, action.dir) : null;
    case 'valve':
      return state.phase === 'explore' ? turnValve(state, side) : null;
    case 'set':
      return state.phase === 'door' && side === pasterSide(state.section) ? paste(state, action.index, action.value) : null;
    case 'lever':
      return state.phase === 'door' && side === pasterSide(state.section) ? checkDiary(state) : null;
    case 'pour':
      return running(state, now) ? pullHandle(state, side, action.handle, now, nextSeed) : null;
    default:
      return null;
  }
}

function readyUp(state: FloodState, seat: Seat, now: number): FloodState | null {
  if (state.phase !== 'lobby' && state.phase !== 'page' && state.phase !== 'ready') return null;
  const both = pressReady(state, seat);
  if (!both) return both === null ? null : state;
  if (state.phase === 'ready') startFinal(state, now);
  else if (state.phase === 'page') enterSection(state, state.section + 1);
  else {
    state.phase = 'explore';
    state.stats.startedAt = now;
  }
  return state;
}

function move(state: FloodState, side: number, dir: Dir): FloodState | null {
  const house = state.gardens[state.section].houses[side];
  if (![0, 1, 2, 3].includes(dir) || !(house.exits[state.pos[side]] & (1 << dir))) return null;
  const next = neighborIn(state.pos[side], dir);
  if (isFlooded(house, side, state.water, next)) return null;
  state.pos[side] = next;
  state.stats.moves += 1;
  if (!state.visited[side].includes(next)) state.visited[side].push(next);
  const { houses } = state.gardens[state.section];
  if (state.pos[0] !== houses[0].gate || state.pos[1] !== houses[1].gate) {
    chase(state);
    return state;
  }
  if (state.section === GREENHOUSE.sections - 1) reachFinal(state);
  else {
    chase(state);
    if (state.phase !== 'lost') state.phase = 'door';
  }
  return state;
}

function turnValve(state: FloodState, side: number): FloodState | null {
  const { houses } = state.gardens[state.section];
  const canal = houses[side].valves[state.pos[side]];
  if (canal === null) return null;
  state.water[canal] = 1 - state.water[canal];
  state.valves += 1;
  const other = 1 - side;
  if (!isFlooded(houses[other], other, state.water, state.pos[other])) {
    emit(state, 'valve', seatAt(state, side));
    chase(state);
    return state;
  }
  // 상대가 물에 휩쓸려 처음 섰던 방으로 떠내려간다.
  state.pos[other] = houses[other].entry;
  state.stats.trapsHit += 1;
  state.caughtHere = true;
  loseHeart(state);
  if (state.phase !== 'lost') resetGap(state);
  emit(state, 'swept', seatAt(state, other));
  return state;
}

function paste(state: FloodState, index: number, value: number): FloodState | null {
  const { slots, pieces } = state.diaries[state.section];
  if (!Number.isInteger(index) || !Number.isInteger(value) || index < 0 || index >= slots.length || value < 0 || value >= pieces.length) return null;
  if (slots[index] === value) return null;
  const old = slots.indexOf(value);
  // 이미 다른 줄에 붙인 조각이면 두 줄의 조각을 맞바꾼다.
  if (old >= 0) slots[old] = slots[index];
  slots[index] = value;
  chase(state);
  return state;
}

function checkDiary(state: FloodState): FloodState | null {
  const diary = state.diaries[state.section];
  if (diary.slots.includes(null)) return null;
  if (!solveDiary(diary).every((piece, i) => piece === diary.slots[i])) {
    emit(state, 'wrong');
    chase(state);
    return state;
  }
  state.gap -= 1;
  bankTurns(state);
  state.phase = 'page';
  state.ready = [false, false];
  emit(state, 'door');
  return state;
}

const renew = (seed: number) => (state: FloodState) => {
  const rng = makeRng(seed);
  state.sluices = [makeSluice(rng, state.difficulty), makeSluice(rng, state.difficulty)];
};

/** 내 손잡이는 상대의 물탱크를 움직인다. */
function pullHandle(state: FloodState, side: number, handle: number, now: number, nextSeed: number): FloodState | null {
  const sluice = state.sluices[1 - side];
  const round = sluice.rounds[sluice.round];
  if (!round || !Number.isInteger(handle) || !round.handles[handle]) return null;
  const tanks = pour(sluice.tanks, round.handles[handle]);
  if (tanks.join() === sluice.tanks.join()) return null;
  sluice.tanks = tanks;
  sluice.left -= 1;
  if (tanks.join() === round.target.join()) {
    sluice.round += 1;
    sluice.left = poursAllowed(state.difficulty);
    if (sluice.round < sluice.rounds.length) sluice.tanks = sluice.rounds[sluice.round].start;
    else finishHalf(state, isDone(state.sluices[side]), now);
    return state;
  }
  if (sluice.left > 0) return state;
  sluice.tanks = round.start;
  sluice.left = poursAllowed(state.difficulty);
  return wrongFinal(state, now, renew(nextSeed));
}
export const isDone = (sluice: Sluice) => sluice.round >= sluice.rounds.length;

export const expireFlood = (current: FloodState, now: number, nextSeed: number) => timeUp(current, now, renew(nextSeed));
