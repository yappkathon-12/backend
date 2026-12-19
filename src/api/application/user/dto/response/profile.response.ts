import type { Profile } from '../../../../../core/domain/user/repository/profile.repository.js';

export interface ProfileResponse {
  id: string;
  nickname: string;
  createdAt: string;
}

export interface MeResponse {
  id: string;
  isAnonymous: boolean;
  /** null 이면 닉네임 입력 화면으로 보낸다 */
  profile: ProfileResponse | null;
}

export function toProfileResponse(profile: Profile): ProfileResponse {
  return {
    id: profile.id,
    nickname: profile.nickname,
    createdAt: profile.createdAt.toISOString(),
  };
}
