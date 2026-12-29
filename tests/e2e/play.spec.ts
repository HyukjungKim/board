import { expect, type Page } from '@playwright/test';
import { bothPress, openGears, openLamps, sitDown, solveFinalDoor, toFinalDoor, walkSection, test, type Look } from './bot';

const watchErrors = (page: Page, errors: string[]) => {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
};

for (const [level, flat] of [['Normal', false], ['Hard', false], ['Easy', true]] as const) {
  test(`${level}${flat ? ' (평면 화면)' : ''}: 창 2개로 방 만들기부터 탈출, 역할 교대까지`, async ({ browser }) => {
    // 그래픽 카드가 없는 곳에서는 3D 화면 두 개를 그리는 데 오래 걸린다.
    if (!flat) test.setTimeout(600_000);
    const table = await sitDown(browser, level, flat, level === 'Normal');
    const { host, friend } = table;
    const errors: string[] = [];
    watchErrors(host, errors);
    watchErrors(friend, errors);
    const shots = process.env.SHOTS;
    const snap = async (name: string) => {
      if (!shots) return;
      for (const [who, p] of [['host', host], ['friend', friend]] as const) {
        await p.bringToFront();
        await p.waitForTimeout(2600);
        await p.screenshot({ path: `${shots}/${level}-${name}-${who}.png` });
      }
    };
    await expect(friend.getByRole('heading', { name: '안내 담당' })).toBeVisible();
    await snap('lobby');
    await toFinalDoor(table, level === 'Hard', snap);
    await snap('ready');
    await bothPress(host, friend, '시작하기');
    await host.locator('.clock').waitFor();
    await snap('final');
    await solveFinalDoor(host, friend);
    for (const p of [host, friend]) await expect(p.getByText('탈출 성공')).toBeVisible();
    await snap('won');
    await bothPress(host, friend, '역할 바꿔 다시 하기');
    await expect(host.getByRole('heading', { name: '안내 담당' })).toBeVisible();
    await expect(friend.getByRole('heading', { name: '이동 담당' })).toBeVisible();
    await bothPress(host, friend, '준비됐어요');
    await friend.locator('.dpad').waitFor();
    expect(errors).toEqual([]);
  });
}

test('3D 화면에서 옆방을 누르면 걸어가고, 지도를 누르면 핀이 꽂힌다', async ({ browser }) => {
  const { host, friend } = await sitDown(browser, 'Normal');
  await bothPress(host, friend, '준비됐어요');
  const button = host.locator('.dpad button:enabled').first();
  const dir = Number(await button.getAttribute('data-dir'));
  const gap = Number(await host.locator('[data-gap]').getAttribute('data-gap'));
  await host.waitForTimeout(2500);
  const box = (await host.locator('.viewport').boundingBox())!;
  const [dx, dy] = [[0, -125], [160, 0], [0, 125], [-160, 0]][dir];
  await host.mouse.click(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy);
  await expect(host.locator('[data-gap]')).toHaveAttribute('data-gap', String(gap - 1));

  const map = (await friend.locator('.viewport').boundingBox())!;
  await friend.mouse.click(map.x + map.width / 2 + 25, map.y + map.height / 2);
  await expect(friend.getByText('핀을 꽂은 방')).toBeVisible();
});

