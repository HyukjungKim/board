import { expect, type Browser, type Page } from '@playwright/test';

/**
 * 두 폰을 대신하는 로봇. 게임 코드를 쓰지 않고 각 화면에 보이는 것만 읽는다.
 * 한쪽 화면에서 읽은 것을 다른 쪽에서 쓰는 것이 두 사람의 "대화"다.
 */
export interface Table {
  host: Page;
  friend: Page;
  code: string;
}

export async function sitDown(browser: Browser, level: string, flat = false, shared = false): Promise<Table> {
  const one = await browser.newContext();
  const two = shared ? one : await browser.newContext();
  const [host, friend] = [await one.newPage(), await two.newPage()];
  const url = flat ? '/?flat' : '/';
  await Promise.all([host.goto(url), friend.goto(url)]);
  await host.getByRole('button', { name: level }).click();
  await host.getByRole('button', { name: '방 만들기' }).click();
  const code = (await host.locator('.code').getAttribute('data-code'))!;
  await friend.getByLabel('받은 방 번호').fill(code);
  await friend.getByRole('button', { name: '입장' }).click();
  return { host, friend, code };
}

export async function bothPress(a: Page, b: Page, name: string): Promise<void> {
  for (const p of [a, b]) await p.getByRole('button', { name }).click();
}

/** 읽거나 누르기 전에 그 화면을 본다. 혼자 할 때는 여기서 역할을 바꾼다. */
export type Look = (page: 'mover' | 'guide') => Promise<void>;
const both: Look = async () => {};

const STEP = (cols: number) => [-cols, 1, cols, -1];
const readMap = (guide: Page) =>
  guide.locator('.plan').evaluate((svg: SVGElement) => ({
    marker: Number(svg.dataset.marker),
    cells: [...svg.querySelectorAll<SVGElement>('[data-cell]')].map((c) => ({
      exits: Number(c.dataset.exits),
      trap: c.dataset.trap === 'true',
      landmark: c.dataset.landmark!,
    })),
    doors: [...svg.querySelectorAll<SVGElement>('[data-door]')].map((d) => Number(d.dataset.door)),
  }));

/** 안내 담당이 지도를 보고 길을 불러 주고, 이동 담당이 버튼을 누른다. */
export async function walkSection(mover: Page, guide: Page, section: number, flipped: boolean, look = both): Promise<void> {
  await look('guide');
  await guide.locator('.plan').waitFor({ state: 'attached' });
  const { marker, cells, doors } = await readMap(guide);
  const cols = 6;
  const from = new Map<number, [number, number]>();
  const queue = [marker];
  for (const cell of queue)
    STEP(cols).forEach((delta, dir) => {
      const next = cell + delta;
      if (!(cells[cell].exits & (1 << dir)) || cells[next].trap || from.has(next) || next === marker) return;
      from.set(next, [cell, dir]);
      queue.push(next);
    });
  const route: { dir: number; cell: number }[] = [];
  for (let c = doors[section]; c !== marker; c = from.get(c)![0]) route.unshift({ dir: from.get(c)![1], cell: c });
  await look('mover');
  for (const [i, { dir, cell }] of route.entries()) {
    const gap = Number(await mover.locator('[data-gap]').getAttribute('data-gap'));
    await mover.locator(`.dpad [data-dir="${flipped ? (dir + 2) % 4 : dir}"]`).click();
    if (i === route.length - 1) break;
    await expect(mover.locator('[data-gap]')).toHaveAttribute('data-gap', String(gap - 1));
    // 이동 담당이 말해 주는 가구가 지도와 맞는지 서로 확인한다.
    await expect(mover.locator('.here-name')).toHaveAttribute('data-landmark', cells[cell].landmark);
  }
}

export async function openGears(device: Page, book: Page, look = both): Promise<void> {
  await look('guide');
  const table = await book.locator('.glyph-table [data-glyph]').evaluateAll((els) => Object.fromEntries(els.map((e) => [(e as HTMLElement).dataset.glyph, Number((e as HTMLElement).dataset.dir)])));
  const read = async (attr: string) => {
    const el = book.locator(`[data-${attr}]`);
    return (await el.count()) ? el.getAttribute(`data-${attr}`) : null;
  };
  const [opposite, extra] = [await read('opposite'), await read('extra')];
  await look('mover');
  const boxes = device.locator('.gear-box');
  for (let i = 0; i < 4; i++) {
    const box = boxes.nth(i);
    let dir = table[(await box.getAttribute('data-box'))!];
    if ((await box.getAttribute('data-alloy')) === opposite) dir += 2;
    if (String(Math.floor(i / 2)) === extra) dir += 1;
    await box.locator(`[data-value="${dir % 4}"]`).click();
    await expect(box.locator(`[data-value="${dir % 4}"]`)).toHaveAttribute('aria-pressed', 'true');
  }
  await device.getByRole('button', { name: '손잡이 당기기' }).click();
}

