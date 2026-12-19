import type { TreeDetail } from '../../../../../core/application/tree/tree.service.js';
import type { Member } from '../../../../../core/domain/member/repository/member.repository.js';
import { toInvitePreview, toTreeDetail } from './tree.response.js';

const member = (userId: string, finished: boolean): Member => ({
  treeId: 't',
  userId,
  nickname: userId,
  ornament: { color: 'red', shape: 'ball' },
  isOwner: userId === 'a',
  joinedAt: new Date('2099-12-01T00:00:00Z'),
  progress: {
    confirmed: true,
    totalCount: 2,
    doneCount: finished ? 2 : 1,
    skippedCount: 0,
    plannedCount: finished ? 0 : 1,
    finished,
  },
});

const tree = {
  id: 't',
  name: '트리',
  date: '2099-12-24',
  endsAt: new Date('2099-12-24T15:00:00Z'),
  inviteCode: 'Abcdefg2',
  ownerId: 'a',
  isOpen: true,
  memberCount: 2,
  starOn: false,
  ornamentCount: 3,
  createdAt: new Date('2099-12-01T00:00:00Z'),
};

describe('tree.response', () => {
  it('트리 홈에 별과 멤버별 완주 정보를 담는다', () => {
    const detail: TreeDetail = {
      tree,
      members: [member('a', true), member('b', false)],
      me: member('a', true),
    };
    const res = toTreeDetail(detail);
    expect(res.starOn).toBe(false);
    expect(res.members.map((m) => m.progress.finished)).toEqual([true, false]);
    expect(res.me.progress).toEqual(detail.me.progress);
  });

  it('초대 미리보기는 OG 이미지용 개수만 내보낸다 (초대코드·멤버·id 없음)', () => {
    const res = toInvitePreview({
      tree: { ...tree, starOn: true },
      joined: false,
    });
    expect(res.ornamentCount).toBe(3);
    expect(res.starOn).toBe(true);
    expect(res).not.toHaveProperty('inviteCode');
    expect(res).not.toHaveProperty('members');
    expect(res).not.toHaveProperty('id');
  });
});
