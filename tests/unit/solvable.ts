import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, FINAL_DOOR, MAP, type Difficulty } from '../../src/shared/config';
import { distances, generateMansion } from '../../src/game/map';
import { makeFinal, makeGears, makeLamps, solveGears, solveLamps } from '../../src/game/puzzles';
import { makeRng } from '../../src/game/rng';
import { bothReady, openDoor, solveFinal, started, walk } from './helpers';
import { act } from '../../src/game/engine';

const GAMES = Number(process.env.GAMES ?? 10_000);

export const solvable = (level: Difficulty) => describe(level, () => {
  const config = DIFFICULTIES[level];

  it(`지도 ${GAMES}판: 모든 구역에 함정을 피하는 길이 있다`, () => {
    const shapes = new Set<string>();
    for (let seed = 0; seed < GAMES; seed++) {
      const map = generateMansion(makeRng(seed), config);
      shapes.add(map.exits.join());
      expect(map.traps.length).toBe(config.trapsPerSection * MAP.sections);
      const furniture = map.landmarks.filter((l) => l !== null);
      expect(new Set(furniture).size).toBe(config.landmarksPerSection * MAP.sections);
      const traps = new Set(map.traps);
      for (let s = 0; s < MAP.sections; s++) {
        const steps = distances(map.exits, map.entries[s], traps).get(map.doors[s]);
        expect(steps).toBeGreaterThanOrEqual(MAP.minSafePath);
        expect(steps).toBeLessThanOrEqual(MAP.maxSafePath);
        expect(distances(map.exits, map.entries[s]).size).toBe(MAP.cols * MAP.rowsPerSection);
      }
    }
    expect(shapes.size).toBeGreaterThan(GAMES * 0.999);
  });

  it(`${GAMES}판을 실수 없이 하면 잡히지 않고 끝난다`, () => {
    for (let seed = 0; seed < GAMES; seed++) {
      let g = started(level, seed);
      for (let door = 0; door < 2; door++) {
        g = walk(g);
        expect(g.phase).toBe('door');
        g = openDoor(g);
      }
      g = walk(g);
      expect(g.phase).toBe('ready');
      expect(g.hearts).toBe(config.hearts);
      expect(g.savedTurns).toBe(config.slackTurns * 3);
      expect(g.bonusSeconds).toBe(Math.min(FINAL_DOOR.maxBonusSeconds, config.slackTurns * 3 * config.secondsPerSavedTurn));
      expect(solveFinal(bothReady(g)).phase).toBe('won');
    }
  });

  it('잠긴 문의 모든 조합 중 정답은 하나뿐이다', () => {
    const accepted = (g: ReturnType<typeof started>, parts: number, set: (combo: number[]) => void) => {
      const seat = g.section === 0 ? 0 : 1;
      const answers: string[] = [];
      for (let n = 0; n < 4 ** parts; n++) {
        const combo = Array.from({ length: parts }, (_, i) => Math.floor(n / 4 ** i) % 4);
        set(combo);
        if (act(g, seat, { t: 'lever' }, 0, 1)!.section > g.section) answers.push(combo.join());
      }
      return answers;
    };
    for (let seed = 0; seed < 40; seed++) {
      const first = walk(started(level, seed));
      const gears = accepted(first, 4, (c) => first.gears.device.gears.forEach((g, i) => (g.dir = c[i] as 0)));
      expect(gears).toEqual([solveGears(first.gears).join()]);
      const second = walk(openDoor(walk(started(level, seed))));
      const lamps = accepted(second, 3, (c) => second.lamps.device.lamps.forEach((l, i) => (l.lens = c[i])));
      expect(lamps).toEqual([solveLamps(second.lamps).join()]);
    }
  });

  it('해독서에 필요한 줄이 정확히 하나씩 있다', () => {
    for (let seed = 0; seed < GAMES; seed++) {
      const rng = makeRng(seed);
      const gears = makeGears(rng, config);
      for (const g of gears.device.gears) expect(gears.decoder.table.filter((r) => r.glyph === g.glyph).length).toBe(1);
      const lamps = makeLamps(rng, config);
      expect(new Set(lamps.decoder.table.map((r) => r.pattern.join(''))).size).toBe(lamps.decoder.table.length);
      for (const l of lamps.device.lamps) {
        const read = lamps.decoder.reversed ? [...l.pattern].reverse() : l.pattern;
        expect(lamps.decoder.table.some((r) => r.pattern.join('') === read.join(''))).toBe(true);
      }
      const final = makeFinal(rng, config);
      expect(final.clockDecoder.table.filter((r) => r.moth === final.clock.moth).length).toBe(1);
      expect(final.bells.wallpapers.length).toBe(config.bellRounds);
      for (const w of final.bells.wallpapers) {
        const rows = final.bellDecoder.table.filter((r) => r.wallpaper === w);
        expect(rows.length).toBe(1);
        expect([...rows[0].order].sort()).toEqual([0, 1, 2, 3]);
      }
    }
  });
});
