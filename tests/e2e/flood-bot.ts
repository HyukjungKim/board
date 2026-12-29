import { expect, type Page } from '@playwright/test';
import type { Dir } from '../../src/shared/protocol';
import { TORN_PAGES } from '../../src/game/story';
import { TableTalk, type Plan, type Seen } from '../table-talk';
import type { Look } from './bot';

const none: Look = async () => {};
const ROLES = ['mover', 'guide'] as const;
const num = (text: string | undefined) => (text ? Number(text) : null);

async function turnTo(page: Page, sheet: boolean): Promise<void> {
  const leaf = page.getByRole('button', { name: sheet ? '상대의 도면' : '내 온실' });
  if ((await leaf.getAttribute('aria-pressed')) !== 'true') await leaf.click();
  await expect(leaf).toHaveAttribute('aria-pressed', 'true');
}
/** 도면을 펴서 상대가 걷는 온실을 읽는다. */
async function readPlan(page: Page): Promise<Plan> {
  await turnTo(page, true);
  await page.locator('.plan.garden').waitFor({ state: 'attached' });
  const cells = await page.locator('.plan [data-cell]').evaluateAll((els) => els.map((e) => ({ ...(e as SVGElement).dataset })));
  await turnTo(page, false);
  return {
    cols: Math.sqrt(cells.length),
    exits: cells.map((c) => Number(c.exits)),
    landmarks: cells.map((c) => num(c.landmark)),
    canals: cells.map((c) => num(c.canal)),
    valves: cells.map((c) => num(c.valve)),
    gate: cells.findIndex((c) => c.gate === 'true'),
  };
}
/** 지금 선 방을 말로 설명한다. Hard에서는 도면과 방향이 거꾸로다. */
async function describe(page: Page, flipped: boolean): Promise<Seen> {
  const { room, dirs } = await page.evaluate(() => ({
    room: { ...document.querySelector<HTMLElement>('.garden-walk')!.dataset },
    dirs: [...document.querySelectorAll<HTMLButtonElement>('.dpad [data-dir]')].map((b) => ({ dir: Number(b.dataset.dir), wet: b.dataset.wet === 'true', open: !b.disabled })),
  }));
  const turn = (list: typeof dirs) => list.map((d) => ((d.dir + (flipped ? 2 : 0)) % 4) as Dir);
  return {
    exits: turn(dirs.filter((d) => d.open || d.wet)),
    wet: turn(dirs.filter((d) => d.wet)),
    landmark: num(room.landmark),
    stained: room.water !== 'dry',
    valve: num(room.valve),
    here: room.here === 'true',
    gate: room.gate === 'true',
  };
}

/** 두 사람이 서로의 도면을 읽어 주며 수문까지 간다. `pages`는 서쪽, 동쪽 순서다. */
export async function wadeSection(pages: [Page, Page], flipped: boolean, look = none): Promise<void> {
  const each = async <T>(read: (page: Page) => Promise<T>): Promise<[T, T]> => {
    const out: T[] = [];
    for (const side of [0, 1]) {
      await look(ROLES[side]);
      await pages[side].locator('.leaves').waitFor();
      out.push(await read(pages[side]));
    }
    return out as [T, T];
  };
  const [ofEast, ofWest] = await each(readPlan);
  const talk = new TableTalk([ofWest, ofEast]);
  for (let turn = 0; turn < 80; turn++) {
    talk.look(await each((p) => describe(p, flipped)));
    const step = talk.next();
    await look(ROLES[step.side]);
    const page = pages[step.side];
    const gap = await page.locator('[data-gap]').getAttribute('data-gap');
    await page.locator('valve' in step ? '.valve-button' : `.dpad [data-dir="${(step.dir + (flipped ? 2 : 0)) % 4}"]`).click();
    talk.did(step);
    for (const p of pages)
      await expect(async () => {
        // 화면이 막 넘어갈 수 있으므로 한 번에 읽는다.
        const now = await p.evaluate(() => (document.querySelector('.leaves') ? document.querySelector<HTMLElement>('[data-gap]')!.dataset.gap : null));
        expect(now).not.toBe(gap);
      }).toPass({ intervals: [20, 50, 100] });
    if (!(await page.locator('.leaves').count())) return;
  }
  throw new Error('수문에 닿지 못했다');
}

