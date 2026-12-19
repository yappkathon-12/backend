import { Controller, Get } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createOpenApiDocument } from './openapi-document.js';

class BaseController {
  @Get('list')
  list() {
    return [];
  }

  get helper() {
    throw new Error('getter 는 읽지 않아야 한다');
  }
}

@Controller('sub')
class SubController extends BaseController {}

describe('createOpenApiDocument', () => {
  it('부모 클래스에서 물려받은 핸들러도 인증 표시를 받는다 (빠지면 "인증 없음" 으로 보인다)', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [SubController],
    }).compile();
    const app = moduleRef.createNestApplication();
    await app.init();

    const doc = createOpenApiDocument(app);

    expect(doc.paths['/sub/list'].get?.security).toEqual([{ bearer: [] }]);
    await app.close();
  });
});
