import type { MemberRepository } from '../../domain/member/repository/member.repository.js';
import {
  InviteNotFoundError,
  TreeDatePassedError,
} from '../../domain/tree/error/tree.error.js';
import type { TreeRepository } from '../../domain/tree/repository/tree.repository.js';
import { ProfileRequiredError } from '../../domain/user/error/user.error.js';
import type { TreeAccessService } from '../member/tree-access.service.js';
import type { UserService } from '../user/user.service.js';
import { TreeService } from './tree.service.js';

function setup(opts: { hasProfile?: boolean } = {}) {
  const trees = {
    createWithOwner: vi.fn(),
    findById: vi.fn(),
    findByInviteCode: vi.fn(),
    join: vi.fn(),
    isMember: vi.fn(),
  };
  const users = {
    requireProfile: vi.fn(async () => {
      if (opts.hasProfile === false) throw new ProfileRequiredError();
      return { id: 'u', nickname: '루돌프', createdAt: new Date() };
    }),
  };
  const service = new TreeService(
    trees as unknown as TreeRepository,
    {} as MemberRepository,
    {} as TreeAccessService,
    users as unknown as UserService,
  );
  return { service, trees };
}

describe('TreeService', () => {
  it('닉네임 없이 트리를 만들 수 없다', async () => {
    const { service, trees } = setup({ hasProfile: false });
    await expect(
      service.create('u', { name: '우리 트리', date: '2099-12-24' }),
    ).rejects.toBeInstanceOf(ProfileRequiredError);
    expect(trees.createWithOwner).not.toHaveBeenCalled();
  });

  it('이미 지난 날짜로는 만들 수 없다', async () => {
    const { service, trees } = setup();
    await expect(
      service.create('u', { name: '우리 트리', date: '2000-12-24' }),
    ).rejects.toBeInstanceOf(TreeDatePassedError);
    expect(trees.createWithOwner).not.toHaveBeenCalled();
  });

  it('형식이 틀린 초대코드는 DB 조회 없이 404', async () => {
    const { service, trees } = setup();
    await expect(service.previewInvite('bad')).rejects.toBeInstanceOf(
      InviteNotFoundError,
    );
    await expect(service.join('bad', 'u')).rejects.toBeInstanceOf(
      InviteNotFoundError,
    );
    expect(trees.findByInviteCode).not.toHaveBeenCalled();
    expect(trees.join).not.toHaveBeenCalled();
  });

  it('비로그인 미리보기는 참여 여부를 묻지 않는다', async () => {
    const { service, trees } = setup();
    trees.findByInviteCode.mockResolvedValue({ id: 't' });
    await expect(service.previewInvite('AbCd2345')).resolves.toMatchObject({
      joined: false,
    });
    expect(trees.isMember).not.toHaveBeenCalled();
  });
});
