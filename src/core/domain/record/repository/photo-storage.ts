export const PHOTO_BUCKET = 'record-photos';

export interface PhotoUpload {
  /** 이 주소로 PUT 하면 된다 */
  uploadUrl: string;
  /** supabase-js uploadToSignedUrl(path, token, file) 용 */
  token: string;
}

/** 비공개 버킷 record-photos. 브라우저는 여기서 받은 signed URL 로만 올리고 본다. */
export abstract class PhotoStorage {
  abstract createUploadUrl(path: string): Promise<PhotoUpload>;
  abstract createViewUrl(path: string, expiresInSeconds: number): Promise<string>;
  abstract remove(path: string): Promise<void>;
}
