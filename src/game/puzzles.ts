import type { DifficultyConfig } from '../shared/config';
import type {
  BellDecoder,
  ClockDecoder,
  Dir,
  GearDecoder,
  GearDevice,
  LampDecoder,
  LampDevice,
  Pulse,
  Side,
} from '../shared/protocol';
import { int, range, sample, shuffle, type Rng } from './rng';

export const GLYPHS = 8;
export const METALS = 3;
export const LENSES = 4;
export const MOTHS = 12;
export const WALLPAPERS = 6;
export const BELLS = 4;

export interface GearPuzzle {
  device: GearDevice;
  decoder: GearDecoder;
}
export interface LampPuzzle {
  device: LampDevice;
  decoder: LampDecoder;
}
export interface FinalPuzzle {
  clock: { moth: number; pendulum: Side; hour: number; minute: number; done: boolean };
  clockDecoder: Omit<ClockDecoder, 'done'>;
  bells: { wallpapers: number[]; round: number; rung: number[]; done: boolean };
  bellDecoder: Omit<BellDecoder, 'done'>;
}

/** n가지 값을 고르게 섞되, 이웃한 줄(맨 아래와 맨 위 포함)은 서로 다르게 한다. */
function balanced(rng: Rng, kinds: number, length: number): number[] {
  for (;;) {
    const list = shuffle(rng, range(length).map((i) => i % kinds));
    if (list.every((v, i) => v !== list[(i + 1) % length])) return list;
  }
}

export function makeGears(rng: Rng, config: DifficultyConfig): GearPuzzle {
  const glyphs = sample(rng, GLYPHS, 4);
  const metals = glyphs.map(() => int(rng, METALS));
  const dirs = balanced(rng, 4, GLYPHS);
  return {
    device: { kind: 'gears', gears: glyphs.map((glyph, i) => ({ glyph, metal: metals[i], dir: null })) },
    decoder: {
      kind: 'gears',
      table: shuffle(rng, range(GLYPHS)).map((glyph, i) => ({ glyph, dir: dirs[i] as Dir })),
      // 실제로 쓰이는 금속을 골라 규칙이 헛돌지 않게 한다.
      oppositeMetal: config.decoderRules >= 1 ? metals[int(rng, 4)] : null,
      extraTurnRow: config.decoderRules >= 2 ? int(rng, 2) : null,
    },
  };
}

export function solveGears({ device, decoder }: GearPuzzle): Dir[] {
  return device.gears.map((gear, i) => {
    let dir: number = decoder.table.find((row) => row.glyph === gear.glyph)!.dir;
    if (gear.metal === decoder.oppositeMetal) dir += 2;
    if (Math.floor(i / 2) === decoder.extraTurnRow) dir += 1;
    return (dir % 4) as Dir;
  });
}

const ALL_PATTERNS: Pulse[][] = range(16).map((n) => [8, 4, 2, 1].map((bit) => (n & bit ? 'L' : 'S')));

export function makeLamps(rng: Rng, config: DifficultyConfig): LampPuzzle {
  const reversed = config.decoderRules >= 2;
  const lenses = balanced(rng, LENSES, 8);
  const table = shuffle(rng, ALL_PATTERNS)
    .slice(0, 8)
    .map((pattern, i) => ({ pattern, lens: lenses[i] }));
  const rows = sample(rng, table.length, 3);
  const squareReadsNext = config.decoderRules >= 1;
  const squareAt = int(rng, 3);
  return {
    device: {
      kind: 'lamps',
      lamps: rows.map((row, i) => ({
        pattern: reversed ? [...table[row].pattern].reverse() : table[row].pattern,
        square: i === squareAt || rng() < 0.3,
        lens: null,
      })),
    },
    decoder: { kind: 'lamps', table, squareReadsNext, reversed },
  };
}

export function solveLamps({ device, decoder }: LampPuzzle): number[] {
  return device.lamps.map((lamp) => {
    const seen = (decoder.reversed ? [...lamp.pattern].reverse() : lamp.pattern).join('');
    let row = decoder.table.findIndex((r) => r.pattern.join('') === seen);
    if (lamp.square && decoder.squareReadsNext) row = (row + 1) % decoder.table.length;
    return decoder.table[row].lens;
  });
}

const ALL_ORDERS = range(BELLS ** BELLS)
  .map((n) => range(BELLS).map((i) => Math.floor(n / BELLS ** i) % BELLS))
  .filter((order) => new Set(order).size === BELLS);

export function makeFinal(rng: Rng, config: DifficultyConfig): FinalPuzzle {
  const moths = sample(rng, MOTHS, 6);
  const papers = sample(rng, WALLPAPERS, 5);
  const orders = shuffle(rng, ALL_ORDERS);
  return {
    clock: { moth: moths[int(rng, moths.length)], pendulum: rng() < 0.5 ? 'left' : 'right', hour: 0, minute: 0, done: false },
    clockDecoder: {
      table: moths.map((moth) => ({ moth, hour: int(rng, 12), minute: 1 + int(rng, 11) })),
      oppositeSide: config.decoderRules >= 1 ? (rng() < 0.5 ? 'left' : 'right') : null,
    },
    bells: { wallpapers: shuffle(rng, papers).slice(0, config.bellRounds), round: 0, rung: [], done: false },
    bellDecoder: { table: papers.map((wallpaper, i) => ({ wallpaper, order: orders[i] })) },
  };
}

export function solveClock({ clock, clockDecoder }: FinalPuzzle): { hour: number; minute: number } {
  const row = clockDecoder.table.find((r) => r.moth === clock.moth)!;
  const shift = clock.pendulum === clockDecoder.oppositeSide ? 6 : 0;
  return { hour: (row.hour + shift) % 12, minute: row.minute };
}

export function solveBells({ bells, bellDecoder }: FinalPuzzle, round: number): number[] {
  return bellDecoder.table.find((r) => r.wallpaper === bells.wallpapers[round])!.order;
}
