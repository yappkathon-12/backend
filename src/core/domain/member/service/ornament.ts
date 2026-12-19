import { randomInt } from 'node:crypto';

/** DB check 제약(members.ornament_color / ornament_shape)과 같아야 한다. */
export const ORNAMENT_COLORS = [
  'red',
  'green',
  'gold',
  'blue',
  'purple',
  'pink',
  'silver',
  'white',
] as const;
export const ORNAMENT_SHAPES = ['ball', 'star', 'bell', 'heart'] as const;

export type OrnamentColor = (typeof ORNAMENT_COLORS)[number];
export type OrnamentShape = (typeof ORNAMENT_SHAPES)[number];

export interface Ornament {
  color: OrnamentColor;
  shape: OrnamentShape;
}

/**
 * 트리 안에서 겹치지 않는 색+모양 조합을 고른다.
 * 색만으로 구분하지 않도록(접근성) 안 쓴 색을 먼저, 그다음 덜 쓴 모양을 고른다.
 * 남은 조합이 없으면 null.
 */
export function pickOrnament(
  taken: readonly Ornament[],
  random: (max: number) => number = randomInt,
): Ornament | null {
  const takenKeys = new Set(taken.map(keyOf));
  const colorUse = countBy(taken.map((o) => o.color));
  const shapeUse = countBy(taken.map((o) => o.shape));

  let best: Ornament[] = [];
  let bestScore = Infinity;
  for (const color of ORNAMENT_COLORS) {
    for (const shape of ORNAMENT_SHAPES) {
      const candidate = { color, shape };
      if (takenKeys.has(keyOf(candidate))) continue;
      const score =
        (colorUse.get(color) ?? 0) * 100 + (shapeUse.get(shape) ?? 0);
      if (score < bestScore) {
        bestScore = score;
        best = [candidate];
      } else if (score === bestScore) {
        best.push(candidate);
      }
    }
  }
  return best.length ? best[random(best.length)] : null;
}

function keyOf(o: Ornament): string {
  return `${o.color}:${o.shape}`;
}

function countBy<T>(values: T[]): Map<T, number> {
  const map = new Map<T, number>();
  for (const v of values) map.set(v, (map.get(v) ?? 0) + 1);
  return map;
}
