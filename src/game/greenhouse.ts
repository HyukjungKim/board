import { DIFFICULTIES, FLOOD, GREENHOUSE, type Difficulty } from '../shared/config';
import { KINDS } from '../shared/furniture';
import type { Dir } from '../shared/protocol';
import { DIRS } from './map';
import { int, range, shuffle, type Rng } from './rng';

/** 한 사람이 걷는 온실. 방 번호는 왼쪽 위에서부터 센다. */
export interface House {
  exits: number[];
  landmarks: (number | null)[];
  /** 방을 지나는 물길의 번호 */
  canals: (number | null)[];
  /** 그 방의 밸브가 옮기는 물길의 번호 */
  valves: (number | null)[];
  entry: number;
  gate: number;
}
/** 물길로 이어진 두 온실. 물길의 물은 언제나 둘 가운데 한쪽에만 있다. */
export interface Garden {
  houses: [House, House];
  /** 물길마다 새겨진 문양 */
  marks: number[];
  /** 처음에 물이 있는 온실 (물길 번호 순서) */
  water: number[];
}

const { cols, rows } = GREENHOUSE;
export const ROOMS = cols * rows;
const STEPS = [-cols, 1, cols, -1];
export const neighborIn = (cell: number, dir: Dir) => cell + STEPS[dir];
/** 문양은 둘씩 닮았다: 2n과 2n+1 */
export const MARKS = 12;
const inside = (cell: number, dir: Dir) => [cell >= cols, cell % cols < cols - 1, cell < ROOMS - cols, cell % cols > 0][dir];

export const isFlooded = (house: House, side: number, water: readonly number[], cell: number) => {
  const canal = house.canals[cell];
  return canal !== null && water[canal] === side;
};

/** 두 말의 자리와 물의 위치를 숫자 하나로 묶는다. 물이 동쪽(1)에 있으면 비트가 1이다. */
const encode = (a: number, b: number, bits: number) => a + ROOMS * (b + ROOMS * bits);
const toBits = (water: readonly number[]) => water.reduce((sum, side, i) => sum | (side << i), 0);

interface Graph {
  states: number;
  /** 온실마다, 물의 위치마다 지금 잠긴 방 */
  wet: boolean[][][];
}
function graphOf({ houses, marks }: Garden): Graph {
  const settings = 1 << marks.length;
  return {
    states: ROOMS * ROOMS * settings,
    wet: houses.map((house, h) => range(settings).map((bits) => house.canals.map((c) => c !== null && ((bits >> c) & 1) === h))),
  };
}

/** 어디서든 두 사람이 모두 수문에 닿기까지 필요한 최소 턴. 걸음은 되돌릴 수 있으므로 수문에서부터 거꾸로 센다. */
export function turnsLeft(garden: Garden): Int16Array {
  const { houses, marks } = garden;
  const { states, wet } = graphOf(garden);
  const dist = new Int16Array(states).fill(-1);
  const queue = new Int32Array(states);
  let tail = 0;
  const visit = (state: number, d: number) => {
    if (dist[state] >= 0) return;
    dist[state] = d;
    queue[tail++] = state;
  };
  for (let bits = 0; bits < 1 << marks.length; bits++) visit(encode(houses[0].gate, houses[1].gate, bits), 0);
  for (let head = 0; head < tail; head++) {
    const state = queue[head];
    const at = [state % ROOMS, Math.floor(state / ROOMS) % ROOMS];
    const bits = Math.floor(state / (ROOMS * ROOMS));
    const d = dist[state] + 1;
    for (const h of [0, 1]) {
      const house = houses[h];
      for (const dir of DIRS) {
        const next = at[h] + STEPS[dir];
        if (house.exits[at[h]] & (1 << dir) && !wet[h][bits][next]) visit(h ? encode(at[0], next, bits) : encode(next, at[1], bits), d);
      }
      const valve = house.valves[at[h]];
      if (valve === null) continue;
      const turned = bits ^ (1 << valve);
      if (!wet[0][turned][at[0]] && !wet[1][turned][at[1]]) visit(encode(at[0], at[1], turned), d);
    }
  }
  return dist;
}

export const turnsFrom = (garden: Garden, pos: readonly [number, number], water: readonly number[], table = turnsLeft(garden)) => {
  const turns = table[encode(pos[0], pos[1], toBits(water))];
  if (turns < 0) throw new Error('수문까지 가는 길이 없습니다.');
  return turns;
};

