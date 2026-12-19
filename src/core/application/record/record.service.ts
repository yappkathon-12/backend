import { Injectable, Logger } from '@nestjs/common';
import { NotOwnerError } from '../../../common/error/not-owner.error.js';
import {
  RecordExistsError,
  RecordNotFoundError,
} from '../../domain/record/error/record.error.js';
import {
  PhotoStorage,
  type PhotoUpload,
} from '../../domain/record/repository/photo-storage.js';
import {
  type RecordContent,
  type RecordEntry,
  RecordRepository,
} from '../../domain/record/repository/record.repository.js';
import {
  newPhotoPath,
  PHOTO_VIEW_TTL_SECONDS,
  toRecordContent,
} from '../../domain/record/service/record-policy.js';
import { ScheduleItemNotFoundError } from '../../domain/timetable/error/timetable.error.js';
import { TimetableRepository } from '../../domain/timetable/repository/timetable.repository.js';
import { TreeAccessService } from '../member/tree-access.service.js';

export interface RecordDetail extends RecordEntry {
  /** 1시간짜리 signed URL. 사진이 없으면 null */
  photoUrl: string | null;
}

/** 안 보낸 필드는 그대로, null 은 지우기 */
export type RecordChanges = Partial<RecordContent>;

@Injectable()
export class RecordService {
  private readonly logger = new Logger(RecordService.name);

  constructor(
    private readonly records: RecordRepository,
    private readonly timetables: TimetableRepository,
    private readonly access: TreeAccessService,
    private readonly photos: PhotoStorage,
  ) {}

  /** 사진은 기록 등록 전에 이 URL 로 먼저 올린다. 경로는 {tree_id}/{user_id}/… 로 정해진다 */
  async createPhotoUpload(
    treeId: string,
    userId: string,
  ): Promise<PhotoUpload & { path: string }> {
    await this.access.assertWritable(treeId, userId);
    const path = newPhotoPath(treeId, userId);
    return { path, ...(await this.photos.createUploadUrl(path)) };
  }

  /** 기록 남기기: 트리거가 일정을 done 으로 바꾸고 오너먼트 자리를 준다 */
  async create(
    itemId: string,
    userId: string,
    changes: RecordChanges,
  ): Promise<RecordDetail> {
    const item = await this.timetables.findItem(itemId);
    if (!item) throw new ScheduleItemNotFoundError();
    await this.access.assertWritable(item.treeId, userId);
    if (item.userId !== userId) throw new NotOwnerError();
    if (item.recordId) throw new RecordExistsError();

    // shortcut: 사진이 실제로 올라갔는지는 확인하지 않는다. 없으면 상세에서 사진이 깨질 뿐이다
    const content = toRecordContent(
      { body: changes.body ?? null, photoPath: changes.photoPath ?? null },
      item.treeId,
      userId,
    );
    const id = await this.records.create({
      itemId,
      treeId: item.treeId,
      userId,
      ...content,
    });
    return this.get(id, userId);
  }

  /** 트리 뷰의 오너먼트 목록 (사진 URL 없이) */
  async listByTree(treeId: string, userId: string): Promise<RecordEntry[]> {
    await this.access.assertMember(treeId, userId);
    return this.records.listByTree(treeId);
  }

  /** 기록 상세 (멤버만) */
  async get(recordId: string, userId: string): Promise<RecordDetail> {
    const record = await this.records.find(recordId);
    if (!record) throw new RecordNotFoundError();
    await this.access.assertMember(record.treeId, userId);
    const photoUrl = record.photoPath
      ? await this.photos.createViewUrl(record.photoPath, PHOTO_VIEW_TTL_SECONDS)
      : null;
    return { ...record, photoUrl };
  }

  async update(
    recordId: string,
    userId: string,
    changes: RecordChanges,
  ): Promise<RecordDetail> {
    const record = await this.ownRecord(recordId, userId);
    const content = toRecordContent(
      {
        body: changes.body === undefined ? record.body : changes.body,
        photoPath:
          changes.photoPath === undefined ? record.photoPath : changes.photoPath,
      },
      record.treeId,
      userId,
    );
    await this.records.update(recordId, content);
    if (record.photoPath && record.photoPath !== content.photoPath)
      await this.removePhoto(record.photoPath);
    return this.get(recordId, userId);
  }

  /** 기록 삭제: 오너먼트가 빠지고 일정은 예정으로 돌아간다(트리거). 사진도 지운다 */
  async delete(recordId: string, userId: string): Promise<void> {
    const record = await this.ownRecord(recordId, userId);
    await this.records.delete(recordId);
    if (record.photoPath) await this.removePhoto(record.photoPath);
  }

  private async ownRecord(
    recordId: string,
    userId: string,
  ): Promise<RecordEntry> {
    const record = await this.records.find(recordId);
    if (!record) throw new RecordNotFoundError();
    await this.access.assertWritable(record.treeId, userId);
    if (record.userId !== userId) throw new NotOwnerError();
    return record;
  }

  /** DB 는 이미 바뀌었으니 사진 삭제가 실패해도 요청은 성공으로 둔다 */
  private async removePhoto(path: string): Promise<void> {
    try {
      await this.photos.remove(path);
    } catch (error) {
      // shortcut: 못 지운 사진은 버킷에 남는다. 쌓이면 버킷과 records 를 비교해 지우는 작업을 둔다
      this.logger.warn(`사진 삭제 실패 ${path}: ${String(error)}`);
    }
  }
}
