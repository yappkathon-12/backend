import { z } from 'zod';

/** 응답의 ISO 8601 시각. z.iso.datetime() 은 문서에 긴 정규식을 남겨 format 만 적는다. */
export const dateTime = () => z.string().meta({ format: 'date-time' });
