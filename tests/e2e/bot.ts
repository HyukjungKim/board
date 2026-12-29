import { expect, test as base, type Browser, type Page } from '@playwright/test';

/** 검사가 끝나면 열어 둔 창을 모두 닫는다. 남겨 두면 뒤에서 3D를 계속 그려 다음 검사가 느려진다. */
export const test = base.extend<{ tidy: void }>({
  tidy: [
    async ({ browser }, use) => {
      await use();
      await Promise.all(browser.contexts().map((c) => c.close()));
    },
    { auto: true },
  ],
});

/**
 * 두 폰을 대신하는 로봇. 게임 코드를 쓰지 않고 각 화면에 보이는 것만 읽는다.
 * 한쪽 화면에서 읽은 것을 다른 쪽에서 쓰는 것이 두 사람의 "대화"다.
 */
export interface Table {
  host: Page;
  friend: Page;
  code: string;
}

export async function sitDown(browser: Browser, level: string, flat = false, shared = false, chapter = ''): Promise<Table> {
  const one = await browser.newContext();
  const two = shared ? one : await browser.newContext();
  const [host, friend] = [await one.newPage(), await two.newPage()];
  const url = flat ? '/?flat' : '/';
  await Promise.all([host.goto(url), friend.goto(url)]);
  await host.getByRole('button', { name: level }).click();
  if (chapter) await host.getByRole('button', { name: chapter }).click();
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
    marker: svg.dataset.marker === '' ? null : Number(svg.dataset.marker),
    // 쇠창살과 조각도 방 번호로 적혀 있다. 쇠창살은 오른쪽(1) 아니면 아래(2)를 막는다.
    bars: [...svg.querySelectorAll<SVGElement>('[data-bars][data-open="false"]')].map((b) => ({ cell: Number(b.dataset.bars), dir: Number(b.dataset.dir) })),
    scraps: [...svg.querySelectorAll<SVGElement>('[data-scrap]')].map((s) => Number(s.dataset.scrap)),
    cells: [...svg.querySelectorAll<SVGElement>('[data-cell]')].map((c) => ({
      torn: c.dataset.torn === 'true',
      exits: Number(c.dataset.exits),
      trap: c.dataset.trap === 'true',
      landmark: c.dataset.landmark!,
    })),
    doors: [...svg.querySelectorAll<SVGElement>('[data-door]')].map((d) => Number(d.dataset.door)),
  }));

/** 안내 담당의 지도에서 그 방의 어느 쪽에 쇠창살이 있는지 */
const barsAt = (map: Awaited<ReturnType<typeof readMap>>, cell: number) =>
  map.bars.reduce((bits, b) => bits | (b.cell === cell ? 1 << b.dir : 0) | (b.cell + STEP(6)[b.dir] === cell ? 1 << ((b.dir + 2) % 4) : 0), 0);

/** 이동 담당이 앞의 자물쇠에 새겨진 열쇠를 설명하면, 안내 담당이 꾸러미에서 찾아 꽂는다. */
export async function openBars(mover: Page, guide: Page, look = both): Promise<void> {
  await look('mover');
  await expect(mover.locator('.plate .key')).toBeVisible();
  const shape = await mover.locator('.walk').getAttribute('data-lock');
  await look('guide');
  const toggle = guide.locator('.ring-toggle');
  if (await toggle.isVisible()) await toggle.click();
  await guide.locator(`.keys [data-shape="${shape}"]`).click();
  await guide.getByRole('button', { name: '자물쇠에 꽂기' }).click();
  await look('mover');
  await expect(mover.locator('.plate')).toHaveCount(0);
}

/** 이동 담당이 자기 화면을 보고 말해 주는 것: 열린 쪽, 무너진 쪽, 쇠창살, 가구. Hard에서는 방향이 거꾸로다. */
const describeRoom = (mover: Page, flipped: boolean) =>
  mover.evaluate((flip) => {
    const dirs = [...document.querySelectorAll<HTMLButtonElement>('.dpad [data-dir]')].map((b) => ({ dir: (Number(b.dataset.dir) + (flip ? 2 : 0)) % 4, open: !b.disabled, fallen: b.dataset.blocked === 'true', barred: b.dataset.barred === 'true' }));
    const bits = (list: typeof dirs) => list.reduce((n, d) => n | (1 << d.dir), 0);
    return { open: bits(dirs.filter((d) => d.open)), shape: bits(dirs.filter((d) => d.open || d.fallen || d.barred)), barred: bits(dirs.filter((d) => d.barred)), landmark: document.querySelector<HTMLElement>('.walk')!.dataset.landmark! };
  }, flipped);

