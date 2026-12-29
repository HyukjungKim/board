import { expect, test, type Page } from '@playwright/test';
import { bothPress, sitDown, type Look } from './bot';
import { drainTanks, toSluiceGate } from './flood-bot';

const watch = (page: Page, errors: string[]) => {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
};

for (const [level, flat] of [['Normal', false], ['Easy', true], ['Normal', true], ['Hard', true]] as const) {
  test(`2장 ${level}${flat ? ' (평면 화면)' : ''}: 창 2개로 온실 셋을 지나 수문을 열고, 1장으로 이어 간다`, async ({ browser }) => {
    if (!flat) test.setTimeout(600_000);
    const { host, friend } = await sitDown(browser, level, flat, !flat, '물에 잠긴 온실');
    const errors: string[] = [];
    watch(host, errors);
    watch(friend, errors);
    const snap = async (name: string) => {
      if (!process.env.SHOTS) return;
      for (const [who, p] of [['host', host], ['friend', friend]] as const) {
        await p.bringToFront();
        await p.waitForTimeout(2600);
        await p.screenshot({ path: `${process.env.SHOTS}/flood-${level}-${flat}-${name}-${who}.png` });
      }
    };
    await expect(host.getByRole('heading', { name: '서쪽 온실' })).toBeVisible();
    await expect(friend.getByRole('heading', { name: '동쪽 온실' })).toBeVisible();
    await bothPress(host, friend, '준비됐어요');
    await toSluiceGate([host, friend], level === 'Hard', (name) => bothPress(host, friend, name), undefined, snap);
    await bothPress(host, friend, '시작하기');
    await host.locator('.my-tanks').waitFor();
    await snap('final');
    await drainTanks([host, friend]);
    for (const p of [host, friend]) {
      await expect(p.getByText('탈출 성공')).toBeVisible();
      await expect(p.getByText('저택이 뒤집힌 까닭')).toBeVisible();
    }
    await snap('won');
    // 두 사람이 같은 장을 골라야 넘어간다.
    await host.locator('[data-act="ready"][data-chapter="1"]').click();
    await friend.locator('[data-act="ready"][data-chapter="2"]').click();
    await expect(host.locator('.dpad, .briefing')).toHaveCount(0);
    await friend.locator('[data-act="ready"][data-chapter="1"]').click();
    await expect(friend.getByRole('heading', { name: '이동 담당' })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('2장을 혼자 해보기 Easy (평면 화면): 창 하나로 처음부터 탈출까지', async ({ page }) => {
  const errors: string[] = [];
  watch(page, errors);
  await page.goto('/?flat');
  await page.getByRole('button', { name: 'Easy' }).click();
  await page.getByRole('button', { name: '물에 잠긴 온실' }).click();
  await page.getByRole('button', { name: '혼자 해보기' }).click();
  const look: Look = async (role) => {
    const tab = page.locator(`.tabs [data-value="${role}"]`);
    if ((await tab.getAttribute('aria-pressed')) !== 'true') await tab.click();
    await expect(tab).toHaveAttribute('aria-pressed', 'true');
  };
  const press = (name: string) => page.getByRole('button', { name }).click();
  await press('시작하기');
  await page.locator('.leaves').waitFor();
  await page.reload();
  await page.locator('.leaves').waitFor();
  await toSluiceGate([page, page], false, press, look);
  await press('시작하기');
  await drainTanks([page, page], look);
  await expect(page.getByText('탈출 성공')).toBeVisible();
  expect(errors).toEqual([]);
});

test('2장 3D 화면: 옆방을 눌러 움직이고, 도면을 누르면 핀이 꽂힌다', async ({ browser }) => {
  const { host, friend } = await sitDown(browser, 'Normal', false, false, '물에 잠긴 온실');
  await bothPress(host, friend, '준비됐어요');
  // 위쪽은 가구나 밸브를 비켜 통로의 오른쪽을 누른다.
  const button = host.locator('.dpad [data-dir]:enabled').first();
  const dir = Number(await button.getAttribute('data-dir'));
  const gap = Number(await host.locator('[data-gap]').getAttribute('data-gap'));
  await host.waitForTimeout(4000);
  const box = (await host.locator('.viewport').boundingBox())!;
  const [dx, dy] = [[45, -125], [160, 0], [0, 125], [-160, 0]][dir];
  await host.mouse.click(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy);
  await expect(host.locator('[data-gap]')).toHaveAttribute('data-gap', String(gap - 1));
  await friend.getByRole('button', { name: '상대의 도면' }).click();
  await friend.waitForTimeout(2500);
  const map = (await friend.locator('.viewport').boundingBox())!;
  await friend.mouse.click(map.x + map.width / 2 + 25, map.y + map.height / 2);
  await expect(friend.getByText('핀을 꽂은 방')).toBeVisible();
});
