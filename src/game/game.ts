import { CHAPTERS, type Chapter, type Difficulty } from '../shared/config';
import type { Action, GameView, Seat } from '../shared/protocol';
import { setPaused as pause } from './core';
import { act as actMansion, buildRound, expire as expireMansion, type GameState } from './engine';
import { actFlood, buildFlood, expireFlood, type FloodState } from './flood';
import { floodView } from './flood-view';
import { mansionView, type Presence } from './view';

/** 어느 장이든 하나의 판. 장마다 규칙이 다르므로 여기서 알맞은 엔진으로 넘긴다. */
export type AnyGame = GameState | FloodState;

export const createGame = (difficulty: Difficulty, seed: number, chapter: Chapter = 1, round = 1, moverSeat: Seat = 0): AnyGame =>
  chapter === 1 ? buildRound(difficulty, seed, round, moverSeat) : buildFlood(difficulty, seed, round, moverSeat);

export function act(state: AnyGame, seat: Seat, action: Action, now: number, nextSeed: number): AnyGame | null {
  if (action.t === 'ready' && (state.phase === 'won' || state.phase === 'lost')) return nextRound(state, seat, action.chapter ?? state.chapter, nextSeed);
  return state.chapter === 1 ? actMansion(state, seat, action, now, nextSeed) : actFlood(state, seat, action, now, nextSeed);
}

/** 두 사람이 같은 장을 고르면 새 판을 시작한다. 이겼으면 역할을 바꾸고, 졌으면 그대로 다시 한다. */
function nextRound(current: AnyGame, seat: Seat, chapter: Chapter, nextSeed: number): AnyGame | null {
  if (!Object.hasOwn(CHAPTERS, chapter) || current.pick[seat] === chapter) return null;
  const state = structuredClone(current);
  state.pick[seat] = chapter;
  state.ready[seat] = true;
  if (state.pick[1 - seat] !== chapter) return state;
  const moverSeat = (state.phase === 'won' ? 1 - state.moverSeat : state.moverSeat) as Seat;
  return createGame(state.difficulty, nextSeed, chapter, state.round + 1, moverSeat);
}

export const expire = (state: AnyGame, now: number, nextSeed: number): AnyGame | null =>
  state.chapter === 1 ? expireMansion(state, now, nextSeed) : expireFlood(state, now, nextSeed);
export const setPaused = (state: AnyGame, paused: boolean, now: number): AnyGame | null => pause(state, paused, now);

export const viewFor = (state: AnyGame, seat: Seat, presence: Presence, now: number): GameView =>
  state.chapter === 1 ? mansionView(state, seat, presence, now) : floodView(state, seat, presence, now);
