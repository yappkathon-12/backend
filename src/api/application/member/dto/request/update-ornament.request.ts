import { z } from 'zod';
import {
  ORNAMENT_COLORS,
  ORNAMENT_SHAPES,
} from '../../../../../core/domain/member/service/ornament.js';

export const updateOrnamentSchema = z.strictObject({
  color: z.enum(ORNAMENT_COLORS),
  shape: z.enum(ORNAMENT_SHAPES),
});

export type UpdateOrnamentRequest = z.infer<typeof updateOrnamentSchema>;
