import type { Dir } from '../src/shared/protocol';

/** 상대의 도면에서 읽은 것. 물길과 밸브는 문양의 번호로 적는다. */
export interface Plan {
  cols: number;
  exits: number[];
  landmarks: (number | null)[];
  canals: (number | null)[];
  valves: (number | null)[];
  gate: number;
}
/** 걷는 사람이 지금 선 방을 보고 말해 주는 것. 방향은 도면 기준이다. */
export interface Seen {
  exits: Dir[];
  wet: Dir[];
  landmark: number | null;
  stained: boolean;
  valve: number | null;
  /** 밸브의 물이 이쪽 온실에 있는지 */
  here: boolean;
  gate: boolean;
}
export type Step = { side: number; dir: Dir } | { side: number; valve: true };

interface State {
  at: [number, number];
  /** 물이 동쪽(1)에 있는 물길을 비트로 모은 것 */
  bits: number;
}

/**
 * 두 사람의 대화. 서로 본 것을 말해 가능한 상황을 줄여 나간다.
 * 게임의 상태는 보지 않고, 두 화면에 보이는 것만 쓴다.
 */
export class TableTalk {
  private marks: number[];
  private states: State[] = [];
  private seen: [Seen, Seen] | null = null;
  constructor(private plans: [Plan, Plan]) {
    this.marks = [...new Set(plans.flatMap((p) => [...p.canals, ...p.valves]).filter((m) => m !== null))];
    const cells = [...plans[0].exits.keys()];
    for (const a of cells) for (const b of cells) for (let bits = 0; bits < 1 << this.marks.length; bits++) this.states.push({ at: [a, b], bits });
  }

  private flooded(side: number, cell: number, bits: number): boolean {
    const mark = this.plans[side].canals[cell];
    return mark !== null && ((bits >> this.marks.indexOf(mark)) & 1) === side;
  }
  private beyond(side: number, cell: number, dir: Dir) {
    return cell + [-this.plans[side].cols, 1, this.plans[side].cols, -1][dir];
  }
  private fits(s: State, side: number, seen: Seen): boolean {
    const p = this.plans[side];
    const cell = s.at[side];
    if (p.exits[cell] !== seen.exits.reduce((sum: number, d) => sum | (1 << d), 0)) return false;
    if (p.landmarks[cell] !== seen.landmark || p.valves[cell] !== seen.valve || (p.gate === cell) !== seen.gate) return false;
    if ((p.canals[cell] !== null) !== seen.stained || this.flooded(side, cell, s.bits)) return false;
    if (seen.valve !== null && (((s.bits >> this.marks.indexOf(seen.valve)) & 1) === side) !== seen.here) return false;
    return seen.exits.every((d) => this.flooded(side, this.beyond(side, cell, d), s.bits) === seen.wet.includes(d));
  }

  look(seen: [Seen, Seen]): void {
    this.seen = seen;
    this.states = this.states.filter((s) => seen.every((v, side) => this.fits(s, side, v)));
    if (!this.states.length) throw new Error('두 사람의 말이 맞지 않는다.');
  }

  private after(s: State, step: Step): State | null {
    const cell = s.at[step.side];
    if ('valve' in step) {
      const mark = this.plans[step.side].valves[cell];
      return mark === null ? null : { at: s.at, bits: s.bits ^ (1 << this.marks.indexOf(mark)) };
    }
    if (!(this.plans[step.side].exits[cell] & (1 << step.dir))) return null;
    const next = this.beyond(step.side, cell, step.dir);
    if (this.flooded(step.side, next, s.bits)) return null;
    return { at: step.side ? [s.at[0], next] : [next, s.at[1]], bits: s.bits };
  }
  private safe = (s: State) => !this.flooded(0, s.at[0], s.bits) && !this.flooded(1, s.at[1], s.bits);

  /** 이 상황이라면 수문까지 가는 가장 짧은 길의 첫걸음 */
  private first(start: State): Step | null {
    const key = (s: State) => s.at[0] + 16 * (s.at[1] + 16 * s.bits);
    const steps: Step[] = [0, 1].flatMap((side) => [...([0, 1, 2, 3] as Dir[]).map((dir) => ({ side, dir })), { side, valve: true as const }]);
    const seen = new Set([key(start)]);
    const queue: { s: State; by: Step | null }[] = [{ s: start, by: null }];
    for (const { s, by } of queue) {
      if (s.at.every((cell, side) => cell === this.plans[side].gate)) return by;
      for (const step of steps) {
        const next = this.after(s, step);
        if (!next || !this.safe(next) || seen.has(key(next))) continue;
        seen.add(key(next));
        queue.push({ s: next, by: by ?? step });
      }
    }
    return null;
  }

  /** 다음에 할 일. 상대가 휩쓸릴지도 모르는 밸브는 돌리지 않는다. */
  next(): Step {
    for (const s of this.states.slice(0, 40)) {
      const step = this.first(s);
      if (step && ('dir' in step || this.states.every((t) => this.safe(this.after(t, step)!)))) return step;
    }
    const { exits, wet } = this.seen![0];
    return { side: 0, dir: exits.find((d) => !wet.includes(d)) ?? exits[0] };
  }
  did(step: Step): void {
    this.states = this.states.flatMap((s) => this.after(s, step) ?? []);
  }
}
