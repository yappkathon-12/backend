import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PHOTO_BUCKET,
  PhotoStorage,
  type PhotoUpload,
} from '../../../core/domain/record/repository/photo-storage.js';

/**
 * Supabase Storage REST API 를 service_role 키로 직접 부른다 (supabase-js 를 들이지 않으려고).
 * 키는 요청할 때 읽는다: 없어도 앱은 뜨고 사진 기능만 실패한다.
 */
@Injectable()
export class SupabasePhotoStorage extends PhotoStorage {
  constructor(private readonly config: ConfigService) {
    super();
  }

  async createUploadUrl(path: string): Promise<PhotoUpload> {
    // 응답 url = /object/upload/sign/{bucket}/{path}?token=...
    const { url } = await this.request<{ url: string }>(
      'POST',
      `/object/upload/sign/${PHOTO_BUCKET}/${path}`,
      {},
    );
    const uploadUrl = this.storageUrl(url);
    return { uploadUrl, token: new URL(uploadUrl).searchParams.get('token')! };
  }

  async createViewUrl(path: string, expiresInSeconds: number): Promise<string> {
    const { signedURL } = await this.request<{ signedURL: string }>(
      'POST',
      `/object/sign/${PHOTO_BUCKET}/${path}`,
      { expiresIn: expiresInSeconds },
    );
    return this.storageUrl(signedURL);
  }

  async remove(path: string): Promise<void> {
    await this.request('DELETE', `/object/${PHOTO_BUCKET}`, {
      prefixes: [path],
    });
  }

  private storageUrl(path: string): string {
    return `${this.config.getOrThrow<string>('SUPABASE_URL')}/storage/v1${path}`;
  }

  private async request<T>(
    method: string,
    path: string,
    body: object,
  ): Promise<T> {
    const key = this.config.getOrThrow<string>('SUPABASE_SERVICE_ROLE_KEY');
    const res = await fetch(this.storageUrl(path), {
      method,
      headers: {
        apikey: key,
        authorization: `Bearer ${key}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok)
      throw new Error(
        `Supabase Storage ${method} ${path} 실패: ${res.status} ${await res.text()}`,
      );
    return (await res.json()) as T;
  }
}