for (const flat of [true, false]) {
  test(`가구를 가까이 볼 수 있고, 옮겨 가면 돌아온다${flat ? ' (평면 화면)' : ''}`, async ({ browser }) => {
    const { host, friend } = await sitDown(browser, 'Normal', flat);
    await bothPress(host, friend, '준비됐어요');
    const room = host.locator('.walk');
    await room.waitFor();
    await walkSection(host, friend, 0, false, undefined, true);
    await expect(room).not.toHaveAttribute('data-landmark', '');
    // 무엇을 설명해야 하는지 화면이 알려 주지 않는다.
    await expect(host.getByText(/누르면|자세히|이 방에는|가구/)).toHaveCount(0);
    const tapFurniture = async () => {
      if (flat) return host.locator('.room.here').click({ position: { x: 20, y: 20 } });
      // 카메라가 멈출 때까지 기다린다. 그래픽 카드가 없으면 느리다.
      await host.waitForTimeout(6000);
      const box = (await host.locator('.viewport').boundingBox())!;
      await host.mouse.click(box.x + box.width / 2 - 50, box.y + box.height / 2 - 65);
    };
    await tapFurniture();
    await expect(room).toHaveAttribute('data-close', 'true');
    if (process.env.SHOTS) await host.waitForTimeout(1500).then(() => host.screenshot({ path: `${process.env.SHOTS}/zoom-${flat}.png` }));
    if (flat) await host.getByAltText('방에 있는 가구').click();
    else await tapFurniture();
    await expect(room).toHaveAttribute('data-close', 'false');
    await tapFurniture();
    await expect(room).toHaveAttribute('data-close', 'true');
    await host.locator('.dpad button:enabled').first().click();
    await expect(room).toHaveAttribute('data-close', 'false');

    const cell = friend.locator('.plan [data-cell]:not([data-landmark=""])').first();
    if (!flat) return;
    await cell.click();
    await friend.locator('.caption img').click();
    await expect(friend.locator('.closeup img')).toBeVisible();
    await friend.locator('.closeup').click();
    await expect(friend.locator('.closeup')).toHaveCount(0);
  });
}

test('새로고침하면 같은 자리로 돌아오고, 세 번째 사람은 들어오지 못한다', async ({ browser }) => {
  const { host, friend, code } = await sitDown(browser, 'Normal', true);
  await bothPress(host, friend, '준비됐어요');
  await host.locator('.dpad').waitFor();
  const before = Number(await friend.locator('[data-gap]').getAttribute('data-gap'));
  await host.locator('.dpad button:enabled').first().click();
  const gap = String(before - 1);
  await expect(friend.locator('[data-gap]')).toHaveAttribute('data-gap', gap);

  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto('/?flat');
  await stranger.getByLabel('받은 방 번호').fill(code);
  await stranger.getByRole('button', { name: '입장' }).click();
  await expect(stranger.getByText('이미 두 사람이 들어간 방입니다.')).toBeVisible();

  await host.reload();
  await expect(host.locator('.dpad')).toBeVisible();
  await expect(host.locator('[data-gap]')).toHaveAttribute('data-gap', gap);
  await expect(friend.getByText('상대의 연결이 끊겼다')).toBeHidden();

  // 창을 닫고 다시 열어도 저장된 자리로 돌아온다.
  const context = host.context();
  await host.close();
  await expect(friend.getByText('상대의 연결이 끊겼다')).toBeVisible();
  const again = await context.newPage();
  await again.goto('/?flat');
  await again.getByRole('button', { name: `${code}번 방으로 돌아가기` }).click();
  await expect(again.locator('.dpad')).toBeVisible();
  await again.close();

  // 다른 기기로 바꾸면 남은 사람이 허락해야 한다.
  await expect(friend.getByText('상대의 연결이 끊겼다')).toBeVisible();
  await stranger.getByLabel('받은 방 번호').fill(code);
  await stranger.getByRole('button', { name: '입장' }).click();
  await expect(stranger.getByText('상대의 확인을 기다리는 중')).toBeVisible();
  await friend.getByRole('button', { name: '상대가 맞아요' }).click();
  await expect(stranger.locator('.dpad')).toBeVisible();
});

