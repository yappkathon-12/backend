import { NotOwnerError } from '../../../common/error/not-owner.error.js';
import {
  EmptyTimetableError,
  ItemHasRecordError,
  LastScheduleItemError,
  ScheduleItemNotFoundError,
} from '../../domain/timetable/error/timetable.error.js';
import type {
  ScheduleItem,
  TimetableRepository,
} from '../../domain/timetable/repository/timetable.repository.js';
import type { TreeAccessService } from '../member/tree-access.service.js';
import { TimetableService } from './timetable.service.js';

const item = (over: Partial<ScheduleItem> = {}): ScheduleItem => ({
  id: 'i',
  timetableId: 'tt',
  treeId: 't',
  userId: 'me',
  startAt: new Date('2026-12-24T05:00:00Z'),
  title: '카페',
  place: null,
  memo: null,
  status: 'planned',
  recordId: null,
  ...over,
});

function setup() {
  const repo = {
    listVisible: vi.fn(),
    findTimetable: vi.fn(),
    findItem: vi.fn().mockResolvedValue(item()),
    addItem: vi.fn().mockResolvedValue('i'),
    updateItem: vi.fn(),
    deleteItem: vi.fn(),
    confirm: vi.fn(),
  };
  const access = {
    assertMember: vi.fn(),
    assertWritable: vi.fn().mockResolvedValue({ date: '2026-12-24' }),
  };
  const service = new TimetableService(
    repo as unknown as TimetableRepository,
    access as unknown as TreeAccessService,
  );
  return { service, repo };
}

describe('TimetableService', () => {
  it('일정 시각은 트리 날짜 KST 로 계산해 넣는다', async () => {
    const { service, repo } = setup();
    await service.addItem('t', 'me', { startTime: '14:00', title: '카페' });
    expect(repo.addItem).toHaveBeenCalledWith(
      't',
      'me',
      {
        startAt: new Date('2026-12-24T05:00:00Z'),
        title: '카페',
        place: null,
        memo: null,
      },
      10,
    );
  });

  it('내 타임테이블은 늘 맨 앞이고, 아직 없으면 빈 것을 넣어 준다', async () => {
    const { service, repo } = setup();
    const friend = { userId: 'friend', confirmedAt: new Date(), items: [] };
    repo.listVisible.mockResolvedValueOnce([friend]);
    const empty = await service.list('t', 'me');
    expect(empty.map((t) => t.userId)).toEqual(['me', 'friend']);
    expect(empty[0].confirmedAt).toBeNull();

    // 먼저 참여한 친구가 앞에 오더라도 내 것이 먼저
    const mine = { userId: 'me', confirmedAt: null, items: [item()] };
    repo.listVisible.mockResolvedValueOnce([friend, mine]);
    expect(await service.list('t', 'me')).toEqual([mine, friend]);
  });

  it('다른 트리의 일정은 없는 것으로, 남의 일정은 NOT_OWNER', async () => {
    const { service, repo } = setup();
    repo.findItem.mockResolvedValueOnce(item({ treeId: 'other' }));
    await expect(service.deleteItem('t', 'i', 'me')).rejects.toBeInstanceOf(
      ScheduleItemNotFoundError,
    );
    repo.findItem.mockResolvedValueOnce(item({ userId: 'friend' }));
    await expect(
      service.updateItem('t', 'i', 'me', { title: '저녁' }),
    ).rejects.toBeInstanceOf(NotOwnerError);
    expect(repo.deleteItem).not.toHaveBeenCalled();
    expect(repo.updateItem).not.toHaveBeenCalled();
  });

  it('기록이 있는 일정은 건너뛰거나 지울 수 없다', async () => {
    const { service, repo } = setup();
    repo.findItem.mockResolvedValue(item({ status: 'done', recordId: 'r' }));
    await expect(
      service.updateItem('t', 'i', 'me', { status: 'skipped' }),
    ).rejects.toBeInstanceOf(ItemHasRecordError);
    await expect(service.deleteItem('t', 'i', 'me')).rejects.toBeInstanceOf(
      ItemHasRecordError,
    );
    // 내용 수정은 된다
    await service.updateItem('t', 'i', 'me', { startTime: '15:00' });
    expect(repo.updateItem).toHaveBeenCalledWith('i', {
      startAt: new Date('2026-12-24T06:00:00Z'),
    });
  });

  it('확정된 타임테이블의 마지막 일정은 지울 수 없다', async () => {
    const { service, repo } = setup();
    repo.findTimetable.mockResolvedValue({
      userId: 'me',
      confirmedAt: new Date(),
      items: [item()],
    });
    await expect(service.deleteItem('t', 'i', 'me')).rejects.toBeInstanceOf(
      LastScheduleItemError,
    );
    expect(repo.deleteItem).not.toHaveBeenCalled();
  });

  it('일정이 없으면 확정할 수 없다', async () => {
    const { service, repo } = setup();
    repo.confirm.mockResolvedValue(false);
    await expect(service.confirm('t', 'me')).rejects.toBeInstanceOf(
      EmptyTimetableError,
    );
  });
});
