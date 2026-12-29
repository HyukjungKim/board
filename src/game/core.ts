import { DIFFICULTIES, FINAL_DOOR, type Chapter, type Difficulty } from '../shared/config';
import type { EventKind, Phase, Role, Seat } from '../shared/protocol';

export interface Stats {
  moves: number;
  trapsHit: number;
  catches: number;
  timeouts: number;
  startedAt: number;
  endedAt: number;
}

/** 모든 장이 함께 쓰는 상태 */
export interface Core {
  chapter: Chapter;
  /** 이 판을 만든 규칙의 번호 */
  rules: number;
  difficulty: Difficulty;
  round: number;
  seed: number;
  /** 1장에서는 이동 담당, 2장에서는 서쪽 온실의 자리 */
  moverSeat: Seat;
  phase: Phase;
  ready: [boolean, boolean];
  /** 끝난 뒤 다음에 할 장으로 고른 것 */
  pick: [Chapter | null, Chapter | null];
  hearts: number;
  section: number;
  gap: number;
  gapMax: number;
  caughtHere: boolean;
  savedTurns: number;
  bonusSeconds: number;
  /** 흐르는 중이면 endsAt, 멈췄으면 remainingMs를 쓴다 */
  timer: { endsAt: number | null; remainingMs: number };
  event: { id: number; kind: EventKind; by?: Seat } | null;
  stats: Stats;
}

export const freshCore = (): Pick<Core, 'phase' | 'ready' | 'pick' | 'section' | 'gap' | 'gapMax' | 'caughtHere' | 'savedTurns' | 'bonusSeconds' | 'timer' | 'event' | 'stats'> => ({
  phase: 'lobby',
  ready: [false, false],
  pick: [null, null],
  section: 0,
  gap: 0,
  gapMax: 0,
  caughtHere: false,
  savedTurns: 0,
  bonusSeconds: 0,
  timer: { endsAt: null, remainingMs: 0 },
  event: null,
  stats: { moves: 0, trapsHit: 0, catches: 0, timeouts: 0, startedAt: 0, endedAt: 0 },
});

export const roleOf = (state: Core, seat: Seat): Role => (state.moverSeat === seat ? 'mover' : 'guide');

export const running = (state: Core, now: number) => state.phase === 'final' && state.timer.endsAt !== null && state.timer.endsAt > now;

export function emit(state: Core, kind: EventKind, by?: Seat): void {
  state.event = { id: (state.event?.id ?? 0) + 1, kind, by };
}

export function loseHeart(state: Core): void {
  state.hearts -= 1;
  if (state.hearts > 0) return;
  state.phase = 'lost';
  state.ready = [false, false];
}

/** 추격자가 한 칸 다가온다. alreadyHurt면 이번 행동에서 하트를 또 잃지 않는다. */
export function chase<T extends Core>(state: T, resetGap: (state: T) => void, alreadyHurt = false): void {
  state.gap -= 1;
  if (state.gap > 0) return;
  state.caughtHere = true;
  state.stats.catches += 1;
  if (!alreadyHurt) loseHeart(state);
  if (state.phase !== 'lost') resetGap(state);
  emit(state, 'caught');
}

export function bankTurns(state: Core): void {
  if (!state.caughtHere) state.savedTurns += Math.max(0, state.gap);
}

/** 두 사람이 모두 누르면 true. 이미 누른 사람이 또 누르면 null */
export function pressReady(state: Core, seat: Seat): boolean | null {
  if (state.ready[seat]) return null;
  state.ready[seat] = true;
  if (!state.ready[0] || !state.ready[1]) return false;
  state.ready = [false, false];
  return true;
}

/** 마지막 문 앞에 선다. 추격자는 더 움직이지 않는다. */
export function reachFinal(state: Core): void {
  state.gap -= 1;
  bankTurns(state);
  state.bonusSeconds = Math.min(FINAL_DOOR.maxBonusSeconds, state.savedTurns * DIFFICULTIES[state.difficulty].secondsPerSavedTurn);
  state.phase = 'ready';
}

export function startFinal(state: Core, now: number): void {
  state.phase = 'final';
  const ms = (FINAL_DOOR.seconds + state.bonusSeconds) * 1000;
  state.timer = { endsAt: now + ms, remainingMs: ms };
}

/** 시간이 다 됐으면 하트를 하나 잃고, 새 퍼즐(renew)로 마지막 문 앞에 다시 선다. */
export function timeUp<T extends Core>(current: T, now: number, renew: (state: T) => void): T | null {
  if (current.phase !== 'final' || current.timer.endsAt === null || current.timer.endsAt > now) return null;
  const state = structuredClone(current);
  state.stats.timeouts += 1;
  state.timer = { endsAt: null, remainingMs: 0 };
  state.phase = 'ready';
  state.ready = [false, false];
  renew(state);
  loseHeart(state);
  emit(state, 'timeout');
  return state;
}

export function wrongFinal<T extends Core>(state: T, now: number, renew: (state: T) => void): T {
  state.timer.endsAt! -= FINAL_DOOR.wrongAnswerSeconds * 1000;
  emit(state, 'finalWrong');
  return timeUp(state, now, renew) ?? state;
}

/** 마지막 문의 절반이 끝났다. 둘 다 끝났으면 탈출이다. */
export function finishHalf(state: Core, both: boolean, now: number): void {
  if (!both) return emit(state, 'halfDone');
  state.phase = 'won';
  state.ready = [false, false];
  state.timer = { endsAt: null, remainingMs: Math.max(0, state.timer.endsAt! - now) };
  state.stats.endedAt = now;
}

/** 두 사람이 모두 연결돼 있을 때만 마지막 문의 시간이 흐른다. */
export function setPaused<T extends Core>(current: T, paused: boolean, now: number): T | null {
  if (current.phase !== 'final' || (current.timer.endsAt === null) === paused) return null;
  const state = structuredClone(current);
  state.timer = paused
    ? { endsAt: null, remainingMs: Math.max(1, state.timer.endsAt! - now) }
    : { endsAt: now + state.timer.remainingMs, remainingMs: state.timer.remainingMs };
  return state;
}
