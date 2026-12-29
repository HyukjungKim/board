import type { Pulse } from '../shared/protocol';

const LENGTH: Record<Pulse, number> = { S: 220, L: 850 };
const BREAK = 380;
const REST = 1700;

/** 등불이 지금 켜져 있는지. 시각만으로 정해서 화면을 다시 그려도 끊기지 않는다. */
export function isLit(pattern: Pulse[], now = performance.now()): boolean {
  const total = pattern.reduce((sum, p) => sum + LENGTH[p] + BREAK, REST);
  let t = now % total;
  for (const p of pattern) {
    if (t < LENGTH[p]) return true;
    t -= LENGTH[p] + BREAK;
    if (t < 0) return false;
  }
  return false;
}
