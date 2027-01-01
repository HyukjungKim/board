import { expect } from '@playwright/test';
import { test } from './bot';

test('효과음을 모두 받아 풀고, 걸으면 울리고, 소리를 끄면 멈춘다', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const log = { decoded: 0, failed: 0, played: 0 };
    Object.assign(window, { soundLog: log });
    const decode = BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData = function (data: ArrayBuffer) {
      const answer = decode.call(this, data);
      answer.then(
        () => log.decoded++,
        () => log.failed++,
      );
      return answer;
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      log.played++;
      return start.apply(this, args);
    };
  });
  const log = () => page.evaluate(() => (window as unknown as { soundLog: { decoded: number; failed: number; played: number } }).soundLog);
  await page.goto('/?flat');
  await page.getByRole('button', { name: 'Easy' }).click();
  await expect.poll(async () => (await log()).decoded).toBe(13);
  expect((await log()).failed).toBe(0);
  await page.getByRole('button', { name: '혼자 해보기' }).click();
  await page.getByRole('button', { name: '시작하기' }).click();
  await page.locator('.dpad').waitFor();
  const before = (await log()).played;
  await expect.poll(async () => (await log()).played).toBeGreaterThan(before);
  await page.getByRole('button', { name: '소리 끄기' }).click();
  await page.waitForTimeout(500);
  const quiet = (await log()).played;
  await page.waitForTimeout(1500);
  expect((await log()).played).toBe(quiet);
  expect(errors).toEqual([]);
});
