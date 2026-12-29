/**
 * 열쇠의 생김새. 번호 하나에 손잡이, 보석, 목의 고리, 이빨 모양이 담겨 있다.
 * 닮은 열쇠는 이 가운데 하나만 다르다.
 */
export const BOWS = ['ring', 'heart', 'clover', 'diamond'] as const;
/** 이빨 셋의 길이. 손잡이에 가까운 것부터 */
export const TEETH = [
  [3, 1, 3],
  [1, 3, 3],
  [3, 3, 1],
  [1, 2, 3],
  [3, 2, 1],
  [1, 3, 1],
] as const;
const PARTS = [BOWS.length, 2, 3, TEETH.length];
export const KEY_SHAPES = PARTS.reduce((a, b) => a * b);

export function keyParts(id: number): { bow: (typeof BOWS)[number]; gem: boolean; collars: number; teeth: readonly number[] } {
  const [bow, gem, collars, teeth] = digits(id);
  return { bow: BOWS[bow], gem: gem === 1, collars: collars + 1, teeth: TEETH[teeth] };
}

function digits(id: number): number[] {
  return PARTS.map((n) => {
    const d = id % n;
    id = Math.floor(id / n);
    return d;
  });
}

/** 한 군데만 다른 열쇠들 */
export function similarKeys(id: number): number[] {
  const own = digits(id);
  return PARTS.flatMap((n, part) =>
    Array.from({ length: n }, (_, value) => value)
      .filter((value) => value !== own[part])
      .map((value) => own.map((d, i) => (i === part ? value : d)).reduceRight((sum, d, i) => sum * PARTS[i] + d, 0)),
  );
}
