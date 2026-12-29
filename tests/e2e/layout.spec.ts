import { expect, test, type Page } from '@playwright/test';
import { bothPress, sitDown, solveFinalDoor, toFinalDoor, walkSection } from './bot';
import { drainTanks, toSluiceGate } from './flood-bot';

const DEVICES = {
  '아이패드 세로': [820, 1180],
  '아이패드 가로': [1180, 820],
  '소형 노트북': [1280, 600],
  데스크탑: [1920, 1080],
} as const;
const PHONES = [
  [320, 568],
  [360, 640],
  [390, 780],
  [430, 932],
  [844, 390],
  [932, 430],
];

/** 옆으로 넘치는 것이 없고, 버튼이 모두 화면 너비 안에 있다. */
async function fits(page: Page): Promise<void> {
  const out = await page.evaluate(() => {
    const wide = document.documentElement.scrollWidth > innerWidth ? ['화면이 옆으로 넘친다'] : [];
    const lost = [...document.querySelectorAll<HTMLElement>('#app button')].filter((b) => {
      const r = b.getBoundingClientRect();
      return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1);
    });
    return [...wide, ...lost.map((b) => b.textContent)];
  });
  expect(out).toEqual([]);
}

for (const [one, two] of [['아이패드 가로', '아이패드 세로'], ['소형 노트북', '데스크탑']] as const) {
  test(`${one}와 ${two}에서 1장을 끝까지 한다`, async ({ browser }) => {
    const table = await sitDown(browser, 'Normal', true);
    const { host, friend } = table;
    const size = (name: keyof typeof DEVICES) => ({ width: DEVICES[name][0], height: DEVICES[name][1] });
    await host.setViewportSize(size(one));
    await friend.setViewportSize(size(two));
    await toFinalDoor(table, false, async () => {
      await fits(host);
      await fits(friend);
    });
    await bothPress(host, friend, '시작하기');
    await host.locator('.clock').waitFor();
    await solveFinalDoor(host, friend);
    for (const p of [host, friend]) {
      await expect(p.getByText('탈출 성공')).toBeVisible();
      await fits(p);
    }
  });
}

test('데스크탑과 아이패드에서 2장을 끝까지 한다', async ({ browser }) => {
  const table = await sitDown(browser, 'Normal', true, false, '물에 잠긴 온실');
  await table.host.setViewportSize({ width: 1440, height: 800 });
  await table.friend.setViewportSize({ width: 1024, height: 768 });
  const pages: [Page, Page] = [table.host, table.friend];
  await bothPress(...pages, '준비됐어요');
  await toSluiceGate(pages, false, (name) => bothPress(...pages, name), undefined, async () => {
    for (const p of pages) await fits(p);
  });
  await bothPress(...pages, '시작하기');
  await table.host.locator('.my-tanks').waitFor();
  await drainTanks(pages);
  await expect(table.host.getByText('탈출 성공')).toBeVisible();
  for (const p of [table.host, table.friend]) await fits(p);
});

test('넓은 화면에서는 게임판이 왼쪽, 버튼이 오른쪽에 있고 열쇠 꾸러미가 늘 펼쳐져 있다', async ({ browser }) => {
  const { host, friend } = await sitDown(browser, 'Easy', true);
  await host.setViewportSize({ width: 1440, height: 800 });
  await friend.setViewportSize({ width: 1180, height: 820 });
  await bothPress(host, friend, '준비됐어요');
  const box = async (p: Page, css: string) => (await p.locator(css).boundingBox())!;
  const [board, pad] = [await box(host, '.walk > .dark'), await box(host, '.dpad')];
  expect(pad.x).toBeGreaterThan(board.x + board.width);
  const [plan, ring] = [await box(friend, '.plan'), await box(friend, '.keyring')];
  expect(ring.x).toBeGreaterThan(plan.x + plan.width);
  await expect(friend.locator('.ring-toggle')).toBeHidden();
});

test('폰 크기에서는 넓은 화면의 규칙이 하나도 걸리지 않는다', async ({ page }) => {
  await page.goto('/?flat');
  for (const [width, height] of PHONES) {
    await page.setViewportSize({ width, height });
    const on = await page.evaluate(() =>
      [...document.styleSheets]
        .flatMap((s) => [...s.cssRules])
        .filter((r): r is CSSMediaRule => r instanceof CSSMediaRule && /min-width:\s*(700|900|1500)px|width\s*>=/.test(r.conditionText))
        .map((r) => [r.conditionText, matchMedia(r.conditionText).matches] as const),
    );
    expect(on.length).toBeGreaterThanOrEqual(5);
    expect(on.filter(([, matches]) => matches)).toEqual([]);
  }
});

test('안내 담당은 폰에서 꾸러미를 펼쳐 열쇠를 고르고, 틀리면 집주인이 다가온다', async ({ browser }) => {
  const { host, friend } = await sitDown(browser, 'Easy', true);
  await bothPress(host, friend, '준비됐어요');
  await friend.locator('.ring-toggle').click();
  await expect(friend.locator('.keys button')).toHaveCount(4);
  const turn = friend.getByRole('button', { name: '자물쇠에 꽂기' });
  await expect(turn).toBeDisabled();
  await friend.locator('.keys button').first().click();
  await turn.click();
  await expect(friend.getByText('상대 앞에 자물쇠가 없다.')).toBeVisible();
  await friend.getByRole('button', { name: '접기' }).click();
  await expect(turn).toBeHidden();

  // 자물쇠 앞에 서면 일부러 틀린 열쇠부터 꽂아 본다.
  let tried = false;
  await walkSection(host, friend, 0, false, async (who) => {
    if (who !== 'guide' || tried || !(await host.locator('.plate').count())) return;
    tried = true;
    const right = await host.locator('.walk').getAttribute('data-lock');
    const gap = Number(await host.locator('[data-gap]').getAttribute('data-gap'));
    await friend.locator('.ring-toggle').click();
    await friend.locator(`.keys button:not([data-shape="${right}"])`).first().click();
    await turn.click();
    await expect(host.locator('[data-gap]')).toHaveAttribute('data-gap', String(gap - 2));
    await friend.getByRole('button', { name: '접기' }).click();
  });
  expect(tried).toBe(true);
});
