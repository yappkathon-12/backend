import { randomInt } from 'node:crypto';

/** 헷갈리는 문자(0/O, 1/l/I) 제외. 56^8 ≈ 9.7e13, 추측하기 어렵다. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
export const INVITE_CODE_LENGTH = 8;
export const INVITE_CODE_PATTERN = /^[A-Za-z0-9]{8}$/;

export function generateInviteCode(): string {
  let code = '';
  for (let i = 0; i < INVITE_CODE_LENGTH; i++)
    code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}
