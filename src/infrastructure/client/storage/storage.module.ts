import { Module } from '@nestjs/common';
import { PhotoStorage } from '../../../core/domain/record/repository/photo-storage.js';
import { SupabasePhotoStorage } from './supabase-photo-storage.js';

@Module({
  providers: [{ provide: PhotoStorage, useClass: SupabasePhotoStorage }],
  exports: [PhotoStorage],
})
export class StorageModule {}
