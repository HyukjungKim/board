import { beforeAll, describe, expect, it } from 'vitest';
import { DIFFICULTIES, FINAL_DOOR, MAP, type Difficulty } from '../../src/shared/config';
import { DIRS, distances, neighbor, openExits } from '../../src/game/map';
import { makeFinal, makeGears, makeLamps, solveGears, solveLamps } from '../../src/game/puzzles';
import { int, makeRng } from '../../src/game/rng';
import { bothReady, openDoor, solveFinal, started, walk } from './helpers';
import { act } from '../../src/game/engine';

const GAMES = Number(process.env.GAMES ?? 10_000);

/** 시간이 오래 걸리는 난이도는 판을 여러 파일에 나눠 동시에 검사한다. */
export const solvable = (level: Difficulty, part = 0, parts = 1) => describe(`${level} ${part + 1}/${parts}`, () => {
  const [first, last] = [Math.round((GAMES * part) / parts), Math.round((GAMES * (part + 1)) / parts)];
  const config = DIFFICULTIES[level];

  // 판을 만드는 데 가장 오래 걸리므로 한 번 만들어 검사마다 함께 쓴다.
  const games: ReturnType<typeof started>[] = [];
  beforeAll(() => {
    for (let seed = first; seed < last; seed++) games.push(started(level, seed));
  }, 600_000);

  it(`지도 ${last - first}판: 모든 구역에 함정을 피하는 길이 있다`, () => {
    const shapes = new Set<string>();
    for (let seed = first; seed < last; seed++) {
      const { map } = games[seed - first];
      shapes.add(map.exits.join());
      expect(map.traps.length).toBe(config.trapsPerSection * MAP.sections);
      const furniture = map.landmarks.filter((l) => l !== null);
      expect(new Set(furniture).size).toBe(config.landmarksPerSection * MAP.sections);
      const traps = new Set(map.traps);
      for (let s = 0; s < MAP.sections; s++) {
        const steps = distances(openExits(map), map.entries[s], traps).get(map.doors[s]);
        expect(steps).toBeGreaterThanOrEqual(MAP.minSafePath);
        expect(steps).toBeLessThanOrEqual(MAP.maxSafePath);
        expect(distances(map.exits, map.entries[s]).size).toBe(MAP.cols * MAP.rowsPerSection);
        const bits = map.rubble.slice(s * 18, s * 18 + 18).reduce((n, b) => n + [1, 2, 4, 8].filter((x) => b & x).length, 0);
        expect(bits).toBe(config.rubblePerSection * 2);

        // 문은 쇠창살 안쪽에 있고, 조각은 바깥에서 함정을 밟지 않고 주울 수 있다.
        const bars = map.bars[s];
        expect(bars.length).toBe(config.barsPerSection);
        const shut = openExits(map);
        for (const { cell, dir } of bars) {
          expect(shut[cell] & (1 << dir)).toBeTruthy();
          shut[cell] &= ~(1 << dir);
          shut[neighbor(cell, dir)] &= ~(1 << ((dir + 2) % 4));
        }
        const outside = distances(shut, map.entries[s], traps);
        expect(outside.has(map.scraps[s])).toBe(true);
        const torn = map.torn.filter((c) => Math.floor(c / 18) === s);
        expect(torn.length).toBe(config.tornColumns * 2 - 1);
        for (const c of [...torn, map.doors[s]]) expect(distances(shut, map.entries[s]).has(c)).toBe(false);
        expect(torn.some((c) => traps.has(c))).toBe(true);
      }
    }
    expect(shapes.size).toBeGreaterThan((last - first) * 0.999);
  });

  it.skipIf(config.guideSeesPosition)(`${last - first}판: 어떤 순서로 둘러보아도 운에 맡기지 않고 위치를 알아낸다`, () => {
    for (let seed = first; seed < last; seed++) {
      const rng = makeRng(seed);
      const { map } = games[seed - first];
      const bars = map.exits.map(() => 0);
      for (const { cell, dir } of map.bars.flat()) {
        bars[cell] |= 1 << dir;
        bars[neighbor(cell, dir)] |= 1 << ((dir + 2) % 4);
      }
      const open = openExits(map).map((bits, cell) => bits & ~bars[cell]);
      const traps = new Set(map.traps);
      for (let s = 0; s < MAP.sections; s++) {
        // 처음 선 방은 쇠창살 바깥이다. 안쪽은 지도에서 찢겨 있어 모른다.
        const cells = [...map.exits.keys()].slice(s * 18, s * 18 + 18).filter((c) => !map.torn.includes(c));
        const [entry, door] = [map.entries[s], map.doors[s]];
        const visited = new Set([entry]);
        for (;;) {
          // 통로 모양과 가구가 지금까지 본 것과 모두 맞는 자리만 남긴다.
          const shifts = cells
            .filter((c) => c !== door)
            .map((c) => c - entry)
            .filter((shift) => [...visited].every((v) => map.exits[v] === map.exits[v + shift] && bars[v] === bars[v + shift] && map.landmarks[v] === map.landmarks[v + shift]));
          if (shifts.length === 1) break;
          const next = [...visited]
            .flatMap((v) => DIRS.filter((d) => open[v] & (1 << d)).map((d) => neighbor(v, d)))
            .filter((c) => c !== door && !visited.has(c) && shifts.every((shift) => !traps.has(c + shift)));
          expect(next.length, `씨앗 ${seed}, 구역 ${s + 1}`).toBeGreaterThan(0);
          visited.add(next[int(rng, next.length)]);
        }
      }
    }
  });

  it(`${last - first}판을 실수 없이 하면 잡히지 않고 끝난다`, () => {
    for (let seed = first; seed < last; seed++) {
      let g = games[seed - first];
      for (let door = 0; door < 2; door++) {
        g = walk(g);
        expect(g.phase).toBe('door');
        g = openDoor(g);
      }
      g = walk(g);
      expect(g.phase).toBe('ready');
      expect(g.hearts).toBe(config.hearts);
      const saved = config.slackTurns * 3 + g.map.detours.reduce((a, b) => a + b);
      expect(g.savedTurns).toBe(saved);
      expect(g.bonusSeconds).toBe(Math.min(FINAL_DOOR.maxBonusSeconds, saved * config.secondsPerSavedTurn));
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
    for (let seed = part * 40; seed < part * 40 + 40; seed++) {
      const first = walk(started(level, seed));
      const gears = accepted(first, 4, (c) => first.gears.device.gears.forEach((g, i) => (g.dir = c[i] as 0)));
      expect(gears).toEqual([solveGears(first.gears).join()]);
      const second = walk(openDoor(walk(started(level, seed))));
      const lamps = accepted(second, 3, (c) => second.lamps.device.lamps.forEach((l, i) => (l.lens = c[i])));
      expect(lamps).toEqual([solveLamps(second.lamps).join()]);
    }
  });

  it('해독서에 필요한 줄이 정확히 하나씩 있다', () => {
    for (let seed = first; seed < last; seed++) {
      const rng = makeRng(seed);
      const gears = makeGears(rng, config);
      for (const g of gears.device.gears) expect(gears.decoder.table.filter((r) => r.glyph === g.glyph).length).toBe(1);
      const lamps = makeLamps(rng, config);
      expect(new Set(lamps.decoder.table.map((r) => r.pattern.join(''))).size).toBe(lamps.decoder.table.length);
      expect(gears.device.notes.length).toBe(config.smudges);
      expect(gears.decoder.table.filter((r) => r.dir === null).length).toBe(config.smudges);
      expect(lamps.device.notes.length).toBeGreaterThanOrEqual(Math.min(1, config.smudges));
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