/** 물의 위치마다, 방에서 걸어서 갈 수 있는 방들을 비트로 모은 것. 잠긴 방은 0이다. */
function areasOf(house: House, side: number, canals: number): Uint16Array[] {
  return range(1 << canals).map((bits) => {
    const areas = new Uint16Array(ROOMS);
    const dry = (cell: number) => house.canals[cell] === null || ((bits >> house.canals[cell]!) & 1) !== side;
    for (let cell = 0; cell < ROOMS; cell++) {
      if (areas[cell] || !dry(cell)) continue;
      const cells = [cell];
      let area = 1 << cell;
      for (let i = 0; i < cells.length; i++)
        for (const dir of DIRS) {
          const next = cells[i] + STEPS[dir];
          if (!(house.exits[cells[i]] & (1 << dir)) || area & (1 << next) || !dry(next)) continue;
          area |= 1 << next;
          cells.push(next);
        }
      for (const c of cells) areas[c] = area;
    }
    return areas;
  });
}

/** 걸음은 세지 않고, 밸브를 적어도 몇 번 돌려야 하는지. idle은 밸브를 돌리지 않는 온실. 풀 수 없으면 Infinity. */
export function valvesNeeded({ houses, marks, water }: Garden, idle?: number, areas = houses.map((h, side) => areasOf(h, side, marks.length))): number {
  const goal = houses.map((h) => 1 << h.gate);
  const start = toBits(water);
  let layer = [[areas[0][start][houses[0].entry], areas[1][start][houses[1].entry], start]];
  const seen = new Set<number>();
  for (let turned = 0; layer.length; turned++) {
    const later: number[][] = [];
    for (const here of layer) {
      const [a, b, bits] = here;
      const id = (a * 65536 + b) * 16 + bits;
      if (seen.has(id)) continue;
      seen.add(id);
      if (a & goal[0] && b & goal[1]) return turned;
      for (const h of [0, 1]) {
        if (h === idle) continue;
        houses[h].valves.forEach((valve, cell) => {
          if (valve === null || !(here[h] & (1 << cell))) return;
          const next = bits ^ (1 << valve);
          // 상대는 물에 닿지 않는 곳이면 어디에 서 있어도 된다.
          const spots = new Set(range(ROOMS).filter((c) => here[1 - h] & (1 << c)).map((c) => areas[1 - h][next][c]));
          spots.delete(0);
          for (const spot of spots) later.push(h ? [spot, areas[1][next][cell], next] : [areas[0][next][cell], spot, next]);
        });
      }
    }
    layer = later;
  }
  return Infinity;
}

/** 물에 휩쓸려 입구로 돌아간 뒤에도 언제나 풀 수 있는지 */
function alwaysOpen({ houses, marks }: Garden, table: Int16Array): boolean {
  for (let h = 0; h < 2; h++)
    for (let cell = 0; cell < ROOMS; cell++) {
      const valve = houses[h].valves[cell];
      if (valve === null) continue;
      const { entry, canals } = houses[1 - h];
      for (let bits = 0; bits < 1 << marks.length; bits++) {
        // 물이 상대 쪽으로 넘어가는 순간만 본다.
        if (((bits >> valve) & 1) !== h || !canals.includes(valve)) continue;
        const turned = bits ^ (1 << valve);
        if (table[h ? encode(entry, cell, turned) : encode(cell, entry, turned)] < 0) return false;
      }
    }
  return true;
}

function carve(rng: Rng): number[] {
  const exits = new Array<number>(ROOMS).fill(0);
  const open = (cell: number, dir: Dir) => {
    exits[cell] |= 1 << dir;
    exits[cell + STEPS[dir]] |= 1 << ((dir + 2) % 4);
  };
  const stack = [int(rng, ROOMS)];
  const seen = new Set(stack);
  while (stack.length) {
    const cell = stack[stack.length - 1];
    const dir = shuffle(rng, DIRS).find((d) => inside(cell, d) && !seen.has(cell + STEPS[d]));
    if (dir === undefined) {
      stack.pop();
      continue;
    }
    open(cell, dir);
    seen.add(cell + STEPS[dir]);
    stack.push(cell + STEPS[dir]);
  }
  const closed = range(ROOMS).flatMap((cell) => ([1, 2] as Dir[]).filter((d) => inside(cell, d) && !(exits[cell] & (1 << d))).map((d) => [cell, d] as const));
  for (const [cell, dir] of shuffle(rng, closed).slice(0, GREENHOUSE.extraPassages)) open(cell, dir);
  return exits;
}

function steps(exits: number[], from: number, to: number): number {
  const dist = new Map([[from, 0]]);
  const queue = [from];
  for (const cell of queue)
    for (const dir of DIRS) {
      const next = cell + STEPS[dir];
      if (!(exits[cell] & (1 << dir)) || dist.has(next)) continue;
      dist.set(next, dist.get(cell)! + 1);
      queue.push(next);
    }
  return dist.get(to)!;
}

