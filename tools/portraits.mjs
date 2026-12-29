/**
 * 가구 모형을 한 장씩 찍어 src/client/furniture/에 저장한다. 모형을 고친 뒤 다시 돌린다.
 *   npm run portraits            모두
 *   npm run portraits -- 64 65   고른 번호만
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const FRAMES = Number(process.env.FRAMES ?? 64);
const OUT = process.env.OUT ?? new URL('../src/client/furniture/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const server = await createServer({ root: new URL('..', import.meta.url).pathname, configFile: false, server: { port: 0, hmr: false }, logLevel: 'error' });
await server.listen();
const { ALL_FURNITURE } = await server.ssrLoadModule('/src/shared/furniture.ts');
const queue = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : [...ALL_FURNITURE];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const url = `${server.resolvedUrls.local[0]}tools/portrait.html`;
await Promise.all(
  Array.from({ length: Number(process.env.PAGES ?? 3) }, async () => {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error(e.message));
    await page.goto(url);
    await page.waitForFunction(() => window.ready);
    for (let id; (id = queue.shift()) !== undefined; ) {
      const { url: image, triangles, size } = await page.evaluate(([n, f]) => window.portrait(n, f), [id, FRAMES]);
      const bytes = Buffer.from(image.split(',')[1], 'base64');
      writeFileSync(`${OUT}/${id}.webp`, bytes);
      console.log(id, `${Math.round(triangles)}면`, size.join('×'), `${Math.round(bytes.length / 1024)}KB`);
    }
  }),
);
await browser.close();
await server.close();
