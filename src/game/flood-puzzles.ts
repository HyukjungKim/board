import { DIFFICULTIES, FLOOD, GREENHOUSE, type Difficulty } from '../shared/config';
import type { Tear } from '../shared/protocol';
import { pickMarks } from './greenhouse';
import { int, range, shuffle, type Rng } from './rng';
import { TORN_PAGES } from './story';

/** 찢어진 일기 한 장. 앞쪽 조각은 순서대로 붙어 있고, 뒤쪽 조각은 흩어져 있다. */
export interface Diary {
  /** 실제로 찢어진 줄의 번호 */
  lines: number[];
  tears: Tear[];
  /** 찢긴 자리가 물에 번져 앞쪽에서 볼 수 없는 줄 */
  blurred: boolean[];
  /** 흩어진 조각이 원래 몇 번째 줄인지 */
  pieces: number[];
  slots: (number | null)[];
}

const differ = (a: Tear, b: Tear) => a.filter((v, i) => v !== b[i]).length;

export function makeDiary(rng: Rng, difficulty: Difficulty, page: number): Diary {
  const { tornLines, similarTears } = FLOOD[difficulty];
  const lines = shuffle(rng, range(TORN_PAGES[page].lines.length)).slice(0, tornLines).sort((a, b) => a - b);
  const every = shuffle(rng, range(27).map((n): Tear => [n % 3, Math.floor(n / 3) % 3, Math.floor(n / 9)])).filter((t) => t.some((v) => v));
  const tears = [every[0]];
  // 닮은 자국은 앞의 자국과 한 군데만 다르다. 그렇지 않으면 되도록 두 군데 넘게 다르다.
  while (tears.length < tornLines) {
    const left = every.filter((t) => !tears.includes(t));
    const last = tears[tears.length - 1];
    tears.push(left.find((t) => (similarTears ? differ(t, last) === 1 : tears.every((u) => differ(t, u) > 1))) ?? left[0]);
  }
  const blurred = shuffle(rng, range(tornLines)).slice(0, DIFFICULTIES[difficulty].smudges);
  let pieces = shuffle(rng, range(tornLines));
  while (pieces.every((p, i) => p === i)) pieces = shuffle(rng, pieces);
  return { lines, tears: shuffle(rng, tears), blurred: range(tornLines).map((i) => blurred.includes(i)), pieces, slots: new Array(tornLines).fill(null) };
}

/** 줄마다 들어갈 조각의 번호 */
export const solveDiary = (diary: Diary) => diary.lines.map((_, line) => diary.pieces.indexOf(line));

/** 물탱크 셋. 손잡이를 당기면 받는 쪽이 차거나 주는 쪽이 빌 때까지 물이 옮겨 간다. */
export interface TankRound {
  start: number[];
  target: number[];
  /** 상대가 쥔 순서대로 늘어놓은 손잡이 */
  handles: { mark: number; from: number; to: number }[];
}
export interface Sluice {
  rounds: TankRound[];
  round: number;
  tanks: number[];
  left: number;
}

export function pour(tanks: readonly number[], { from, to }: { from: number; to: number }): number[] {
  const next = [...tanks];
  const amount = Math.min(tanks[from], GREENHOUSE.tankSize - tanks[to]);
  next[from] -= amount;
  next[to] += amount;
  return next;
}

/** 목표까지 당길 손잡이의 순서 (가장 짧은 것) */
export function solveTanks({ handles, target }: TankRound, from: readonly number[]): number[] | null {
  const paths = new Map<string, number[]>([[from.join(), []]]);
  const queue = [[...from]];
  for (const tanks of queue) {
    const path = paths.get(tanks.join())!;
    if (tanks.join() === target.join()) return path;
    handles.forEach((h, i) => {
      const next = pour(tanks, h);
      if (paths.has(next.join())) return;
      paths.set(next.join(), [...path, i]);
      queue.push(next);
    });
  }
  return null;
}

function makeTanks(rng: Rng, difficulty: Difficulty): TankRound {
  const { handles: count, tankPours, similarMarks } = FLOOD[difficulty];
  const pipes = [0, 1, 2].flatMap((from) => [0, 1, 2].filter((to) => to !== from).map((to) => ({ from, to })));
  for (;;) {
    const marks = pickMarks(rng, count, similarMarks);
    const handles = shuffle(rng, pipes).slice(0, count).map((p, i) => ({ ...p, mark: marks[i] }));
    const start = [0, 1, 2].map(() => int(rng, GREENHOUSE.tankSize + 1));
    // 손잡이를 아무렇게나 여러 번 당겨 본 뒤의 모습 가운데 꼭 그만큼 걸리는 것을 목표로 삼는다.
    for (let i = 0; i < 12; i++) {
      let target = start;
      for (let n = 0; n < tankPours; n++) target = pour(target, handles[int(rng, count)]);
      const round = { start, target, handles };
      if (solveTanks(round, start)!.length === tankPours) return round;
    }
  }
}

export function makeSluice(rng: Rng, difficulty: Difficulty): Sluice {
  const rounds = range(FLOOD[difficulty].tankRounds).map(() => makeTanks(rng, difficulty));
  return { rounds, round: 0, tanks: rounds[0].start, left: poursAllowed(difficulty) };
}
export const poursAllowed = (difficulty: Difficulty) => FLOOD[difficulty].tankPours + FLOOD[difficulty].tankSpare;
