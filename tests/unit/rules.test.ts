import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, FINAL_DOOR, type Difficulty } from '../../src/shared/config';
import { ALL_FURNITURE, kindOf } from '../../src/shared/furniture';
import type { Dir } from '../../src/shared/protocol';
import { act, expire as expireAny, setPaused as pauseAny, viewFor } from '../../src/game/game';
import type { GameState } from '../../src/game/engine';
import { DIRS, neighbor, openExits } from '../../src/game/map';
import { solveClock, solveGears } from '../../src/game/puzzles';
import { toMansionDir } from '../../src/game/view';
import { bothReady, createGame, LEVELS, must, NOW, openDoor, safeDir, solveFinal, started, toFinal, walk } from './helpers';

const expire = expireAny as (g: GameState, now: number, seed: number) => GameState | null;
const setPaused = pauseAny as (g: GameState, paused: boolean, now: number) => GameState | null;
const presence = { code: '1234', joined: [true, true] as [boolean, boolean], online: [true, true] as [boolean, boolean], rejoinRequest: false };
const see = (g: GameState, seat: 0 | 1, now = NOW) => viewFor(g, seat, presence, now);

/** 함정 바로 옆에 세운다. */
function besideTrap(g: GameState): { g: GameState; dir: Dir } {
  g = structuredClone(g);
  const trap = g.map.traps[0];
  const back = DIRS.find((d) => openExits(g.map)[trap] & (1 << d) && !g.map.traps.includes(neighbor(trap, d)))!;
  g.pos = neighbor(trap, back);
  return { g, dir: ((back + 2) % 4) as Dir };
}

describe('추격자', () => {
  it('이동하면 한 칸 다가오고, 막힌 쪽이나 안내 담당의 이동은 거절된다', () => {
    const g = started('Normal', 5);
    const moved = must(g, 0, { t: 'move', dir: safeDir(g) });
    expect(moved.gap).toBe(g.gap - 1);
    expect(act(g, 1, { t: 'move', dir: safeDir(g) }, NOW, 1)).toBeNull();
    const wall = DIRS.find((d) => !(g.map.exits[g.pos] & (1 << d)))!;
    expect(act(g, 0, { t: 'move', dir: wall }, NOW, 1)).toBeNull();
  });
  it('장치를 만질 때마다 다가오고, 같은 값을 다시 고르면 그대로다', () => {
    const g = walk(started('Normal', 5));
    const set = must(g, 0, { t: 'set', index: 0, value: 2 });
    expect(set.gap).toBe(g.gap - 1);
    expect(act(set, 0, { t: 'set', index: 0, value: 2 }, NOW, 1)).toBeNull();
    expect(act(g, 1, { t: 'set', index: 0, value: 2 }, NOW, 1)).toBeNull();
    expect(act(g, 0, { t: 'lever' }, NOW, 1)).toBeNull();
  });
  it('따라잡히면 하트를 잃고, 그 구역에서 아낀 턴은 없어진다', () => {
    let g = walk(started('Normal', 5));
    for (let i = 0; g.hearts === 3; i++) g = must(g, 0, { t: 'set', index: 0, value: i % 2 });
    expect(g.stats.catches).toBe(1);
    expect(g.gap).toBe(5 + DIFFICULTIES.Normal.slackTurns);
    expect(openDoor(g).savedTurns).toBe(0);
  });
  it('틀린 답으로 손잡이를 당기면 문이 열리지 않는다', () => {
    let g = walk(started('Normal', 5));
    solveGears(g.gears).forEach((v, index) => (g = must(g, 0, { t: 'set', index, value: (v + 1) % 4 })));
    const pulled = must(g, 0, { t: 'lever' });
    expect(pulled.phase).toBe('door');
    expect(pulled.event?.kind).toBe('wrong');
  });
});

