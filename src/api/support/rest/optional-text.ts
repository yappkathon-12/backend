import { z } from 'zod';

/** 선택 입력 글. 안 보내면 undefined(그대로 둠), 빈 문자열·null 은 null(지움) */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v === undefined ? undefined : v || null));
