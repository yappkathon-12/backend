import {
  type Ornament,
  ORNAMENT_COLORS,
  ORNAMENT_SHAPES,
  pickOrnament,
} from './ornament.js';

describe('pickOrnament', () => {
  it('8명까지 색이 겹치지 않게 배정한다', () => {
    const taken: Ornament[] = [];
    for (let i = 0; i < 8; i++) taken.push(pickOrnament(taken)!);
    expect(new Set(taken.map((o) => o.color)).size).toBe(8);
  });

  it('모양도 고르게 나눈다', () => {
    const taken: Ornament[] = [];
    for (let i = 0; i < 4; i++) taken.push(pickOrnament(taken)!);
    expect(new Set(taken.map((o) => o.shape)).size).toBe(4);
  });

  it('색+모양 조합은 겹치지 않고, 다 차면 null', () => {
    const taken: Ornament[] = [];
    for (let i = 0; i < ORNAMENT_COLORS.length * ORNAMENT_SHAPES.length; i++) {
      const next = pickOrnament(taken)!;
      expect(
        taken.some((o) => o.color === next.color && o.shape === next.shape),
      ).toBe(false);
      taken.push(next);
    }
    expect(pickOrnament(taken)).toBeNull();
  });
});
