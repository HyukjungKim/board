import type { Chapter, Difficulty } from './config';

/** 0 위, 1 오른쪽, 2 아래, 3 왼쪽 */
export type Dir = 0 | 1 | 2 | 3;
export type Seat = 0 | 1;
export type Role = 'mover' | 'guide';
export type Phase = 'lobby' | 'explore' | 'door' | 'page' | 'ready' | 'final' | 'won' | 'lost';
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
  /** 1장: 쇠창살로 잠긴 쪽 */
  barred?: Dir[];
  /** 2장: 물때 없음, 물때만 있음, 잠김 */
  water?: 'dry' | 'stain' | 'flood';
  /** 2장: 통로 너머가 잠겨 지나갈 수 없는 쪽. 지금 선 방에만 넣는다. */
  wet?: Dir[];
  /** 2장: 밸브의 문양과, 그 물이 지금 내 온실에 있는지 */
  valve?: { mark: number; here: boolean };
  /** 2장: 다음 구역으로 가는 수문 */
  gate?: boolean;
}

/** 2장: 상대가 걷는 온실의 도면 */
export interface Chart {
  cols: number;
  rows: number;
  exits: number[];
  landmarks: (number | null)[];
  /** 방을 지나는 물길의 문양 */
  canals: (number | null)[];
  /** 밸브에 새겨진 문양 */
  valves: (number | null)[];
  gate: number;
  /** 상대의 위치와 지금 잠긴 방. Easy에서만 보인다. */
  marker: number | null;
  flooded: number[] | null;
}

/** 찢어진 자국. 위, 가운데, 아래가 저마다 0 곧음, 1 앞쪽 조각이 튀어나옴, 2 뒤쪽 조각이 튀어나옴 */
export type Tear = [number, number, number];
export type DiaryView =
  | { side: 'fronts'; title: string; lines: { text: string; tear: Tear | null }[] }
  | { side: 'backs'; title: string; pieces: { text: string; tear: Tear }[]; slots: (number | null)[] };
export interface DiaryPage {
  title: string;
  lines: string[];
}

/** 마지막 수문. 내 물탱크는 상대의 손잡이로만 움직인다. */
export interface SluiceView {
  tanks: number[];
  target: number[];
  /** 상대가 쥔 손잡이의 문양과, 그것이 내 물탱크의 물을 옮기는 길 */
  sheet: { mark: number; from: number; to: number }[];
  /** 내가 쥔 손잡이의 문양 */
  handles: number[];
  /** 물이 넘치기 전까지 남은 손잡이 횟수 */
  left: number;
  round: number;
  rounds: number;
  done: boolean;
  partnerDone: boolean;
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

/** 1장: 안내 담당의 지도와 열쇠 꾸러미 */
export interface GuideMap extends FullMap {
  /** 말의 위치. Easy에서만 보인다. */
  marker: number | null;
  /** 찢겨 나가 비어 있는 방. 이 방들의 통로, 함정, 가구는 보내지 않는다. */
  torn: number[];
  /** 구역마다 조각이 떨어진 방. 주웠으면 null */
  scraps: (number | null)[];
  /** 쇠창살이 가로막은 통로. dir은 1 오른쪽 아니면 2 아래 */
  bars: { cell: number; dir: Dir; open: boolean }[];
  /** 지금 구역의 꾸러미에 달린 열쇠의 생김새 */
  keys: number[];
}

export interface ResultStats {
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
}
export interface GameResult extends ResultStats {
  map: FullMap;
  trail: number[];
}

export interface FloodResult extends ResultStats {
  valves: number;
  pages: DiaryPage[];
}

export type EventKind = 'trap' | 'swept' | 'valve' | 'scrap' | 'unlock' | 'wrongKey' | 'noLock' | 'caught' | 'wrong' | 'door' | 'timeout' | 'finalWrong' | 'halfDone';

export interface GameView {
  chapter: Chapter;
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
  /** 끝난 뒤 다음에 할 장으로 고른 것 */
  pick: { me: Chapter | null; partner: Chapter | null };
  partner: { joined: boolean; online: boolean };
  /** 자리를 잃은 기기가 다시 들어오려고 기다리는지 */
  rejoinRequest: boolean;
  /** mine: 내가 한 일이거나 내가 당한 일인지 */
  event: { id: number; kind: EventKind; mine?: boolean } | null;
  rooms?: RoomCell[];
  map?: GuideMap;
  /** 1장: 앞에 선 자물쇠에 새겨진 열쇠의 생김새 */
  lock?: number;
  puzzle?: PuzzleView;
  final?: FinalView;
  timer?: { remainingMs: number; paused: boolean };
  result?: GameResult;
  /** 2장: 걷기 시작한 방에서 본 내 위치 */
  at?: { x: number; y: number };
  chart?: Chart;
  /** 2장: 수문 앞에 서 있는지 */
  atGate?: { me: boolean; partner: boolean };
  diary?: DiaryView;
  page?: DiaryPage;
  sluice?: SluiceView;
  ending?: FloodResult;
}

export type Action =
  | { t: 'ready'; chapter?: Chapter }
  | { t: 'valve' }
  | { t: 'pour'; handle: number }
  | { t: 'move'; dir: Dir }
  | { t: 'key'; index: number }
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
