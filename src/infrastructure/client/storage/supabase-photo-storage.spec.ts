import type { ConfigService } from '@nestjs/config';
import { SupabasePhotoStorage } from './supabase-photo-storage.js';

const env: Record<string, string> = {
  SUPABASE_URL: 'https://ref.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'service-key',
};
const config = { getOrThrow: (k: string) => env[k] } as ConfigService;

describe('SupabasePhotoStorage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('업로드 URL 과 토큰을 Storage 응답에서 만든다', async () => {
    const fetch = vi.fn().mockResolvedValue(
      Response.json({
        url: '/object/upload/sign/record-photos/t/u/p.jpg?token=abc',
      }),
    );
    vi.stubGlobal('fetch', fetch);

    await expect(
      new SupabasePhotoStorage(config).createUploadUrl('t/u/p.jpg'),
    ).resolves.toEqual({
      uploadUrl:
        'https://ref.supabase.co/storage/v1/object/upload/sign/record-photos/t/u/p.jpg?token=abc',
      token: 'abc',
    });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(
      'https://ref.supabase.co/storage/v1/object/upload/sign/record-photos/t/u/p.jpg',
    );
    expect(init.headers.authorization).toBe('Bearer service-key');
  });

  it('Storage 가 실패하면 에러를 던진다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('nope', { status: 400 })),
    );
    await expect(
      new SupabasePhotoStorage(config).createViewUrl('t/u/p.jpg', 60),
    ).rejects.toThrow('400');
  });
});
