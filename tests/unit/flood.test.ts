import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, FINAL_DOOR, FLOOD } from '../../src/shared/config';
import type { Dir, Seat } from '../../src/shared/protocol';
import { act, createGame, expire, setPaused, viewFor } from '../../src/game/game';
import { pasterSide, type FloodState } from '../../src/game/flood';
import { solveDiary, solveTanks } from '../../src/game/flood-puzzles';
import { isFlooded, neighborIn } from '../../src/game/greenhouse';
import { DIRS } from '../../src/game/map';
import { int, makeRng } from '../../src/game/rng';
import { LAST_PAGE, TORN_PAGES } from '../../src/game/story';
import { both, choices, doAs, drain, flooded, mendDiary, toSluice, wade } from './flood-helpers';
import { LEVELS, NOW } from './helpers';

const presence = { code: '1234', joined: [true, true] as [boolean, boolean], online: [true, true] as [boolean, boolean], rejoinRequest: false };
const see = (g: FloodState, seat: Seat, now = NOW) => viewFor(g, seat, presence, now);

/** side가 밸브 앞에 서고, 상대는 그 밸브로 잠길 마른 방에 선 상황 */
function aboutToSweep(level: 'Easy' | 'Normal' | 'Hard'): { g: FloodState; side: number } {
  for (let seed = 1; ; seed++) {
    const g = flooded(level, seed);
    const { houses } = g.gardens[0];
    for (const side of [0, 1]) {
      const cell = houses[side].valves.findIndex((v) => v !== null && g.water[v] === side);
      if (cell < 0) continue;
      const canal = houses[side].valves[cell]!;
      g.pos[side] = cell;
      g.pos[1 - side] = houses[1 - side].canals.indexOf(canal);
      return { g, side };
    }
  }
}

describe('온실 걷기', () => {
  it('두 사람 모두 움직이고, 잠긴 방과 벽으로는 갈 수 없으며 그때는 턴도 쓰지 않는다', () => {
    const g = flooded('Normal', 3);
    for (const side of [0, 1]) {
      const house = g.gardens[0].houses[side];
      for (const dir of DIRS) {
        const next = neighborIn(g.pos[side], dir);
        const open = (house.exits[g.pos[side]] & (1 << dir)) > 0 && !isFlooded(house, side, g.water, next);
        const after = act(g, side as Seat, { t: 'move', dir }, NOW, 1) as FloodState | null;
        if (!open) expect(after).toBeNull();
        else expect(after).toMatchObject({ gap: g.gap - 1 });
      }
    }
  });
  it('밸브를 돌리면 물이 반대쪽 온실로 옮겨 간다', () => {
    const { g, side } = aboutToSweep('Normal');
    const { houses } = g.gardens[0];
    g.pos[1 - side] = houses[1 - side].entry;
    const canal = houses[side].valves[g.pos[side]]!;
    const turned = doAs(g, side, { t: 'valve' });
    expect(turned.water[canal]).toBe(1 - side);
    expect(turned).toMatchObject({ gap: g.gap - 1, hearts: 3, valves: 1 });
    expect(see(turned, side as Seat).event).toMatchObject({ kind: 'valve', mine: true });
    expect(see(turned, (1 - side) as Seat).event).toMatchObject({ kind: 'valve', mine: false });
  });
  it('상대가 선 방을 잠그면 상대가 처음 방으로 떠내려가고 하트를 하나 잃는다', () => {
    const { g, side } = aboutToSweep('Normal');
    const swept = doAs(g, side, { t: 'valve' });
    expect(swept.hearts).toBe(2);
    expect(swept.pos[1 - side]).toBe(g.gardens[0].houses[1 - side].entry);
    expect(see(swept, (1 - side) as Seat).event).toMatchObject({ kind: 'swept', mine: true });
    expect(see(swept, (1 - side) as Seat).at).toEqual({ x: 0, y: 0 });
    g.hearts = 1;
    expect(doAs(g, side, { t: 'valve' }).phase).toBe('lost');
  });
  it('밸브가 없는 방에서는 돌릴 수 없고, 한 사람만 수문에 서서는 열리지 않는다', () => {
    const g = flooded('Easy', 2);
    expect(act(g, 0, { t: 'valve' }, NOW, 1)).toBeNull();
    const [west, east] = g.gardens[0].houses;
    g.pos = [west.gate, east.entry];
    expect(see(g, 1).atGate).toEqual({ me: false, partner: true });
    expect(g.phase).toBe('explore');
  });
  it('따라잡히면 하트를 잃고 아낀 턴도 없어진다', () => {
    let g = flooded('Normal', 3);
    g.gap = 1;
    g = doAs(g, 0, choices(g.gardens[0], g.pos, g.water).find((c) => c.side === 0)!.action);
    expect(g).toMatchObject({ hearts: 2, stats: { catches: 1 }, caughtHere: true });
    expect(g.gap).toBeGreaterThan(10);
    expect(mendDiary(wade(g)).savedTurns).toBe(0);
  });
});