/** 안내 담당이 설명을 듣고 위치를 찾아 길을 불러 주고, 이동 담당이 버튼을 누른다. */
export async function walkSection(mover: Page, guide: Page, section: number, flipped: boolean, look = both, untilFurniture = false): Promise<void> {
  await look('guide');
  await guide.locator('.plan').waitFor({ state: 'attached' });
  let map = await readMap(guide);
  const { marker, doors } = map;
  let { cells } = map;
  const scrap = map.scraps.find((c) => Math.floor(c / 18) === section)!;
  let held = false;
  let sure: number | null = null;
  const step = STEP(6);
  const size = cells.length / 3;
  await look('mover');
  // 처음 선 방을 0으로 놓고, 걸어 본 방마다 들은 설명을 적는다.
  const seen = new Map<number, { open: number; shape: number; barred: number; landmark: string }>();
  let at = 0;
  for (let turn = 0; turn < 40; turn++) {
    seen.set(at, await describeRoom(mover, flipped));
    if (untilFurniture && seen.get(at)!.landmark) return;
    const starts = marker !== null ? [marker] : [...Array(size).keys()].map((i) => section * size + i);
    // 문에 닿으면 바로 다음 장면이 되므로, 아직 걷고 있다면 지나온 방 가운데 문은 없다.
    // 쇠창살 안쪽은 열쇠 없이 들어갈 수 없으므로, 찢긴 방일 수는 없다.
    const guesses: number[] = sure !== null ? [sure] : starts.filter((s) => [...seen].every(([off, r]) => s + off !== doors[section] && !cells[s + off]?.torn && cells[s + off]?.exits === r.shape && barsAt(map, s + off) === r.barred && cells[s + off].landmark === r.landmark));
    expect(guesses.length).toBeGreaterThan(0);
    const found = guesses.length === 1;
    if (found) sure = guesses[0];
    if (sure !== null && !held && seen.has(scrap - sure)) {
      // 조각을 주웠으니 안내 담당의 지도가 채워졌다.
      held = true;
      await look('guide');
      await expect(guide.locator(`.plan [data-scrap="${scrap}"]`)).toHaveCount(0);
      map = await readMap(guide);
      cells = map.cells;
      expect(cells.slice(section * 18, section * 18 + 18).some((c) => c.torn)).toBe(false);
      await look('mover');
    }
    // 위치를 찾으면 지도 조각부터 줍고, 채워진 지도를 보며 문으로 간다.
    const goal = (off: number) => (found && !untilFurniture ? guesses[0] + off === (held ? doors[section] : scrap) : !seen.has(off));
    let from = new Map<number, [number, number]>();
    const search = (avoidDoor: boolean): number | undefined => {
      from = new Map();
      const queue = [at];
      for (const off of queue) {
        if (goal(off)) return off;
        const open = seen.has(off) ? seen.get(off)!.open | (held ? seen.get(off)!.barred : 0) : cells[guesses[0] + off].exits & ~(held ? 0 : barsAt(map, guesses[0] + off));
        step.forEach((delta, dir) => {
          const next = off + delta;
          if (!(open & (1 << dir)) || next === at || from.has(next)) return;
          if (guesses.some((s) => cells[s + next].trap || (avoidDoor && s + next === doors[section]))) return;
          from.set(next, [off, dir]);
          queue.push(next);
        });
      }
    };
    // 가구를 찾을 때는 되도록 문이 아닌 방으로 간다.
    const target = (untilFurniture ? search(true) : undefined) ?? search(false);
    // 어느 후보여도 안전한 길이 늘 있어야 한다.
    expect(target).toBeDefined();
    let [prev, dir] = from.get(target!)!;
    while (prev !== at) [prev, dir] = from.get(prev)!;
    if (seen.get(at)!.barred & (1 << dir)) {
      await openBars(mover, guide, look);
      continue;
    }
    const gap = Number(await mover.locator('[data-gap]').getAttribute('data-gap'));
    await mover.locator(`.dpad [data-dir="${flipped ? (dir + 2) % 4 : dir}"]`).click();
    at += step[dir];
    if (found && guesses[0] + at === doors[section]) return;
    // 찾는 중에 우연히 문 앞에 닿을 수도 있다.
    await expect(async () => {
      const now = mover.locator('.dpad');
      expect((await now.count()) === 0 || (await mover.locator('[data-gap]').getAttribute('data-gap')) === String(gap - 1)).toBe(true);
    }).toPass({ intervals: [20, 50, 100] });
    if (!(await mover.locator('.dpad').count())) return;
  }
  throw new Error('길을 찾지 못했다');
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
  // 얼룩진 줄은 장치 쪽 쪽지와 해독서의 다른 줄을 합쳐야 나온다.
  for (const n of await device.locator('.notes [data-note]').evaluateAll((els) => els.map((e) => ({ ...(e as HTMLElement).dataset }))))
    table[n.note!] = table[n.like!] + Number(n.turn);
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
  for (const n of await device.locator('.notes [data-note]').evaluateAll((els) => els.map((e) => ({ ...(e as HTMLElement).dataset }))))
    rows.find((r) => r.pattern === n.note)!.lens = rows.find((r) => r.pattern === n.like)!.lens;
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
