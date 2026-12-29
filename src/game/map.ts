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
  /** 쇠창살 안쪽의 방. 안내 담당의 지도에서는 찢겨 나갔다. 문 앞의 방은 넣지 않는다. */
  torn: number[];
  /** 구역마다 그 지도 조각이 떨어진 방 */
  scraps: number[];
  /** 구역마다 문 둘레를 막은 쇠창살. 이 가운데 하나는 지나야 문에 닿는다. */
  bars: { cell: number; dir: Dir }[][];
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
 * 어느 후보여도 함정이 아닌 방으로만 간다. 쇠창살 안쪽에는 지도 조각을 주운 뒤에야 들어간다.
 * 위치를 알아내면 조각부터 줍고 문으로 간다. 위치를 알아낸 뒤 고른 길 위의 통로를 무너뜨려 다시 돌아가게 한다.
 * 운에 맡겨야 하거나 문에 닿을 수 없으면 null.
 */
function guidedRun(
  exits: number[],
  cells: number[],
  traps: ReadonlySet<number>,
  furniture: ReadonlySet<number>,
  entry: number,
  door: number,
  outside: number[],
  bars: number[],
  scrap: number,
  rubbleCount: number,
): { steps: number; rubble: Map<number, number> } | null {
  // 쇠창살이 어느 쪽에 있는지는 두 사람 모두에게 보인다.
  const alike = (a: number, b: number) => a === b || (exits[a] === exits[b] && bars[a] === bars[b] && !furniture.has(a) && !furniture.has(b));
  let held = false;

  const rubble = new Map<number, number>();
  const known = (cell: number) => exits[cell] & ~(rubble.get(cell) ?? 0);
  const visited = new Set([entry]);
  let pos = entry;
  let steps = 0;
  let left = rubbleCount;
  while (pos !== door) {
    if (steps >= MAP.maxGuidedSteps) return null;
    const guesses = outside.map((s) => s - entry).filter((off) => [...visited].every((v) => alike(v, v + off)));
    const found = guesses.length === 1;
    const safe = (cell: number) => guesses.every((off) => !traps.has(cell + off));
    // 찾기 전에는 가장 가까운 새 방으로, 찾은 뒤에는 조각을 주워 문으로 간다.
    const target = held ? door : scrap;
    const from = new Map<number, number>();
    const queue = [pos];
    let goal: number | null = null;
    for (const cell of queue) {
      if (found ? cell === target : !visited.has(cell)) {
        goal = cell;
        break;
      }
      const passable = (visited.has(cell) ? known(cell) : exits[cell]) & ~(found && held ? 0 : bars[cell]);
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
    // 아직 아무도 못 본 통로를 무너뜨려야 지금까지의 대화와 어긋나지 않는다.
    const at = found && left > 0 ? path.findIndex((cell, i) => i > 0 && i < path.length - 1 && !visited.has(cell) && !visited.has(path[i + 1]) && !DIRS.some((d) => bars[cell] & (1 << d) && neighbor(cell, d) === path[i + 1])) : -1;
    if (at < 0 && found && held && left > 0) return null;
    if (at >= 0) {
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
    if (pos === scrap) held = true;
    steps++;
  }
  return left === 0 ? { steps, rubble } : null;
}

/** 두 방 사이의 통로를 양쪽에서 막는다. */
function wall(exits: number[], cell: number, dir: Dir): void {
  exits[cell] &= ~(1 << dir);
  exits[neighbor(cell, dir)] &= ~(1 << ((dir + 2) % 4));
}

function trySection(rng: Rng, map: Draft, section: number, gate: number, config: DifficultyConfig): boolean {
  const { cols, rowsPerSection } = MAP;
  const first = section * rowsPerSection * cols;
  const cells = range(cols * rowsPerSection).map((i) => first + i);

  const door = first + (rowsPerSection - 1) * cols + int(rng, cols);
  // 문 둘레의 방을 쇠창살로 막는다. 안쪽에 함정이 있어야 지도 조각이 아쉽다.
  const column = Math.max(0, Math.min(cols - config.tornColumns, (door % cols) - int(rng, config.tornColumns)));
  const vault = new Set(cells.filter((c) => c >= first + (rowsPerSection - 2) * cols && c % cols >= column && c % cols < column + config.tornColumns));
  const free = shuffle(rng, cells.filter((c) => c !== door && !(config.guideSeesPosition && c === gate)));
  const inside = free.filter((c) => vault.has(c));
  const traps = new Set([inside[0], ...free.filter((c) => c !== inside[0]).slice(0, config.trapsPerSection - 1)]);
  const left = free.filter((c) => !traps.has(c));
  // 가구 둘은 안쪽에 두어, 바깥에 똑같이 생긴 방이 넉넉히 남게 한다.
  const treasures = left.filter((c) => vault.has(c)).slice(0, 2);
  const spots = [...treasures, ...left.filter((c) => !treasures.includes(c))].slice(0, config.landmarksPerSection);
  const exits = [...map.exits];
  const ways = shuffle(rng, [...vault].flatMap((cell) => DIRS.filter((d) => exits[cell] & (1 << d) && !vault.has(neighbor(cell, d))).map((dir) => ({ cell, dir }))));
  if (ways.length < config.barsPerSection) return false;
  for (const { cell, dir } of ways.splice(config.barsPerSection)) wall(exits, cell, dir);
  const bars = ways.map(({ cell, dir }) => (dir === 1 || dir === 2 ? { cell, dir } : { cell: neighbor(cell, dir), dir: ((dir + 2) % 4) as Dir }));
  const barred = exits.map(() => 0);
  for (const { cell, dir } of bars) {
    barred[cell] |= 1 << dir;
    barred[neighbor(cell, dir)] |= 1 << ((dir + 2) % 4);
  }
  const outside = cells.filter((c) => !vault.has(c));
  // 위치를 숨기는 난이도에서는 문이 엉뚱한 방으로 이어진다. 가구가 없고, 똑같이 생긴 방이 여럿인 곳을 고른다.
  const bare = outside.filter((c) => !spots.includes(c));
  const alikeRooms = (c: number) => bare.reduce((n, b) => n + Number(exits[b] === exits[c] && barred[b] === barred[c]), 0);
  const entry = config.guideSeesPosition
    ? gate
    : free.find((c) => !traps.has(c) && !spots.includes(c) && !vault.has(c) && alikeRooms(c) >= MAP.minLookalikeRooms);
  if (entry === undefined || vault.has(entry)) return false;
  if (distances(exits, door).size < cells.length) return false;

  const fromEntry = distances(exits, entry, traps);
  const length = fromEntry.get(door);
  if (length === undefined || length < MAP.minSafePath || length > MAP.maxSafePath) return false;

  // 안전한 최단 경로 하나를 거슬러 올라가며 옆에 붙은 함정을 센다.
  const beside = new Set<number>();
  const fromDoor = distances(exits, door, traps);
  for (const cell of cells) {
    if (fromEntry.get(cell)! + fromDoor.get(cell)! !== length) continue;
    for (const dir of DIRS) {
      if (exits[cell] & (1 << dir) && traps.has(neighbor(cell, dir))) beside.add(neighbor(cell, dir));
    }
  }
  if (beside.size < MAP.minTrapsBesidePath) return false;

  const covered = new Set<number>();
  for (const spot of spots) {
    for (const [cell, steps] of distances(exits, spot)) if (steps <= MAP.maxStepsToLandmark) covered.add(cell);
  }
  if (covered.size < cells.length) return false;

  const reach = distances(exits, entry, new Set([...traps, ...vault]));
  const scrap = free.find((c) => !spots.includes(c) && !traps.has(c) && (reach.get(c) ?? 0) >= MAP.minStepsToScrap);
  if (scrap === undefined) return false;
  let detour = reach.get(scrap)! + distances(exits, scrap, traps).get(door)! - length;
  if (!config.guideSeesPosition) {
    const run = guidedRun(exits, cells, traps, new Set(spots), entry, door, outside, barred, scrap, config.rubblePerSection);
    if (!run) return false;
    for (const cell of cells) map.rubble[cell] = run.rubble.get(cell) ?? 0;
    const shortest = distances(openExits({ exits, rubble: map.rubble }), entry, traps).get(door)!;
    if (shortest > MAP.maxSafePath) return false;
    detour = run.steps - shortest;
  }
  for (const cell of cells) map.exits[cell] = exits[cell];
  map.detours.push(detour);
  map.torn.push(...[...vault].filter((c) => c !== door));
  map.scraps.push(scrap);
  map.bars.push(bars);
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
    torn: [],
    scraps: [],
    bars: [],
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
