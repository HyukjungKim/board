import { MAP, type DifficultyConfig } from '../shared/config';
import { KINDS } from '../shared/furniture';
import type { Dir } from '../shared/protocol';
import { int, range, shuffle, type Rng } from './rng';

export const DIRS: Dir[] = [0, 1, 2, 3];

export interface Mansion {
  cols: number;
  rows: number;
  /** 지도에 그려진 통로. 무너진 곳도 들어 있다. */
  exits: number[];
  /** 무너진 통로 (exits와 같은 비트) */
  rubble: number[];
  traps: number[];
  landmarks: (number | null)[];
  /** 구역마다 들어오는 방 */
  entries: number[];
  /** 구역마다 문 앞의 방. 마지막 것은 탈출구다. */
  doors: number[];
  /** 구역마다, 위치를 찾고 막힌 길을 돌아가느라 최단 경로보다 더 걷는 걸음 */
  detours: number[];
}

/** 실제로 지나갈 수 있는 통로 */
export const openExits = (map: Pick<Mansion, 'exits' | 'rubble'>) => map.exits.map((bits, cell) => bits & ~map.rubble[cell]);

const STEPS = [-MAP.cols, 1, MAP.cols, -1];
export function neighbor(cell: number, dir: Dir): number {
  return cell + STEPS[dir];
}

/** blocked에 있는 방을 피해 from에서 갈 수 있는 모든 방까지의 걸음 수 */
export function distances(exits: number[], from: number, blocked: ReadonlySet<number> = new Set()): Map<number, number> {
  const dist = new Map([[from, 0]]);
  const queue = [from];
  for (const cell of queue) {
    const steps = dist.get(cell)! + 1;
    for (let dir = 0; dir < 4; dir++) {
      if (!(exits[cell] & (1 << dir))) continue;
      const next = cell + STEPS[dir];
      if (dist.has(next) || blocked.has(next)) continue;
      dist.set(next, steps);
      queue.push(next);
    }
  }
  return dist;
}

interface Draft extends Mansion {
  spots: number[][];
}

function carveSection(rng: Rng, exits: number[], section: number, extra: number): void {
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
  for (const { cell, dir } of shuffle(rng, closed).slice(0, extra)) open(cell, dir);
}

/**
 * 위치를 모르는 두 사람이 되어 걸어 본다. 이동 담당이 말해 줄 수 있는 것(통로 모양과 가구)만으로 후보를 좁히고,
 * 어느 후보여도 함정이 아닌 방으로만 간다. 위치를 알아낸 뒤 고른 길 위의 통로를 무너뜨려 다시 돌아가게 한다.
 * 운에 맡겨야 하거나 문에 닿을 수 없으면 null.
 */
function guidedRun(
  exits: number[],
  cells: number[],
  traps: ReadonlySet<number>,
  furniture: ReadonlySet<number>,
  entry: number,
  door: number,
  rubbleCount: number,
): { steps: number; rubble: Map<number, number> } | null {
  const alike = (a: number, b: number) => a === b || (exits[a] === exits[b] && !furniture.has(a) && !furniture.has(b));
  const starts = cells.filter((c) => c !== door);

  const rubble = new Map<number, number>();
  const known = (cell: number) => exits[cell] & ~(rubble.get(cell) ?? 0);
  const visited = new Set([entry]);
  let pos = entry;
  let steps = 0;
  let left = rubbleCount;
  while (pos !== door) {
    if (steps >= MAP.maxGuidedSteps) return null;
    const guesses = starts.map((s) => s - entry).filter((off) => [...visited].every((v) => alike(v, v + off)));
    const found = guesses.length === 1;
    const safe = (cell: number) => guesses.every((off) => !traps.has(cell + off));
    // 찾기 전에는 가장 가까운 새 방으로, 찾은 뒤에는 문으로 간다.
    const from = new Map<number, number>();
    const queue = [pos];
    let goal: number | null = null;
    for (const cell of queue) {
      if (found ? cell === door : !visited.has(cell)) {
        goal = cell;
        break;
      }
      const passable = visited.has(cell) ? known(cell) : exits[cell];
      for (const dir of DIRS) {
        const next = neighbor(cell, dir);
        if (!(passable & (1 << dir)) || next === pos || from.has(next) || !(visited.has(next) || safe(next))) continue;
        from.set(next, cell);
        queue.push(next);
      }
    }
    if (goal === null) return null;
    const path = [goal];
    while (path[0] !== pos) path.unshift(from.get(path[0])!);
    if (found && left > 0) {
      // 아직 아무도 못 본 통로라야 지금까지의 대화와 어긋나지 않는다.
      const at = path.findIndex((cell, i) => i > 0 && i < path.length - 1 && !visited.has(cell) && !visited.has(path[i + 1]));
      if (at < 0) return null;
      const [a, b] = [path[at], path[at + 1]];
      const dir = DIRS.find((d) => neighbor(a, d) === b)!;
      rubble.set(a, (rubble.get(a) ?? 0) | (1 << dir));
      rubble.set(b, (rubble.get(b) ?? 0) | (1 << ((dir + 2) % 4)));
      left--;
      // 이 통로 앞까지는 그대로 걸어가 보고 나서야 막힌 것을 안다.
      for (const cell of path.slice(1, at + 1)) {
        visited.add(cell);
        steps++;
      }
      pos = a;
      continue;
    }
    pos = path[1];
    visited.add(pos);
    steps++;
  }
  return left === 0 ? { steps, rubble } : null;
}

