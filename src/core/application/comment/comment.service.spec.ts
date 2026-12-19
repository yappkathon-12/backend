import { NotOwnerError } from '../../../common/error/not-owner.error.js';
import type { CommentRepository } from '../../domain/comment/repository/comment.repository.js';
import type { RecordRepository } from '../../domain/record/repository/record.repository.js';
import { TreeClosedError } from '../../domain/tree/error/tree.error.js';
import type { TreeAccessService } from '../member/tree-access.service.js';
import { CommentService } from './comment.service.js';

function setup() {
  const comments = {
    create: vi.fn().mockResolvedValue('c'),
    find: vi.fn().mockResolvedValue({ id: 'c', treeId: 't', userId: 'friend' }),
    delete: vi.fn(),
  };
  const records = { find: vi.fn().mockResolvedValue({ treeId: 't' }) };
  const access = { assertMember: vi.fn(), assertWritable: vi.fn() };
  const service = new CommentService(
    comments as unknown as CommentRepository,
    records as unknown as RecordRepository,
    access as unknown as TreeAccessService,
  );
  return { service, comments, access };
}

describe('CommentService', () => {
  it('남의 댓글은 지울 수 없다', async () => {
    const { service, comments } = setup();
    await expect(service.delete('c', 'me')).rejects.toBeInstanceOf(
      NotOwnerError,
    );
    expect(comments.delete).not.toHaveBeenCalled();
  });

  it('읽기 전용 트리에는 댓글을 달 수 없다', async () => {
    const { service, comments, access } = setup();
    access.assertWritable.mockRejectedValue(new TreeClosedError());
    await expect(service.create('r', 'me', '멋져')).rejects.toBeInstanceOf(
      TreeClosedError,
    );
    expect(comments.create).not.toHaveBeenCalled();
  });
});
