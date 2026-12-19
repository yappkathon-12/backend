export interface Comment {
  id: string;
  recordId: string;
  treeId: string;
  userId: string;
  nickname: string;
  body: string;
  createdAt: Date;
}

export abstract class CommentRepository {
  abstract create(input: {
    recordId: string;
    treeId: string;
    userId: string;
    body: string;
  }): Promise<string>;
  abstract find(id: string): Promise<Comment | null>;
  /** 오래된 순 */
  abstract listByRecord(recordId: string): Promise<Comment[]>;
  abstract delete(id: string): Promise<void>;
}