test('마지막 문: 끊기면 시간이 멈추고, 시간이 다 되면 하트를 잃고 그 문부터 다시 한다', async ({ browser }) => {
  const table = await sitDown(browser, 'Easy', true);
  const { host, friend } = table;
  await toFinalDoor(table);
  await bothPress(host, friend, '시작하기');
  await host.locator('.clock').waitFor();
  const seconds = async (p: Page) => Number(await p.locator('#timer').textContent());

  // 가만히 있는 동안 버튼이 새로 만들어지면 누르던 손가락이 빗나간다.
  const same = await host.locator('[data-act="clock"]').elementHandle();
  await host.waitForTimeout(7000);
  expect(await same!.evaluate((el) => el.isConnected)).toBe(true);

  await friend.close({ runBeforeUnload: false });
  await expect(host.getByRole('heading', { name: '시간이 멈췄다' })).toBeVisible();
  const frozen = await seconds(host);
  await host.waitForTimeout(3000);
  expect(await seconds(host)).toBe(frozen);

  const back = await friend.context().newPage();
  await back.goto('/?flat');
  await back.getByRole('button', { name: /번 방으로 돌아가기/ }).click();
  await back.locator('.belfry').waitFor();
  expect(frozen - (await seconds(host))).toBeLessThan(4);

  // 틀린 답으로 시간을 깎아 끝까지 보낸다.
  for (let i = 0; i < 40 && (await host.locator('.clock').count()); i++) {
    await host.locator('[data-act="clock"]').click({ timeout: 2000 }).catch(() => {});
    await host.waitForTimeout(150);
  }
  await expect(host.getByText('문제도 새로 바뀌었다')).toBeVisible({ timeout: 20_000 });
  await expect(host.getByLabel('하트 4개')).toBeVisible();
  await bothPress(host, back, '시작하기');
  await solveFinalDoor(host, back);
  await expect(back.getByText('탈출 성공')).toBeVisible();
});

for (const [level, flat] of [['Normal', true], ['Hard', true], ['Easy', false]] as const) {
  test(`혼자 해보기 ${level}${flat ? ' (평면 화면)' : ''}: 창 하나로 처음부터 탈출까지`, async ({ page }) => {
    if (!flat) test.setTimeout(600_000);
    const errors: string[] = [];
    watchErrors(page, errors);
    await page.goto(flat ? '/?flat' : '/');
    await page.getByRole('button', { name: level }).click();
    await page.getByRole('button', { name: '혼자 해보기' }).click();
    const look: Look = async (role) => {
      const tab = page.locator(`.tabs [data-value="${role}"]`);
      await tab.click();
      await expect(tab).toHaveAttribute('aria-pressed', 'true');
    };
    const flipped = level === 'Hard';
    const shot = async (name: string) => {
      if (process.env.SHOTS) {
        await page.waitForTimeout(2500);
        await page.screenshot({ path: `${process.env.SHOTS}/solo-${level}-${name}.png` });
      }
    };
    await expect(page.locator('.cast')).toBeVisible();
    await shot('lobby');
    await page.getByRole('button', { name: '시작하기' }).click();
    await page.locator('.dpad').waitFor();
    await walkSection(page, page, 0, flipped, look);
    await page.locator('.gear-box').first().waitFor();
    // 새로고침해도 두 자리를 모두 되찾는다.
    await page.reload();
    await page.locator('.tabs').waitFor();
    await expect(page.getByText('상대의 연결이 끊겼다')).toBeHidden();
    await openGears(page, page, look);
    await page.locator('.dpad').waitFor();
    await shot('walk');
    await look('guide');
    await shot('map');
    await walkSection(page, page, 1, flipped, look);
    await page.locator('.puzzle').waitFor();
    await openLamps(page, page, look);
    await page.locator('.chart').waitFor();
    await walkSection(page, page, 2, flipped, look);
    await page.getByRole('button', { name: '시작하기' }).click();
    await page.locator('.last').waitFor();
    await shot('final');
    await solveFinalDoor(page, page, look);
    await expect(page.getByText('탈출 성공')).toBeVisible();
    await page.getByRole('button', { name: '역할 바꿔 다시 하기' }).click();
    await expect(page.locator('.cast')).toBeVisible();
    // 나갔다가 돌아와도 혼자 하던 방 그대로다.
    await page.getByRole('button', { name: '나가기' }).click();
    await page.getByRole('button', { name: '번 방으로 돌아가기' }).click();
    await expect(page.locator('.cast')).toBeVisible();
    expect(errors).toEqual([]);
  });
}
