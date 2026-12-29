import { expect, it } from 'vitest';
import type { Dir, GameView, Seat } from '../../src/shared/protocol';
import type { FloodState } from '../../src/game/flood';
import { act, viewFor } from '../../src/game/game';
import { toMansionDir } from '../../src/game/view';
import { TableTalk, type Seen } from '../table-talk';
import { both, flooded, mendDiary } from './flood-helpers';
import { LEVELS, NOW } from './helpers';

const presence = { code: '1234', joined: [true, true] as [boolean, boolean], online: [true, true] as [boolean, boolean], rejoinRequest: false };

it.each(LEVELS)('%s: 두 화면에 보이는 것만 말로 주고받아도 휩쓸리지 않고, 거의 잡히지 않는다', (level) => {
  const games = 60;
  const spare: number[] = [];
  let caught = 0;
  for (let seed = 0; seed < games; seed++) {
    let g: FloodState = flooded(level, seed);
    for (let section = 0; section < 3; section++) {
      const views = () => [0, 1].map((seat) => viewFor(g, seat as Seat, presence, NOW)) as [GameView, GameView];
      const flip = (d: Dir) => toMansionDir(g, d);
      const describe = (v: GameView): Seen => {
        const r = v.rooms!.find((c) => !c.dx && !c.dy)!;
        return { exits: r.exits.map(flip), wet: r.wet!.map(flip), landmark: r.landmark, stained: r.water !== 'dry', valve: r.valve?.mark ?? null, here: r.valve?.here ?? false, gate: r.gate ?? false };
      };
      const [west, east] = views();
      const talk = new TableTalk([east.chart!, west.chart!]);
      for (let n = 0; g.phase === 'explore'; n++) {
        const [a, b] = views();
        talk.look([describe(a), describe(b)]);
        const step = talk.next();
        const next = act(g, step.side as Seat, 'valve' in step ? { t: 'valve' } : { t: 'move', dir: step.dir }, NOW, 1);
        if (!next || n > 200) throw new Error(`씨앗 ${seed}: 길을 찾지 못했다.`);
        g = next as FloodState;
        if (g.phase === 'lost') g.phase = 'explore';
        talk.did(step);
      }
      if (section < 2) {
        spare.push(g.gap - g.diaries[section].lines.length - 1);
        g = both(mendDiary(g));
      }
    }
    expect(g.stats.trapsHit).toBe(0);
    caught += g.stats.catches;
  }
  if (process.env.SHOW) throw new Error(`${level} 잡힘 ${caught}/${games * 3}, 남은 턴 ${spare.sort((a, b) => a - b).filter((_, i) => i % 12 === 0)}`);
  expect(caught).toBeLessThan(games * 3 * 0.05);
});