describe('찢어진 일기', () => {
  it('뒤쪽 조각을 쥔 사람만 붙일 수 있고, 모두 맞아야 넘어간다', () => {
    const g = wade(flooded('Normal', 4));
    expect(g.phase).toBe('door');
    expect(act(g, (1 - pasterSide(0)) as Seat, { t: 'set', index: 0, value: 0 }, NOW, 1)).toBeNull();
    let bad = g;
    const answer = solveDiary(g.diaries[0]);
    [answer[1], answer[0], ...answer.slice(2)].forEach((value, index) => (bad = doAs(bad, 1, { t: 'set', index, value })));
    const pulled = doAs(bad, 1, { t: 'lever' });
    expect(pulled).toMatchObject({ phase: 'door', event: { kind: 'wrong' }, gap: bad.gap - 1 });
    // 붙인 조각을 다른 줄로 옮기면 두 조각이 자리를 바꾼다.
    const fixed = doAs(pulled, 1, { t: 'set', index: 0, value: answer[0] });
    expect(fixed.diaries[0].slots).toEqual(answer);
    const page = doAs(fixed, 1, { t: 'lever' });
    expect(page.phase).toBe('page');
    expect(see(page, 0).page!.lines).toHaveLength(6);
    const next = both(page);
    expect(next).toMatchObject({ phase: 'explore', section: 1 });
    expect(pasterSide(1)).toBe(0);
  });
  it('한 사람은 앞쪽만, 한 사람은 뒤쪽만 본다', () => {
    for (const level of LEVELS) {
      const g = wade(flooded(level, 6));
      const [front, back] = [see(g, 0).diary!, see(g, 1).diary!];
      if (front.side !== 'fronts' || back.side !== 'backs') throw new Error('역할이 바뀌었다');
      expect(front.lines.filter((l) => l.tear === null)).toHaveLength(DIFFICULTIES[level].smudges);
      expect(new Set(back.pieces.map((p) => p.tear.join())).size).toBe(FLOOD[level].tornLines);
      for (const [head, tail] of TORN_PAGES[0].lines) {
        expect(JSON.stringify(front)).not.toContain(tail);
        expect(JSON.stringify(back)).not.toContain(head);
      }
      expect(see(g, 0).page).toBeUndefined();
    }
  });
});

describe('마지막 수문', () => {
  it('내 손잡이는 상대의 물탱크를 움직이고, 두 사람 모두 맞추면 탈출이다', () => {
    const g = both(toSluice(flooded('Normal', 5)));
    expect(g.phase).toBe('final');
    const before = structuredClone(g.sluices);
    const handle = solveTanks(before[1].rounds[0], before[1].tanks)![0];
    const pulled = doAs(g, 0, { t: 'pour', handle });
    expect(pulled.sluices[0]).toEqual(before[0]);
    expect(pulled.sluices[1].tanks).not.toEqual(before[1].tanks);
    const won = drain(g);
    expect(won.phase).toBe('won');
    expect(see(won, 0).ending!.pages[2].title).toBe(LAST_PAGE.title);
  });
  it('너무 여러 번 당기면 물이 넘쳐 처음으로 돌아가고 시간이 줄어든다', () => {
    let g = both(toSluice(flooded('Hard', 5)));
    const { start, target, handles } = g.sluices[1].rounds[0];
    const end = g.timer.endsAt!;
    const rng = makeRng(1);
    for (let i = 0; i < 400 && g.timer.endsAt === end; i++) {
      const handle = int(rng, handles.length);
      const next = act(g, 0, { t: 'pour', handle }, NOW, 1) as FloodState | null;
      if (next && next.sluices[1].round === 0) g = next;
    }
    expect(g.timer.endsAt).toBe(end - FINAL_DOOR.wrongAnswerSeconds * 1000);
    expect(g.sluices[1].tanks).toEqual(start);
    expect(target).not.toEqual(start);
  });
  it('시간이 끝나면 새 물탱크로 다시 하고, 끊긴 동안에는 멈춘다', () => {
    const g = both(toSluice(flooded('Normal', 5)));
    const over = expire(g, g.timer.endsAt!, 8) as FloodState;
    expect(over).toMatchObject({ phase: 'ready', hearts: 2 });
    expect(over.sluices).not.toEqual(g.sluices);
    const paused = setPaused(g, true, NOW) as FloodState;
    expect(see(paused, 0).sluice).toBeUndefined();
    expect(act(paused, 0, { t: 'pour', handle: 0 }, NOW, 1)).toBeNull();
  });
});

