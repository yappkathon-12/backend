import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import {
  type Profile,
  ProfileRepository,
} from '../../../../../core/domain/user/repository/profile.repository.js';
import type { Database } from '../../../support/database.js';
import { profiles } from '../entity/profile.entity.js';

@Injectable()
export class DrizzleProfileRepository extends ProfileRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {
    super();
  }

  async findById(id: string): Promise<Profile | null> {
    const [row] = await this.db
      .select()
      .from(profiles)
      .where(eq(profiles.id, id))
      .limit(1);
    return row ?? null;
  }

  async upsert(id: string, nickname: string): Promise<Profile> {
    const [row] = await this.db
      .insert(profiles)
      .values({ id, nickname })
      .onConflictDoUpdate({ target: profiles.id, set: { nickname } })
      .returning();
    return row;
  }
}
