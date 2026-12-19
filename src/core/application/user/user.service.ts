import { Injectable } from '@nestjs/common';
import { ProfileRequiredError } from '../../domain/user/error/user.error.js';
import {
  type Profile,
  ProfileRepository,
} from '../../domain/user/repository/profile.repository.js';

@Injectable()
export class UserService {
  constructor(private readonly profiles: ProfileRepository) {}

  getProfile(userId: string): Promise<Profile | null> {
    return this.profiles.findById(userId);
  }

  /** 닉네임이 있어야 트리를 만들거나 참여할 수 있다 */
  async requireProfile(userId: string): Promise<Profile> {
    const profile = await this.profiles.findById(userId);
    if (!profile) throw new ProfileRequiredError();
    return profile;
  }

  /** 익명 가입 트리거가 프로필을 못 만든 경우의 생성 + 본인 닉네임 수정 */
  upsertProfile(userId: string, nickname: string): Promise<Profile> {
    return this.profiles.upsert(userId, nickname);
  }
}
