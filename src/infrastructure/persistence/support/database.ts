import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

export type Database = NodePgDatabase;

/** db.transaction 콜백이 받는 트랜잭션 */
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
