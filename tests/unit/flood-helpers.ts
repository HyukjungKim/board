import type { Difficulty } from '../../src/shared/config';
import type { Action, Dir, Seat } from '../../src/shared/protocol';
import { buildFlood, isDone, pasterSide, type FloodState } from '../../src/game/flood';
import { solveDiary, solveTanks } from '../../src/game/flood-puzzles';
import { act } from '../../src/game/game';
import { isFlooded, neighborIn, turnsFrom, turnsLeft, type Garden } from '../../src/game/greenhouse';
import { DIRS } from '../../src/game/map';
import { NOW } from './helpers';

const seatAt = (g: FloodState, side: number) => (side === 0 ? g.moverSeat : 1 - g.moverSeat) as Seat;
export const doAs = (g: FloodState, side: number, action: Action, now = NOW): FloodState => {
  const next = act(g, seatAt(g, side), action, now, 77);
  if (!next) throw new Error(`거절된 행동: ${JSON.stringify(action)} (${g.phase})`);
  return next as FloodState;
};
export const both = (g: FloodState, now = NOW) => doAs(doAs(g, 0, { t: 'ready' }, now), 1, { t: 'ready' }, now);
export const flooded = (level: Difficulty, seed: number) => both(buildFlood(level, seed, 1, 0));

/** 휩쓸리는 사람 없이 할 수 있는 모든 행동과 그 뒤의 자리 */
export function choices(garden: Garden, pos: [number, number], water: number[]) {
  const out: { side: number; action: Action; pos: [number, number]; water: number[] }[] = [];
  garden.houses.forEach((house, side) => {
    for (const dir of DIRS as Dir[]) {
      const next = neighborIn(pos[side], dir);
      if (!(house.exits[pos[side]] & (1 << dir)) || isFlooded(house, side, water, next)) continue;
      out.push({ side, action: { t: 'move', dir }, pos: side ? [pos[0], next] : [next, pos[1]], water });
    }
    const canal = house.valves[pos[side]];
    if (canal === null) return;
    const turned = water.map((w, i) => (i === canal ? 1 - w : w));
    if (garden.houses.every((h, s) => !isFlooded(h, s, turned, pos[s]))) out.push({ side, action: { t: 'valve' }, pos, water: turned });
  });
  return out;
}

/** 가장 짧은 길로 두 사람을 수문까지 데려간다. */
export function wade(g: FloodState): FloodState {
  const garden = g.gardens[g.section];
  const table = turnsLeft(garden);
  while (g.phase === 'explore') {
    const left = turnsFrom(garden, g.pos, g.water, table);
    const best = choices(garden, g.pos, g.water).find((c) => turnsFrom(garden, c.pos, c.water, table) === left - 1)!;
    g = doAs(g, best.side, best.action);
  }
  return g;
}
export function mendDiary(g: FloodState): FloodState {
  const side = pasterSide(g.section);
  solveDiary(g.diaries[g.section]).forEach((value, index) => (g.diaries[g.section].slots[index] === value ? g : (g = doAs(g, side, { t: 'set', index, value }))));
  return doAs(g, side, { t: 'lever' });
}
export const toSluice = (g: FloodState) => wade(both(mendDiary(wade(both(mendDiary(wade(g)))))));
export function drain(g: FloodState, now = NOW): FloodState {
  for (const owner of [0, 1]) {
    while (g.phase === 'final' && !isDone(g.sluices[owner])) {
      const s = g.sluices[owner];
      g = doAs(g, 1 - owner, { t: 'pour', handle: solveTanks(s.rounds[s.round], s.tanks)![0] }, now);
    }
  }
  return g;
}
