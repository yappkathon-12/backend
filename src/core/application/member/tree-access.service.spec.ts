import { NotMemberError } from '../../domain/member/error/member.error.js';
import type {
  MemberRepository,
  TreeAccessRow,
} from '../../domain/member/repository/member.repository.js';
import {
  TreeClosedError,
  TreeNotFoundError,
} from '../../domain/tree/error/tree.error.js';
import { TreeAccessService } from './tree-access.service.js';

function serviceWith(row: TreeAccessRow | null) {
  const repo = {
    findAccess: vi.fn().mockResolvedValue(row),
  } as unknown as MemberRepository;
  return new TreeAccessService(repo);
}

describe('TreeAccessService', () => {
  it('트리가 없으면 TreeNotFoundError', async () => {
    await expect(
      serviceWith(null).assertMember('t', 'u'),
    ).rejects.toBeInstanceOf(TreeNotFoundError);
  });

  it('멤버가 아니면 NotMemberError', async () => {
    const service = serviceWith({
      date: '2099-12-24',
      isMember: false,
      isOwner: false,
      isOpen: true,
    });
    await expect(service.assertMember('t', 'u')).rejects.toBeInstanceOf(
      NotMemberError,
    );
  });

  it('읽기 전용 트리는 읽기는 되고 쓰기는 TreeClosedError', async () => {
    const service = serviceWith({
      date: '2099-12-24',
      isMember: true,
      isOwner: false,
      isOpen: false,
    });
    await expect(service.assertMember('t', 'u')).resolves.toMatchObject({
      isOpen: false,
    });
    await expect(service.assertWritable('t', 'u')).rejects.toBeInstanceOf(
      TreeClosedError,
    );
  });
});