function trySection(rng: Rng, map: Draft, section: number, gate: number, config: DifficultyConfig): boolean {
  const { cols, rowsPerSection } = MAP;
  const first = section * rowsPerSection * cols;
  const cells = range(cols * rowsPerSection).map((i) => first + i);

  const door = first + (rowsPerSection - 1) * cols + int(rng, cols);
  const free = shuffle(rng, cells.filter((c) => c !== door && !(config.guideSeesPosition && c === gate)));
  const traps = new Set(free.slice(0, config.trapsPerSection));
  const spots = free.slice(config.trapsPerSection, config.trapsPerSection + config.landmarksPerSection);
  // 위치를 숨기는 난이도에서는 문이 엉뚱한 방으로 이어진다. 가구가 없고, 똑같이 생긴 방이 여럿인 곳을 고른다.
  const bare = cells.filter((c) => c !== door && !spots.includes(c));
  const entry = config.guideSeesPosition
    ? gate
    : free.find((c) => !traps.has(c) && !spots.includes(c) && bare.filter((b) => map.exits[b] === map.exits[c]).length >= MAP.minLookalikeRooms);
  if (entry === undefined) return false;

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

  const covered = new Set<number>();
  for (const spot of spots) {
    for (const [cell, steps] of distances(map.exits, spot)) if (steps <= MAP.maxStepsToLandmark) covered.add(cell);
  }
  if (covered.size < cells.length) return false;

  let detour = 0;
  if (!config.guideSeesPosition) {
    const run = guidedRun(map.exits, cells, traps, new Set(spots), entry, door, config.rubblePerSection);
    if (!run) return false;
    for (const cell of cells) map.rubble[cell] = run.rubble.get(cell) ?? 0;
    const shortest = distances(openExits(map), entry, traps).get(door)!;
    if (shortest > MAP.maxSafePath) return false;
    detour = run.steps - shortest;
  }
  map.detours.push(detour);
  map.traps.push(...traps);
  map.entries.push(entry);
  map.doors.push(door);
  map.spots.push(spots);
  return true;
}

export function generateMansion(rng: Rng, config: DifficultyConfig): Mansion {
  const rows = MAP.rowsPerSection * MAP.sections;
  const size = rows * MAP.cols;
  const map: Draft = {
    cols: MAP.cols,
    rows,
    exits: new Array(size).fill(0),
    rubble: new Array(size).fill(0),
    traps: [],
    landmarks: new Array(size).fill(null),
    entries: [],
    doors: [],
    detours: [],
    spots: [],
  };
  let entry = int(rng, MAP.cols);
  for (let section = 0; section < MAP.sections; section++) {
    let tries = 0;
    // 미로 하나에 방 배치를 여러 번 시도해 빨리 만든다.
    carveSection(rng, map.exits, section, config.extraPassages);
    while (!trySection(rng, map, section, entry, config)) {
      if (tries % 12 === 11) carveSection(rng, map.exits, section, config.extraPassages);
      if (++tries > 50000) throw new Error('지도를 만들 수 없습니다. config.ts의 MAP 값을 확인하세요.');
    }
    entry = map.doors[section] + MAP.cols;
  }
  const { spots, ...mansion } = map;
  // 같은 종류는 저택 전체에서 한 구역에만 나온다. 닮은 것끼리는 그 구역 안에서 헷갈린다.
  const kinds = shuffle(rng, range(KINDS.length));
  const take = (looks: number) => {
    const [kind] = kinds.splice(kinds.findIndex((k) => KINDS[k].looks.length >= looks), 1);
    return shuffle(rng, range(KINDS[kind].looks.length)).slice(0, looks).map((look) => kind * 4 + look);
  };
  const groups = spots.map(() => config.lookalikes.map(take));
  spots.forEach((section, s) => {
    const ids = groups[s].flat();
    section.forEach((cell, i) => (mansion.landmarks[cell] = ids[i] ?? take(1)[0]));
  });
  return mansion;
}

/** 남은 함정을 피해 cell에서 이 구역의 문까지 가는 최소 걸음 */
export function safeSteps(map: Mansion, cell: number, section: number, sprung: readonly number[]): number {
  const live = new Set(map.traps.filter((t) => !sprung.includes(t)));
  const steps = distances(openExits(map), cell, live).get(map.doors[section]);
  if (steps === undefined) throw new Error('문까지 안전한 길이 없습니다.');
  return steps;
}