/** 찢긴 모양을 서로 설명해 짝을 맞춘다. 번진 줄은 글의 뜻으로 맞춘다. */
export async function mendPage(paster: Page, reader: Page, roles: readonly ['mover' | 'guide', 'mover' | 'guide'], look = none): Promise<void> {
  await look(roles[1]);
  await reader.locator('.notebook li').first().waitFor();
  const read = (els: Element[]) => els.map((e) => ({ ...(e as HTMLElement).dataset }) as { tear: string; text: string });
  const fronts = await reader.locator('.notebook li').evaluateAll(read);
  await look(roles[0]);
  await paster.locator('.scraps button').first().waitFor({ state: 'attached' });
  const backs = await paster.locator('.scraps button').evaluateAll(read);
  const meaning = new Map(TORN_PAGES.flatMap((p) => p.lines));
  for (const [line, { tear, text }] of fronts.entries()) {
    const piece = backs.findIndex((b) => (tear ? b.tear === tear : b.text === meaning.get(text)));
    const slot = paster.locator(`.backs [data-index="${line}"]`);
    await paster.locator(`.scraps [data-value="${piece}"]`).click();
    await slot.click();
    await expect(slot.locator('.scrap')).toHaveCount(1);
  }
  await paster.getByRole('button', { name: '풀로 붙이기' }).click();
}

/** 상대가 읽어 주는 손잡이 표와 수조를 듣고, 당길 순서를 생각한다. */
function plan(tanks: number[], target: number[], pipes: { mark: string; from: number; to: number }[], size: number): string[] {
  const queue: { tanks: number[]; path: string[] }[] = [{ tanks, path: [] }];
  const seen = new Set([tanks.join()]);
  for (const now of queue) {
    if (now.tanks.join() === target.join()) return now.path;
    for (const { mark, from, to } of pipes) {
      const next = [...now.tanks];
      const amount = Math.min(next[from], size - next[to]);
      next[from] -= amount;
      next[to] += amount;
      if (seen.has(next.join())) continue;
      seen.add(next.join());
      queue.push({ tanks: next, path: [...now.path, mark] });
    }
  }
  throw new Error('맞출 수 없는 수조');
}
export async function drainTanks(pages: [Page, Page], look = none): Promise<void> {
  for (const side of [0, 1]) {
    const [owner, helper] = [pages[side], pages[1 - side]];
    for (let round = 0, rounds = 1; round < rounds; round++) {
      await look(ROLES[side]);
      const mine = owner.locator(`.my-tanks[data-round="${round}"]`);
      await mine.waitFor();
      rounds = Number((await mine.textContent())!.match(/(\d)번 가운데/)?.[1] ?? 1);
      const [tanks, target] = await mine.evaluate((e: HTMLElement) => [e.dataset.tanks!, e.dataset.target!].map((t) => t.split(',').map(Number)));
      const pipes = await mine.locator('.pipes [data-mark]').evaluateAll((els) => els.map((e) => ({ ...(e as HTMLElement).dataset }) as Record<string, string>));
      const path = plan(tanks, target, pipes.map((p) => ({ mark: p.mark, from: Number(p.from), to: Number(p.to) })), 5);
      await look(ROLES[1 - side]);
      for (const mark of path) {
        await helper.locator(`.handles button[data-mark="${mark}"]`).click();
      }
    }
    if (side === 0) {
      await look('mover');
      await expect(owner.getByText('내 수조가 맞았다')).toBeVisible();
    }
  }
}

/** 첫 온실부터 마지막 수문 앞까지 */
export async function toSluiceGate(pages: [Page, Page], flipped: boolean, press: (name: string) => Promise<void>, look = none, snap: (name: string) => Promise<void> = async () => {}): Promise<void> {
  for (const section of [0, 1, 2]) {
    await wadeSection(pages, flipped, look);
    if (section === 2) break;
    const paster = 1 - (section % 2);
    await snap(`diary${section}`);
    await mendPage(pages[paster], pages[1 - paster], [ROLES[paster], ROLES[1 - paster]], look);
    await look('mover');
    await expect(pages[0].getByRole('heading', { name: '이어진 일기' })).toBeVisible();
    await snap(`page${section}`);
    await press('다음 온실로');
    await snap(`walk${section + 1}`);
  }
  await expect(pages[0].getByRole('heading', { name: '자정의 수문' })).toBeVisible();
}