describe('위치 찾기와 무너진 통로', () => {
  it('무너진 통로는 지나갈 수 없고, 턴도 쓰지 않으며, 그 방에 선 이동 담당에게만 보인다', () => {
    const g = started('Normal', 5);
    g.pos = g.map.rubble.findIndex((b) => b > 0);
    g.visited = [g.pos];
    const dir = DIRS.find((d) => g.map.rubble[g.pos] & (1 << d))!;
    expect(act(g, 0, { t: 'move', dir }, NOW, 1)).toBeNull();
    const here = see(g, 0).rooms![0];
    expect(here.blocked).toContain(dir);
    expect(here.exits).not.toContain(dir);
    expect(see(g, 1).map!.exits[g.pos] & (1 << dir)).toBeTruthy();
  });
  it('난이도마다 가구 수가 다르고, 닮은 가구가 무리 지어 섞인다', () => {
    const groups = (level: Difficulty, seed: number) =>
      [0, 1, 2].map((s) => {
        const sizes = new Map<number, number>();
        for (const id of started(level, seed).map.landmarks.slice(s * 18, s * 18 + 18)) if (id !== null) sizes.set(kindOf(id), (sizes.get(kindOf(id)) ?? 0) + 1);
        return [...sizes.values()].sort((a, b) => b - a);
      });
    for (let seed = 0; seed < 40; seed++) {
      for (const g of groups('Easy', seed)) expect(g).toEqual([1, 1, 1, 1, 1]);
      for (const g of groups('Normal', seed)) expect(g).toEqual([3, 2, 1, 1]);
      for (const g of groups('Hard', seed)) expect(g).toEqual([4, 3, 1, 1]);
    }
  });
  it('모든 가구가 지도에 나오고, 저마다 그림이 있다', () => {
    const seen = new Set(Array.from({ length: 120 }, (_, seed) => started('Hard', seed).map.landmarks).flat().filter((id) => id !== null));
    expect([...seen].sort((a, b) => a - b)).toEqual(ALL_FURNITURE);
    const pictures = Object.keys(import.meta.glob('../../src/client/furniture/*.webp')).map((path) => Number(path.match(/(\d+)\.webp$/)![1]));
    expect(pictures.sort((a, b) => a - b)).toEqual(ALL_FURNITURE);
  });
  it('Easy에서는 문 바로 너머에서 시작하고 위치가 보인다', () => {
    const g = openDoor(walk(started('Easy', 5)));
    expect(g.pos).toBe(g.map.doors[0] + 6);
    expect(see(g, 1).map!.marker).toBe(g.pos);
  });
});

describe('하트', () => {
  it('함정은 한 번만 작동하고 두 사람에게 알려진다', () => {
    const { g, dir } = besideTrap(started('Normal', 9));
    const hit = must(g, 0, { t: 'move', dir });
    expect(hit.hearts).toBe(2);
    expect(see(hit, 0).rooms!.find((r) => r.dx === 0 && r.dy === 0)!.sprung).toBe(true);
    expect(see(hit, 1).map!.sprung).toEqual([hit.pos]);
    const out = must(hit, 0, { t: 'move', dir: ((dir + 2) % 4) as Dir });
    expect(must(out, 0, { t: 'move', dir }).hearts).toBe(2);
  });
  it('함정과 추격자가 겹쳐도 한 번에 하나만 잃는다', () => {
    const { g, dir } = besideTrap(started('Normal', 9));
    g.gap = 1;
    expect(must(g, 0, { t: 'move', dir }).hearts).toBe(2);
  });
  it('하트가 없어지면 같은 역할로 새 지도에서 다시 시작한다', () => {
    const { g, dir } = besideTrap(started('Normal', 9));
    g.hearts = 1;
    const over = must(g, 0, { t: 'move', dir });
    expect(over.phase).toBe('lost');
    const again = bothReady(over);
    expect(again).toMatchObject({ phase: 'lobby', round: 2, moverSeat: 0, hearts: 3 });
    expect(again.map.exits).not.toEqual(g.map.exits);
  });
});

