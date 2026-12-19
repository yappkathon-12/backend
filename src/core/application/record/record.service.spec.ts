import { NotOwnerError } from '../../../common/error/not-owner.error.js';
import { RecordExistsError } from '../../domain/record/error/record.error.js';
import type { PhotoStorage } from '../../domain/record/repository/photo-storage.js';
import type {
  RecordEntry,
  RecordRepository,
} from '../../domain/record/repository/record.repository.js';
import { newPhotoPath } from '../../domain/record/service/record-policy.js';
import type { TimetableRepository } from '../../domain/timetable/repository/timetable.repository.js';
import type { TreeAccessService } from '../member/tree-access.service.js';
import { RecordService } from './record.service.js';

const TREE = '11111111-1111-4111-8111-111111111111';
const ME = '22222222-2222-4222-8222-222222222222';
const PHOTO = newPhotoPath(TREE, ME);

const record = (over: Partial<RecordEntry> = {}): RecordEntry => ({
  id: 'r',
  itemId: 'i',
  treeId: TREE,
  userId: ME,
  nickname: '루돌프',
  itemTitle: '카페',
  itemStartAt: new Date(),
  body: '좋았다',
  photoPath: PHOTO,
  ornamentSlot: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...over,
});

function setup() {
  const records = {
    create: vi.fn().mockResolvedValue('r'),
    find: vi.fn().mockResolvedValue(record()),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const timetables = {
    findItem: vi
      .fn()
      .mockResolvedValue({ id: 'i', treeId: TREE, userId: ME, recordId: null }),
  };
  const photos = {
    createViewUrl: vi.fn().mockResolvedValue('https://signed'),
    remove: vi.fn(),
  };
  const access = { assertMember: vi.fn(), assertWritable: vi.fn() };
  const service = new RecordService(
    records as unknown as RecordRepository,
    timetables as unknown as TimetableRepository,
    access as unknown as TreeAccessService,
    photos as unknown as PhotoStorage,
  );
  return { service, records, timetables, photos };
}

describe('RecordService', () => {
  it('남의 일정이나 이미 기록한 일정에는 기록을 남길 수 없다', async () => {
    const { service, records, timetables } = setup();
    timetables.findItem.mockResolvedValueOnce({
      treeId: TREE,
      userId: 'friend',
      recordId: null,
    });
    await expect(
      service.create('i', ME, { body: '좋았다' }),
    ).rejects.toBeInstanceOf(NotOwnerError);
    timetables.findItem.mockResolvedValueOnce({
      treeId: TREE,
      userId: ME,
      recordId: 'r',
    });
    await expect(
      service.create('i', ME, { body: '좋았다' }),
    ).rejects.toBeInstanceOf(RecordExistsError);
    expect(records.create).not.toHaveBeenCalled();
  });

  it('상세는 사진을 1시간짜리 signed URL 로 준다', async () => {
    const { service, photos } = setup();
    await expect(service.get('r', ME)).resolves.toMatchObject({
      photoUrl: 'https://signed',
    });
    expect(photos.createViewUrl).toHaveBeenCalledWith(PHOTO, 3600);
  });

  it('사진을 빼면 DB 를 바꾼 뒤 옛 사진을 지운다. 사진 삭제가 실패해도 요청은 성공한다', async () => {
    const { service, records, photos } = setup();
    photos.remove.mockRejectedValue(new Error('storage down'));
    await service.update('r', ME, { photoPath: null });
    expect(records.update).toHaveBeenCalledWith('r', {
      body: '좋았다',
      photoPath: null,
    });
    expect(photos.remove).toHaveBeenCalledWith(PHOTO);
  });

  it('남의 기록은 지울 수 없다', async () => {
    const { service, records, photos } = setup();
    records.find.mockResolvedValue(record({ userId: 'friend' }));
    await expect(service.delete('r', ME)).rejects.toBeInstanceOf(
      NotOwnerError,
    );
    expect(records.delete).not.toHaveBeenCalled();
    expect(photos.remove).not.toHaveBeenCalled();
  });
});
