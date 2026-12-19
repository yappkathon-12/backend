import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/health (GET) 는 로그인 없이 열린다', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ ok: true });
  });

  it('로그인이 필요한 라우트는 토큰 없이 401', () => {
    return request(app.getHttpServer()).get('/trees').expect(401);
  });

  it('요청 형식은 인증 다음에 검증한다 (토큰 없으면 400 이 아니라 401)', () => {
    return request(app.getHttpServer())
      .post('/trees')
      .send({ name: '' })
      .expect(401);
  });

  afterEach(async () => {
    await app.close();
  });
});
