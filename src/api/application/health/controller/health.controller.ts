import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';

@Public()
@ApiTags('health')
@Controller('health')
export class HealthController {
  @ApiOkResponse({ standardSchema: z.object({ ok: z.literal(true) }) })
  @Get()
  health() {
    return { ok: true };
  }
}
