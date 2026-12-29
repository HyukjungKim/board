import { DIFFICULTIES, type Difficulty } from '../../src/shared/config';
import type { Action, Dir, Seat } from '../../src/shared/protocol';
import { roleOf } from '../../src/game/core';
import { barredExits, buildRound, deviceRole, lockAt, type GameState } from '../../src/game/engine';
import { act } from '../../src/game/game';
import { DIRS, distances, neighbor, openExits } from '../../src/game/map';
import { solveBells, solveClock, solveGears, solveLamps } from '../../src/game/puzzles';

export const LEVELS = Object.keys(DIFFICULTIES) as Difficulty[];
export const seatOf = (g: GameState, role: 'mover' | 'guide') => (roleOf(g, 0) === role ? 0 : 1) as Seat;
export const NOW = 1_000_000;

export function must(g: GameState, seat: Seat, action: Action, now = NOW): GameState {
  const next = act(g, seat, action, now, 77);
  if (!next) throw new Error(`거절된 행동: ${JSON.stringify(action)} (${g.phase})`);
  return next as GameState;
}
export const createGame = (level: Difficulty, seed: number) => buildRound(level, seed, 1, 0);
export const bothReady = (g: GameState, now = NOW) => must(must(g, 0, { t: 'ready' }, now), 1, { t: 'ready' }, now);
export const started = (level: Difficulty, seed: number) => bothReady(createGame(level, seed));

/** 함정을 피하는 다음 한 걸음 */
function guide(g: GameState): (at: number) => Dir {
  const open = openExits(g.map);
  const live = new Set(g.map.traps.filter((t) => !g.sprung.includes(t)));
  const dist = distances(open, g.map.doors[g.section], live);
  return (at) => DIRS.filter((d) => open[at] & (1 << d)).find((d) => dist.get(neighbor(at, d)) === dist.get(at)! - 1)!;
}
export const safeDir = (g: GameState) => guide(g)(g.pos);
export function walk(g: GameState): GameState {
  while (g.phase === 'explore') g = step(g);
  return g;
}
/** 안내 담당이 맞는 열쇠로 앞의 쇠창살을 연다. */
export function unlock(g: GameState): GameState {
  return must(g, seatOf(g, 'guide'), { t: 'key', index: g.keyrings[g.section].indexOf(lockAt(g)!.key) });
}
/** 문 쪽으로 한 걸음. 쇠창살이 막고 있으면 연다. */
export function step(g: GameState): GameState {
  const dir = safeDir(g);
  return barredExits(g, g.pos) & (1 << dir) ? unlock(g) : must(g, seatOf(g, 'mover'), { t: 'move', dir });
}
export function openDoor(g: GameState): GameState {
  const seat = seatOf(g, deviceRole(g.section));
  const answer: number[] = g.section === 0 ? solveGears(g.gears) : solveLamps(g.lamps);
  answer.forEach((value, index) => (g = must(g, seat, { t: 'set', index, value })));
  return must(g, seat, { t: 'lever' });
}
export const toFinal = (g: GameState) => walk(openDoor(walk(openDoor(walk(g)))));
export function solveFinal(g: GameState, now = NOW): GameState {
  const mover = seatOf(g, 'mover');
  const { hour, minute } = solveClock(g.final);
  g = must(g, mover, { t: 'hand', hand: 'hour', value: hour }, now);
  g = must(g, mover, { t: 'hand', hand: 'minute', value: minute }, now);
  g = must(g, mover, { t: 'clock' }, now);
  for (let r = 0; r < g.final.bells.wallpapers.length; r++) {
    for (const bell of solveBells(g.final, r)) g = must(g, (1 - mover) as Seat, { t: 'bell', bell }, now);
  }
  return g;
}
