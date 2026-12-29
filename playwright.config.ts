import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 300_000,
  // 그래픽 카드가 없으면 3D 화면이 처음 뜨는 데 오래 걸린다.
  expect: { timeout: 20_000 },
  workers: 2,
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:8787',
    viewport: { width: 390, height: 780 },
    hasTouch: true,
    locale: 'ko-KR',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: { command: 'npx wrangler dev --port 8787', url: 'http://localhost:8787', reuseExistingServer: true, timeout: 60_000 },
});
