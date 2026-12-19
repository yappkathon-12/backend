import { generateInviteCode, INVITE_CODE_PATTERN } from './invite-code.js';

describe('generateInviteCode', () => {
  it('8자 영숫자이고 헷갈리는 문자를 쓰지 않는다', () => {
    for (let i = 0; i < 500; i++) {
      const code = generateInviteCode();
      expect(code).toMatch(INVITE_CODE_PATTERN);
      expect(code).not.toMatch(/[0O1lI]/);
    }
  });
});