function layHouse(rng: Rng, canals: number, valves: number[]): House | null {
  const exits = carve(rng);
  const [entry, gate, ...rest] = shuffle(rng, range(ROOMS));
  if (steps(exits, entry, gate) < GREENHOUSE.minSteps) return null;
  const house: House = { exits, entry, gate, landmarks: new Array(ROOMS).fill(null), canals: new Array(ROOMS).fill(null), valves: new Array(ROOMS).fill(null) };
  const free = new Set(rest);
  for (const valve of valves) {
    const cell = rest.find((c) => free.has(c))!;
    house.valves[cell] = valve;
    free.delete(cell);
  }
  const [low, high] = GREENHOUSE.roomsPerCanal;
  for (let canal = 0; canal < canals; canal++) {
    // 물길은 통로로 이어진 방들을 지난다.
    const start = shuffle(rng, [...free])[0];
    if (start === undefined) return null;
    const path = [start];
    free.delete(start);
    for (let n = low + int(rng, high - low + 1); path.length < n; ) {
      const next = shuffle(rng, path.flatMap((c) => DIRS.filter((d) => exits[c] & (1 << d)).map((d) => c + STEPS[d]))).find((c) => free.has(c));
      if (next === undefined) break;
      path.push(next);
      free.delete(next);
    }
    for (const cell of path) house.canals[cell] = canal;
  }
  return house;
}

/** 문양을 고른다. similar면 닮은 짝을 되도록 함께 넣는다. */
export function pickMarks(rng: Rng, count: number, similar: boolean): number[] {
  const kinds = shuffle(rng, range(MARKS / 2));
  const marks = similar ? kinds.flatMap((k) => [k * 2, k * 2 + 1]) : kinds.map((k) => k * 2 + int(rng, 2));
  return shuffle(rng, marks.slice(0, count));
}

const POOL = 24;

function layGarden(rng: Rng, difficulty: Difficulty): Garden {
  const { canals, minValves, similarMarks } = FLOOD[difficulty];
  const marks = pickMarks(rng, canals, similarMarks);
  for (let tries = 0; tries < 400; tries++) {
    // 밸브는 두 온실에 나눠 둔다. 어느 쪽도 혼자서는 길을 다 열 수 없다.
    const split = shuffle(rng, range(canals));
    const cut = 1 + int(rng, canals - 1);
    // 온실을 여러 채 지어 두고 짝을 바꿔 가며 맞춰 본다.
    const pools = [split.slice(0, cut), split.slice(cut)].map((valves, side) =>
      range(POOL)
        .map(() => layHouse(rng, canals, valves))
        .filter((h) => h !== null)
        .map((house) => ({ house, areas: areasOf(house, side, canals) })),
    );
    if (pools.some((pool) => !pool.length)) continue;
    for (let pairs = 0; pairs < POOL * POOL; pairs++) {
      const [west, east] = pools.map((pool) => pool[int(rng, pool.length)]);
      const garden: Garden = { houses: [west.house, east.house], marks, water: range(canals).map(() => int(rng, 2)) };
      const areas = [west.areas, east.areas];
      const needed = valvesNeeded(garden, undefined, areas);
      if (needed < minValves || needed === Infinity) continue;
      if ([0, 1].some((idle) => valvesNeeded(garden, idle, areas) < Infinity)) continue;
      const table = turnsLeft(garden);
      const turns = table[encode(west.house.entry, east.house.entry, toBits(garden.water))];
      if (turns >= GREENHOUSE.minTurns && turns <= GREENHOUSE.maxTurns && alwaysOpen(garden, table)) return garden;
    }
  }
  throw new Error('온실을 만들 수 없습니다. config.ts의 FLOOD와 GREENHOUSE 값을 확인하세요.');
}

export function generateGardens(rng: Rng, difficulty: Difficulty): Garden[] {
  const gardens = range(GREENHOUSE.sections).map(() => layGarden(rng, difficulty));
  const { lookalikes } = DIFFICULTIES[difficulty];
  for (const { houses } of gardens) {
    // 한 구역의 두 온실에는 같은 종류가 겹쳐 나오지 않는다. 닮은 것끼리는 한 온실 안에서 헷갈린다.
    const kinds = shuffle(rng, range(KINDS.length));
    const take = (looks: number) => {
      const [kind] = kinds.splice(kinds.findIndex((k) => KINDS[k].looks.length >= looks), 1);
      return shuffle(rng, range(KINDS[kind].looks.length)).slice(0, looks).map((look) => kind * 4 + look);
    };
    const groups = houses.map(() => lookalikes.flatMap(take));
    houses.forEach((house, h) => {
      const spots = shuffle(rng, range(ROOMS).filter((c) => house.valves[c] === null && c !== house.gate)).slice(0, FLOOD[difficulty].landmarks);
      spots.forEach((cell, i) => (house.landmarks[cell] = groups[h][i] ?? take(1)[0]));
    });
  }
  return gardens;
}
