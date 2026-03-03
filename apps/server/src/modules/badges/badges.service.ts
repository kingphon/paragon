import { eq, desc } from 'drizzle-orm';
import { badges } from '../../db/schema';
import type { Context } from '../../trpc/context';

type DB = Context['db'];

export async function listBadges(db: DB, userId: string) {
  return db
    .select()
    .from(badges)
    .where(eq(badges.userId, userId))
    .orderBy(desc(badges.earnedAt));
}