describe('마지막 문', () => {
  it('둘 다 준비해야 90초와 추가 시간이 흐른다', () => {
    const g = toFinal(started('Normal', 3));
    const one = must(g, 0, { t: 'ready' });
    expect(one.phase).toBe('ready');
    const run = must(one, 1, { t: 'ready' });
    expect(run.timer.endsAt).toBe(NOW + (FINAL_DOOR.seconds + FINAL_DOOR.maxBonusSeconds) * 1000);
  });
  it('시간이 끝나면 하트 하나를 잃고 새 문제로 그 문부터 다시 한다', () => {
    const g = bothReady(toFinal(started('Normal', 3)));
    const end = g.timer.endsAt!;
    expect(expire(g, end - 1, 8)).toBeNull();
    const over = expire(g, end, 8)!;
    expect(over).toMatchObject({ phase: 'ready', hearts: 2, section: 2, bonusSeconds: 30, pos: g.pos });
    expect(over.final).not.toEqual(g.final);
    expect(solveFinal(bothReady(over)).phase).toBe('won');
  });
  it('마지막 하트에서 시간이 끝나면 진다', () => {
    const g = bothReady(toFinal(started('Hard', 3)));
    g.hearts = 1;
    expect(expire(g, g.timer.endsAt!, 8)!.phase).toBe('lost');
  });
  it('틀리면 시간이 줄고, 남은 시간이 모자라면 바로 끝난다', () => {
    const g = bothReady(toFinal(started('Normal', 3)));
    const { hour, minute } = solveClock(g.final);
    let wrong = must(g, 0, { t: 'hand', hand: 'hour', value: (hour + 1) % 12 });
    wrong = must(wrong, 0, { t: 'hand', hand: 'minute', value: minute });
    expect(must(wrong, 0, { t: 'clock' }).timer.endsAt).toBe(g.timer.endsAt! - 5000);
    expect(must(wrong, 0, { t: 'clock' }, g.timer.endsAt! - 1000).phase).toBe('ready');
  });
  it('연결이 끊긴 동안 시간이 멈추고 문제는 전송되지 않는다', () => {
    const g = bothReady(toFinal(started('Normal', 3)));
    const paused = setPaused(g, true, NOW + 10_000)!;
    expect(expire(paused, NOW + 9e9, 1)).toBeNull();
    expect(see(paused, 0).final).toBeUndefined();
    const back = setPaused(paused, false, NOW + 60_000)!;
    expect(back.timer.endsAt! - (NOW + 60_000)).toBe(110_000);
  });
  it('탈출하면 역할이 바뀐다', () => {
    const won = solveFinal(bothReady(toFinal(started('Normal', 3))));
    expect(see(won, 0).result!.trail.length).toBeGreaterThan(15);
    const next = bothReady(won);
    expect(next.moverSeat).toBe(1);
    expect(next.phase).toBe('lobby');
  });
});

describe('비밀 정보', () => {
  it.each(LEVELS)('%s: 각 역할이 받는 데이터에 상대만 알아야 할 것이 없다', (level) => {
    for (let seed = 0; seed < 200; seed++) {
      let g = started(level, seed);
      const check = () => {
        const mover = see(g, 0);
        const guide = see(g, 1);
        expect(mover.map).toBeUndefined();
        expect(guide.rooms).toBeUndefined();
        for (const v of [mover, guide]) {
          const text = JSON.stringify(v);
          for (const word of ['seed', 'token', 'moverSeat', '"pos"', 'trail']) expect(text).not.toContain(word);
        }
        expect(JSON.stringify(mover)).not.toContain('traps');
        expect(JSON.stringify(guide)).not.toMatch(/entries|rubble|blocked|detours/);
        if (g.phase === 'explore') expect(guide.map!.marker).toBe(level === 'Easy' ? g.pos : null);
        if (g.phase === 'door') {
          const [device, decoder] = g.section === 0 ? [mover, guide] : [guide, mover];
          expect(device.puzzle!.side).toBe('device');
          expect(JSON.stringify(device.puzzle)).not.toContain('table');
          expect(decoder.puzzle!.side).toBe('decoder');
          expect(JSON.stringify(decoder.puzzle)).not.toMatch(/gears":|lamps":|square":/);
        }
      };
      const lobby = createGame(level, seed);
      expect(see(lobby, 1).map).toBeUndefined();
      while (g.phase === 'explore' || g.phase === 'door') {
        check();
        g = g.phase === 'door' ? openDoor(g) : must(g, 0, { t: 'move', dir: safeDir(g) });
      }
      g = bothReady(g);
      const [m, d] = [see(g, 0).final!, see(g, 1).final!];
      expect(m.side).toBe('clock');
      expect(m.clock).not.toHaveProperty('table');
      expect(m.bells).not.toHaveProperty('wallpaper');
      expect(d.clock).not.toHaveProperty('moth');
      expect(d.bells).not.toHaveProperty('table');
    }
  });
  it('Hard에서는 이동 담당의 방향이 안내 담당과 반대다', () => {
    const g = started('Hard', 4);
    const dir = safeDir(g);
    const seen = toMansionDir(g, dir);
    expect(seen).toBe((dir + 2) % 4);
    expect(see(g, 0).rooms![0].exits).toContain(seen);
    const moved = must(g, 0, { t: 'move', dir: toMansionDir(g, seen) });
    expect(moved.pos).toBe(neighbor(g.pos, dir));
  });
});
