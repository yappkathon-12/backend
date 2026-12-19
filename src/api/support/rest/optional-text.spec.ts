import { optionalText } from './optional-text.js';

describe('optionalText', () => {
  const schema = optionalText(5);

  it('안 보내면 그대로(undefined), 빈 문자열·null 은 지우기(null)', () => {
    expect(schema.parse(undefined)).toBeUndefined();
    expect(schema.parse(null)).toBeNull();
    expect(schema.parse('   ')).toBeNull();
    expect(schema.parse(' 성수 ')).toBe('성수');
  });

  it('최대 길이를 넘으면 거부', () => {
    expect(schema.safeParse('여섯글자다요').success).toBe(false);
  });
});
