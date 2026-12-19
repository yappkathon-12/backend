export interface RecordContent {
  body: string | null;
  /** record-photos 버킷 경로 */
  photoPath: string | null;
}

export interface RecordEntry extends RecordContent {
  id: string;
  itemId: string;
  treeId: string;
  userId: string;
  nickname: string;
  itemTitle: string;
  itemStartAt: Date;
  /** 트리 위 오너먼트 자리 (1부터) */
  ornamentSlot: number;
  createdAt: Date;
  updatedAt: Date;
}

export abstract class RecordRepository {
  /** 트리거가 오너먼트 자리를 주고 일정을 done 으로 바꾼다. 이미 기록이 있으면 RecordExistsError */
  abstract create(
    input: { itemId: string; treeId: string; userId: string } & RecordContent,
  ): Promise<string>;
  abstract find(id: string): Promise<RecordEntry | null>;
  /** 오너먼트 자리순 */
  abstract listByTree(treeId: string): Promise<RecordEntry[]>;
  abstract update(id: string, content: RecordContent): Promise<void>;
  /** 트리거가 일정을 planned 로 되돌린다. 댓글은 함께 지워진다 */
  abstract delete(id: string): Promise<void>;
}
