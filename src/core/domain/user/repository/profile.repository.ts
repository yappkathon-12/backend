export interface Profile {
  id: string;
  nickname: string;
  createdAt: Date;
}

/** DI 토큰 겸 인터페이스 (구현: infrastructure/persistence/domain/user) */
export abstract class ProfileRepository {
  abstract findById(id: string): Promise<Profile | null>;
  /** 없으면 만들고, 있으면 닉네임을 바꾼다 (본인 행만) */
  abstract upsert(id: string, nickname: string): Promise<Profile>;
}
