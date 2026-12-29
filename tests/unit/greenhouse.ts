import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, FLOOD, GREENHOUSE, type Difficulty } from '../../src/shared/config';
import type { Dir, Seat } from '../../src/shared/protocol';
import { buildFlood, type FloodState } from '../../src/game/flood';
import { act } from '../../src/game/game';
import { turnsFrom, turnsLeft } from '../../src/game/greenhouse';
import { int, makeRng } from '../../src/game/rng';
import { both, drain, flooded, toSluice } from './flood-helpers';
import { NOW } from './helpers';

const GAMES = Number(process.env.GAMES ?? 10_000) / 10;

/** 난이도마다 판을 여러 파일에 나눠 동시에 검사한다. */
export const greenhouse = (level: Difficulty, part = 0, parts = 1) => describe(`온실 ${level} ${part + 1}/${parts}`, () => {
  const [first, last] = [Math.round((GAMES * part) / parts), Math.round((GAMES * (part + 1)) / parts)];
  it(`${last - first}판을 실수 없이 하면 잡히지 않고 끝난다`, () => {
    for (let seed = first; seed < last; seed++) {
      let g = buildFlood(level, seed, 1, 0);
      expect(g.gardens).toHaveLength(GREENHOUSE.sections);
      for (const { houses, marks } of g.gardens) {
        expect(new Set(marks).size).toBe(FLOOD[level].canals);
        for (const h of houses) {
          const furniture = h.landmarks.filter((l) => l !== null);
          expect(new Set(furniture).size).toBe(FLOOD[level].landmarks);
          for (const cell of [h.entry, h.gate, ...h.valves.flatMap((v, c) => (v === null ? [] : [c]))]) expect(h.canals[cell]).toBeNull();
          expect(h.valves.some((v) => v !== null)).toBe(true);
        }
      }
      g = toSluice(both(g));
      expect(g).toMatchObject({ phase: 'ready', hearts: DIFFICULTIES[level].hearts });
      expect(drain(both(g)).phase).toBe('won');
    }
  });
  it('아무렇게나 걷고 돌려도, 휩쓸린 뒤에도 언제나 끝까지 갈 수 있다', () => {
    for (let seed = part * 60; seed < part * 60 + 60; seed++) {
      const rng = makeRng(seed + 5);
      let g = flooded(level, seed);
      const table = turnsLeft(g.gardens[0]);
      for (let n = 0; n < 150 && g.phase === 'explore'; n++) {
        g.hearts = 9;
        const side = int(rng, 2);
        const next = act(g, side as Seat, int(rng, 3) ? { t: 'move', dir: int(rng, 4) as Dir } : { t: 'valve' }, NOW, 1) as FloodState | null;
        if (!next) continue;
        g = next;
        if (g.phase === 'explore') expect(turnsFrom(g.gardens[0], g.pos, g.water, table)).toBeGreaterThan(0);
      }
    }
  });
});