export async function openLamps(device: Page, book: Page, look = both): Promise<void> {
  await look('mover');
  const paper = book.locator('.paper');
  const reversed = (await paper.getAttribute('data-reversed')) === 'true';
  const next = (await paper.getAttribute('data-next')) === 'true';
  const rows = await book.locator('.signal-table > div').evaluateAll((els) => els.map((e) => ({ ...(e as HTMLElement).dataset }) as { pattern: string; lens: string }));
  await look('guide');
  const boxes = device.locator('.lamp-box');
  for (let i = 0; i < 3; i++) {
    const box = boxes.nth(i);
    const seen = (await box.getAttribute('data-signal'))!;
    let row = rows.findIndex((r) => r.pattern === (reversed ? [...seen].reverse().join('') : seen));
    if (next && (await box.getAttribute('data-angular')) === 'true') row = (row + 1) % rows.length;
    const button = box.locator(`[data-value="${rows[row].lens}"]`);
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  }
  await device.getByRole('button', { name: '손잡이 당기기' }).click();
}

export async function solveFinalDoor(mover: Page, guide: Page, look = both): Promise<void> {
  await look('mover');
  const clock = mover.locator('.clock');
  const emblem = await clock.getAttribute('data-emblem');
  const lean = await clock.getAttribute('data-lean');
  await look('guide');
  const row = guide.locator(`.moth-table [data-moth="${emblem}"]`);
  const minute = (await row.getAttribute('data-minute'))!;
  let hour = Number(await row.getAttribute('data-hour'));
  const rule = guide.locator('[data-opposite]');
  if ((await rule.count()) && (await rule.getAttribute('data-opposite')) === lean) hour = (hour + 6) % 12;
  await look('mover');
  await mover.locator(`.numeral[data-value="${hour}"]`).click();
  await expect(clock).toHaveAttribute('data-hour', String(hour));
  await mover.getByRole('button', { name: '분침' }).click();
  await mover.locator(`.numeral[data-value="${minute}"]`).click();
  await expect(clock).toHaveAttribute('data-minute', minute);
  await mover.getByRole('button', { name: '확정' }).click();
  await expect(mover.getByText('시계가 맞았다')).toBeVisible();

  const belfry = guide.locator('.belfry');
  for (let round = 0; ; round++) {
    await look('guide');
    await expect(belfry).toHaveAttribute('data-round', String(round));
    const paper = await belfry.getAttribute('data-wallpaper');
    const rounds = Number((await belfry.textContent())!.match(/(\d)번 가운데/)![1]);
    await look('mover');
    const order = (await mover.locator(`.bell-table [data-wallpaper="${paper}"]`).getAttribute('data-order'))!;
    await look('guide');
    for (const [i, b] of [...order].entries()) {
      await belfry.locator(`button[data-value="${b}"]`).click();
      if (i < 3) await expect(belfry).toHaveAttribute('data-rung', String(i + 1));
    }
    if (round === rounds - 1) return;
  }
}

export async function toFinalDoor({ host, friend }: Table, flipped = false, snap: (name: string) => Promise<void> = async () => {}): Promise<void> {
  await bothPress(host, friend, '준비됐어요');
  await host.locator('.dpad').waitFor();
  await snap('walk');
  await walkSection(host, friend, 0, flipped);
  await host.locator('.gear-box').first().waitFor();
  await snap('gears');
  await openGears(host, friend);
  await host.locator('.dpad').waitFor();
  await walkSection(host, friend, 1, flipped);
  await friend.locator('.lamp-box').first().waitFor();
  await snap('lamps');
  await openLamps(friend, host);
  await host.locator('.dpad').waitFor();
  await walkSection(host, friend, 2, flipped);
  await expect(host.getByRole('heading', { name: '자정의 시계' })).toBeVisible();
}
