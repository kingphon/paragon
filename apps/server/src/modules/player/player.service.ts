import { eq, count, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { users, quests, seasons, badges } from '../../db/schema';
import { xpProgress } from '../../lib/xp';
import type { Context } from '../../trpc/context';

type DB = Context['db'];

export async function getProfile(db: DB, userId: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId));

  if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    lifetimeXp: user.lifetimeXp,
    level: user.level,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function getStats(db: DB, userId: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId));

  if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

  const [questsResult] = await db
    .select({ count: count() })
    .from(quests)
    .where(and(eq(quests.userId, userId), eq(quests.status, 'completed')));

  const [seasonsResult] = await db
    .select({ count: count() })
    .from(seasons)
    .where(and(eq(seasons.userId, userId), eq(seasons.status, 'completed')));

  const [badgesResult] = await db
    .select({ count: count() })
    .from(badges)
    .where(eq(badges.userId, userId));

  // Calculate streak: consecutive completed seasons (most recent first)
  const recentSeasons = await db
    .select({ status: seasons.status })
    .from(seasons)
    .where(eq(seasons.userId, userId))
    .orderBy(seasons.number);

  // Count consecutive completed seasons, skipping the current active one
  let currentStreak = 0;
  for (let i = recentSeasons.length - 1; i >= 0; i--) {
    if (recentSeasons[i].status === 'active') continue;
    if (recentSeasons[i].status === 'completed') {
      currentStreak++;
    } else {
      break;
    }
  }

  const progress = xpProgress(user.lifetimeXp, user.level);

  return {
    totalQuestsCompleted: questsResult.count,
    totalSeasons: seasonsResult.count,
    currentStreak,
    badgesCount: badgesResult.count,
    xpToNextLevel: progress.required - progress.current,
    xpProgress: progress.percentage,
  };
}