describe('장 고르기', () => {
  it('끝난 뒤 두 사람이 같은 장을 골라야 시작하고, 이겼으면 자리를 바꾼다', () => {
    const won = drain(both(toSluice(flooded('Easy', 5))));
    const one = act(won, 0, { t: 'ready', chapter: 1 }, NOW, 9)!;
    const split = act(one, 1, { t: 'ready', chapter: 2 }, NOW, 9)!;
    expect(split.phase).toBe('won');
    expect(viewFor(split, 0, presence, NOW).pick).toEqual({ me: 1, partner: 2 });
    expect(act(split, 0, { t: 'ready', chapter: 2 }, NOW, 9)).toMatchObject({ chapter: 2, phase: 'lobby', round: 2, moverSeat: 1 });
    expect(act(split, 1, { t: 'ready', chapter: 1 }, NOW, 9)).toMatchObject({ chapter: 1, phase: 'lobby', round: 2, moverSeat: 1 });
    expect(act(won, 0, { t: 'ready', chapter: 9 as 1 }, NOW, 9)).toBeNull();
  });
  it('기본은 1장이다', () => expect(createGame('Easy', 1).chapter).toBe(1));
});

describe('온실의 비밀 정보', () => {
  it.each(LEVELS)('%s: 내 물길의 문양과 상대의 자리는 나에게 오지 않는다', (level) => {
    for (let seed = 0; seed < 120; seed++) {
      let g = flooded(level, seed);
      const rng = makeRng(seed);
      for (let n = 0; n < 12 && g.phase === 'explore'; n++) {
        for (const seat of [0, 1] as Seat[]) {
          const v = see(g, seat);
          const text = JSON.stringify(v);
          for (const word of ['seed', 'moverSeat', '"pos"', 'entry', 'gardens', '"marks"']) expect(text).not.toContain(word);
          expect(v.rooms!.length).toBe(g.visited[seat].length);
          for (const r of v.rooms!) expect(r).not.toHaveProperty('canal');
          expect(v.chart!.marker).toBe(level === 'Easy' ? g.pos[1 - seat] : null);
          expect(v.chart!.flooded === null).toBe(level !== 'Easy');
          expect(v.chart!.exits).toEqual(g.gardens[0].houses[1 - seat].exits);
        }
        const options = choices(g.gardens[0], g.pos, g.water);
        const pick = options[int(rng, options.length)];
        g = doAs(g, pick.side, pick.action);
      }
    }
  });
  it('마지막 수문에서는 손잡이의 쓸모가 손잡이를 쥔 사람에게 오지 않는다', () => {
    for (let seed = 0; seed < 20; seed++) {
      const g = both(toSluice(flooded('Hard', seed)));
      const mine = see(g, 0).sluice!;
      const { handles } = g.sluices[1].rounds[0];
      expect(mine.handles).toEqual(handles.map((h) => h.mark));
      expect(mine.sheet.map((h) => h.mark).sort()).toEqual(g.sluices[0].rounds[0].handles.map((h) => h.mark).sort());
      expect(JSON.stringify(mine)).not.toContain(JSON.stringify(handles[0]));
    }
  });
  it('Hard에서는 두 사람 모두 방향이 도면과 반대다', () => {
    const g = flooded('Hard', 4);
    const side = 0;
    const house = g.gardens[0].houses[side];
    const dirs = DIRS.filter((d) => house.exits[g.pos[side]] & (1 << d)).map((d) => ((d + 2) % 4) as Dir);
    expect([...see(g, 0).rooms![0].exits].sort()).toEqual(dirs.sort());
  });
});
