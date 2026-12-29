import type { Difficulty } from './config';

/** 0 위, 1 오른쪽, 2 아래, 3 왼쪽 */
export type Dir = 0 | 1 | 2 | 3;
export type Seat = 0 | 1;
export type Role = 'mover' | 'guide';
export type Phase = 'lobby' | 'explore' | 'door' | 'ready' | 'final' | 'won' | 'lost';
export type Pulse = 'S' | 'L';

/** 얼룩진 줄을 메우는 쪽지: glyph의 방향은 like의 방향에서 시계 방향으로 turn칸 */
export interface GearNote {
  glyph: number;
  like: number;
  turn: 1 | 2 | 3;
}
/** pattern 줄의 렌즈는 like 줄의 렌즈와 같다 */
export interface LampNote {
  pattern: Pulse[];
  like: Pulse[];
}

export interface GearDevice {
  kind: 'gears';
  gears: { glyph: number; metal: number; dir: Dir | null }[];
  notes: GearNote[];
}
export interface GearDecoder {
  kind: 'gears';
  /** 얼룩진 줄은 dir이 null */
  table: { glyph: number; dir: Dir | null }[];
  /** 이 금속의 톱니는 반대로 */
  oppositeMetal: number | null;
  /** 이 줄(0 위, 1 아래)의 톱니는 마지막에 시계 방향으로 한 칸 더 */
  extraTurnRow: number | null;
}
export interface LampDevice {
  kind: 'lamps';
  lamps: { pattern: Pulse[]; square: boolean; lens: number | null }[];
  notes: LampNote[];
}
export interface LampDecoder {
  kind: 'lamps';
  /** 얼룩진 줄은 lens가 null */
  table: { pattern: Pulse[]; lens: number | null }[];
  /** 각진 등은 표에서 한 줄 아래를 읽는다 */
  squareReadsNext: boolean;
  /** 신호를 뒤에서부터 읽는다 */
  reversed: boolean;
}
export type Side = 'left' | 'right';
export interface ClockDevice {
  moth: number;
  pendulum: Side;
  hour: number;
  minute: number;
  done: boolean;
}
export interface ClockDecoder {
  table: { moth: number; hour: number; minute: number }[];
  /** 추가 이쪽에 멈춰 있으면 시침을 정반대로 */
  oppositeSide: Side | null;
  done: boolean;
}
export interface BellDevice {
  wallpaper: number;
  rung: number[];
  round: number;
  rounds: number;
  done: boolean;
}
export interface BellDecoder {
  table: { wallpaper: number; order: number[] }[];
  done: boolean;
}

export type PuzzleView =
  | { side: 'device'; data: GearDevice | LampDevice }
  | { side: 'decoder'; data: GearDecoder | LampDecoder };

export type FinalView =
  | { side: 'clock'; clock: ClockDevice; bells: BellDecoder }
  | { side: 'bells'; clock: ClockDecoder; bells: BellDevice };

/** 이동 담당이 보는 방. 좌표는 지금 서 있는 방을 (0,0)으로 한 상대 위치다. */
export interface RoomCell {
  dx: number;
  dy: number;
  exits: Dir[];
  /** 통로가 있지만 무너져 지나갈 수 없는 쪽 */
  blocked: Dir[];
  landmark: number | null;
  sprung: boolean;
}

export interface FullMap {
  cols: number;
  rows: number;
  /** 방마다 열린 방향의 비트 (1 위, 2 오른쪽, 4 아래, 8 왼쪽) */
  exits: number[];
  landmarks: (number | null)[];
  traps: number[];
  sprung: number[];
  doors: number[];
  /** 무너진 통로의 비트. 탈출한 뒤에만 알려 준다. */
  rubble?: number[];
}

export interface GameResult {
  title: string;
  line: string;
  seconds: number;
  moves: number;
  hearts: number;
  maxHearts: number;
  trapsHit: number;
  catches: number;
  timeouts: number;
  savedTurns: number;
  bonusSeconds: number;
  finalSecondsLeft: number;
  map: FullMap;
  trail: number[];
}

export type EventKind = 'trap' | 'caught' | 'wrong' | 'door' | 'timeout' | 'finalWrong' | 'halfDone';

export interface GameView {
  code: string;
  seat: Seat;
  role: Role;
  difficulty: Difficulty;
  phase: Phase;
  round: number;
  section: number;
  hearts: number;
  maxHearts: number;
  gap: number;
  gapMax: number;
  savedTurns: number;
  bonusSeconds: number;
  ready: { me: boolean; partner: boolean };
  partner: { joined: boolean; online: boolean };
  /** 자리를 잃은 기기가 다시 들어오려고 기다리는지 */
  rejoinRequest: boolean;
  event: { id: number; kind: EventKind } | null;
  rooms?: RoomCell[];
  map?: FullMap & { marker: number | null };
  puzzle?: PuzzleView;
  final?: FinalView;
  timer?: { remainingMs: number; paused: boolean };
  result?: GameResult;
}

export type Action =
  | { t: 'ready' }
  | { t: 'move'; dir: Dir }
  | { t: 'set'; index: number; value: number }
  | { t: 'lever' }
  | { t: 'hand'; hand: 'hour' | 'minute'; value: number }
  | { t: 'clock' }
  | { t: 'bell'; bell: number };

export type ClientMessage = { t: 'join'; token?: string } | { t: 'admit'; ok: boolean } | Action;

export type ServerMessage =
  | { t: 'joined'; token: string }
  | { t: 'view'; view: GameView }
  | { t: 'waiting' }
  | { t: 'refused'; reason: 'missing' | 'full' | 'denied' };

export const PING = 'ping';
export const PONG = 'pong';
/** 같은 자리로 새 연결이 들어와 이전 연결을 닫을 때 */
export const CLOSE_REPLACED = 4001;
export const CLOSE_REFUSED = 4002;
