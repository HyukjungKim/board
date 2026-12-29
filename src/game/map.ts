import { MAP, type DifficultyConfig } from '../shared/config';
import type { Dir } from '../shared/protocol';
import { int, range, shuffle, type Rng } from './rng';

export const LANDMARK_COUNT = 16;
export const DIRS: Dir[] = [0, 1, 2, 3];

export interface Mansion {
  cols: number;
  rows: number;
  exits: number[];
  traps: number[];
  landmarks: (number | null)[];
  /** 구역마다 들어오는 방 */
  entries: number[];
  /** 구역마다 문 앞의 방. 마지막 것은 탈출구다. */
  doors: number[];
}

export function neighbor(cell: number, dir: Dir, cols: number = MAP.cols): number {
  return cell + [-cols, 1, cols, -1][dir];
}

/** blocked에 있는 방을 피해 from에서 갈 수 있는 모든 방까지의 걸음 수 */
export function distances(exits: number[], from: number, blocked: ReadonlySet<number> = new Set()): Map<number, number> {
  const dist = new Map([[from, 0]]);
  const queue = [from];
  for (const cell of queue) {
    for (const dir of DIRS) {
      if (!(exits[cell] & (1 << dir))) continue;
      const next = neighbor(cell, dir);
      if (dist.has(next) || blocked.has(next)) continue;
      dist.set(next, dist.get(cell)! + 1);
      queue.push(next);
    }
  }
  return dist;
}

function carveSection(rng: Rng, exits: number[], section: number): void {
  const { cols, rowsPerSection } = MAP;
  const first = section * rowsPerSection * cols;
  const size = cols * rowsPerSection;
  const inSection = (cell: number, dir: Dir) => {
    const next = neighbor(cell, dir);
    if (next < first || next >= first + size) return null;
    if ((dir === 1 && next % cols === 0) || (dir === 3 && cell % cols === 0)) return null;
    return next;
  };
  const open = (cell: number, dir: Dir) => {
    exits[cell] |= 1 << dir;
    exits[neighbor(cell, dir)] |= 1 << ((dir + 2) % 4);
  };
  for (let i = first; i < first + size; i++) exits[i] = 0;

  const start = first + int(rng, size);
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const cell = stack[stack.length - 1];
    const dir = shuffle(rng, DIRS).find((d) => {
      const next = inSection(cell, d);
      return next !== null && !seen.has(next);
    });
    if (dir === undefined) {
      stack.pop();
      continue;
    }
    open(cell, dir);
    seen.add(neighbor(cell, dir));
    stack.push(neighbor(cell, dir));
  }

  const closed = range(size)
    .flatMap((i) => ([1, 2] as Dir[]).map((dir) => ({ cell: first + i, dir })))
    .filter(({ cell, dir }) => inSection(cell, dir) !== null && !(exits[cell] & (1 << dir)));
  for (const { cell, dir } of shuffle(rng, closed).slice(0, MAP.extraPassages)) open(cell, dir);
}

function trySection(rng: Rng, map: Mansion, section: number, entry: number, config: DifficultyConfig): boolean {
  const { cols, rowsPerSection } = MAP;
  const first = section * rowsPerSection * cols;
  const cells = range(cols * rowsPerSection).map((i) => first + i);
  carveSection(rng, map.exits, section);

  const door = first + (rowsPerSection - 1) * cols + int(rng, cols);
  const free = shuffle(rng, cells.filter((c) => c !== entry && c !== door));
  const traps = new Set(free.slice(0, config.trapsPerSection));

  const fromEntry = distances(map.exits, entry, traps);
  const length = fromEntry.get(door);
  if (length === undefined || length < MAP.minSafePath || length > MAP.maxSafePath) return false;

  // 안전한 최단 경로 하나를 거슬러 올라가며 옆에 붙은 함정을 센다.
  const beside = new Set<number>();
  const fromDoor = distances(map.exits, door, traps);
  for (const cell of cells) {
    if (fromEntry.get(cell)! + fromDoor.get(cell)! !== length) continue;
    for (const dir of DIRS) {
      if (map.exits[cell] & (1 << dir) && traps.has(neighbor(cell, dir))) beside.add(neighbor(cell, dir));
    }
  }
  if (beside.size < MAP.minTrapsBesidePath) return false;

  const spots = free.slice(config.trapsPerSection, config.trapsPerSection + config.landmarksPerSection);
  const covered = (cell: number) => {
    const dist = distances(map.exits, cell);
    return spots.some((s) => (dist.get(s) ?? Infinity) <= MAP.maxStepsToLandmark);
  };
  if (!cells.every(covered)) return false;

  map.traps.push(...traps);
  map.entries.push(entry);
  map.doors.push(door);
  for (const s of spots) map.landmarks[s] = -1;
  return true;
}

export function generateMansion(rng: Rng, config: DifficultyConfig): Mansion {
  const rows = MAP.rowsPerSection * MAP.sections;
  const size = rows * MAP.cols;
  const map: Mansion = {
    cols: MAP.cols,
    rows,
    exits: new Array(size).fill(0),
    traps: [],
    landmarks: new Array(size).fill(null),
    entries: [],
    doors: [],
  };
  let entry = int(rng, MAP.cols);
  for (let section = 0; section < MAP.sections; section++) {
    let tries = 0;
    while (!trySection(rng, map, section, entry, config)) {
      if (++tries > 5000) throw new Error('지도를 만들 수 없습니다. config.ts의 MAP 값을 확인하세요.');
    }
    entry = map.doors[section] + MAP.cols;
  }
  const kinds = shuffle(rng, range(LANDMARK_COUNT));
  map.landmarks = map.landmarks.map((l) => (l === null ? null : kinds.pop()!));
  return map;
}

/** 남은 함정을 피해 cell에서 이 구역의 문까지 가는 최소 걸음 */
export function safeSteps(map: Mansion, cell: number, section: number, sprung: readonly number[]): number {
  const live = new Set(map.traps.filter((t) => !sprung.includes(t)));
  const steps = distances(map.exits, cell, live).get(map.doors[section]);
  if (steps === undefined) throw new Error('문까지 안전한 길이 없습니다.');
  return steps;
}
