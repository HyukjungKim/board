import { DIFFICULTIES, FLOOD_RANKS, GREENHOUSE } from '../shared/config';
import type { Chart, DiaryView, FloodResult, GameView, RoomCell, Seat, SluiceView } from '../shared/protocol';
import { isDone, pasterSide, sideOf, type FloodState } from './flood';
import { isFlooded, neighborIn } from './greenhouse';
import { DIRS } from './map';
import { pageOf, TORN_PAGES } from './story';
import { baseView, resultStats, toMansionDir, type Presence } from './view';

const { cols, rows } = GREENHOUSE;
const xy = (cell: number) => [cell % cols, Math.floor(cell / cols)];

/** 내가 걷는 온실에서 가 본 방들. 물길의 문양은 상대의 도면에만 있다. */
function ownRooms(state: FloodState, side: number): RoomCell[] {
  const { houses, marks } = state.gardens[state.section];
  const house = houses[side];
  const pos = state.pos[side];
  const [px, py] = xy(pos);
  const sign = DIFFICULTIES[state.difficulty].flippedView ? -1 : 1;
  return state.visited[side].map((cell) => {
    const [x, y] = xy(cell);
    const open = DIRS.filter((dir) => house.exits[cell] & (1 << dir));
    const valve = house.valves[cell];
    return {
      dx: sign * (x - px) + 0,
      dy: sign * (y - py) + 0,
      exits: open.map((dir) => toMansionDir(state, dir)).sort(),
      blocked: [],
      landmark: house.landmarks[cell],
      sprung: false,
      water: house.canals[cell] === null ? 'dry' : isFlooded(house, side, state.water, cell) ? 'flood' : 'stain',
      ...(cell === pos ? { wet: open.filter((dir) => isFlooded(house, side, state.water, neighborIn(cell, dir))).map((dir) => toMansionDir(state, dir)).sort() } : {}),
      ...(valve === null ? {} : { valve: { mark: marks[valve], here: state.water[valve] === side } }),
      ...(cell === house.gate ? { gate: true } : {}),
    };
  });
}

/** 상대가 걷는 온실의 도면. 어디에 서 있는지, 물이 지금 어느 쪽에 있는지는 Easy에서만 넣는다. */
function chartOf(state: FloodState, side: number): Chart {
  const { houses, marks } = state.gardens[state.section];
  const { exits, landmarks, canals, valves, gate } = houses[side];
  const toMark = (canal: number | null) => (canal === null ? null : marks[canal]);
  const seen = DIFFICULTIES[state.difficulty].guideSeesPosition;
  return {
    cols,
    rows,
    exits,
    landmarks,
    canals: canals.map(toMark),
    valves: valves.map(toMark),
    gate,
    marker: seen ? state.pos[side] : null,
    flooded: seen ? exits.flatMap((_, cell) => (isFlooded(houses[side], side, state.water, cell) ? [cell] : [])) : null,
  };
}

function diaryView(state: FloodState, side: number): DiaryView {
  const { lines, tears, blurred, pieces, slots } = state.diaries[state.section];
  const page = TORN_PAGES[state.section];
  if (side === pasterSide(state.section)) {
    return { side: 'backs', title: page.title, pieces: pieces.map((line) => ({ text: page.lines[lines[line]][1], tear: tears[line] })), slots };
  }
  return { side: 'fronts', title: page.title, lines: lines.map((line, i) => ({ text: page.lines[line][0], tear: blurred[i] ? null : tears[i] })) };
}

function sluiceView(state: FloodState, side: number): SluiceView {
  const mine = state.sluices[side];
  const theirs = state.sluices[1 - side];
  const round = mine.rounds[Math.min(mine.round, mine.rounds.length - 1)];
  return {
    tanks: mine.tanks,
    target: round.target,
    // 상대가 쥔 순서가 드러나지 않도록 관의 차례대로 적는다.
    sheet: [...round.handles].sort((a, b) => a.from - b.from || a.to - b.to).map(({ mark, from, to }) => ({ mark, from, to })),
    handles: isDone(theirs) ? [] : theirs.rounds[theirs.round].handles.map((h) => h.mark),
    left: mine.left,
    round: mine.round,
    rounds: mine.rounds.length,
    done: isDone(mine),
    partnerDone: isDone(theirs),
  };
}

const ending = (state: FloodState): FloodResult => ({
  ...resultStats(state, FLOOD_RANKS),
  valves: state.valves,
  pages: [0, 1, 2].map(pageOf),
});

export function floodView(state: FloodState, seat: Seat, presence: Presence, now: number): GameView {
  const view = baseView(state, seat, presence, now);
  const side = sideOf(state, seat);
  if (state.phase === 'explore') {
    const { houses } = state.gardens[state.section];
    const [x, y] = xy(state.pos[side]);
    const [ex, ey] = xy(houses[side].entry);
    const sign = DIFFICULTIES[state.difficulty].flippedView ? -1 : 1;
    view.rooms = ownRooms(state, side);
    view.at = { x: sign * (x - ex) + 0, y: sign * (y - ey) + 0 };
    view.chart = chartOf(state, 1 - side);
    view.atGate = { me: state.pos[side] === houses[side].gate, partner: state.pos[1 - side] === houses[1 - side].gate };
  }
  if (state.phase === 'door') view.diary = diaryView(state, side);
  if (state.phase === 'page') view.page = pageOf(state.section);
  if (view.timer && !view.timer.paused) view.sluice = sluiceView(state, side);
  if (state.phase === 'won') view.ending = ending(state);
  return view;
}
