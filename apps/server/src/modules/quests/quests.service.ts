import { eq, and, sql, desc } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { quests, seasons, users, badges } from '../../db/schema';
import { QUEST_XP, type QuestRank } from 'shared';
import { calculateLevel } from '../../lib/xp';
import type { Context } from '../../trpc/context';
import type {
  CreateQuestInput,
  UpdateQuestInput,
  ListQuestsInput,
} from 'shared';

type DB = Context['db'];

export async function listQuests(db: DB, userId: string, input: ListQuestsInput) {
  const conditions = [eq(quests.userId, userId)];
  if (input.status) conditions.push(eq(quests.status, input.status));
  if (input.seasonId) conditions.push(eq(quests.seasonId, input.seasonId));

  return db
    .select()
    .from(quests)
    .where(and(...conditions))
    .orderBy(desc(quests.createdAt))
    .limit(input.limit)
    .offset(input.offset);
}

export async function getQuestById(db: DB, userId: string, questId: string) {
  const [quest] = await db
    .select()
    .from(quests)
    .where(and(eq(quests.id, questId), eq(quests.userId, userId)));

  if (!quest) throw new TRPCError({ code: 'NOT_FOUND', message: 'Quest not found' });
  return quest;
}

export async function createQuest(db: DB, userId: string, input: CreateQuestInput) {
  const xpReward = QUEST_XP[input.rank as QuestRank];
  const [quest] = await db
    .insert(quests)
    .values({
      userId,
      title: input.title,
      description: input.description ?? null,
      rank: input.rank as QuestRank,
      xpReward,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      isRestQuest: input.isRestQuest,
      seasonId: input.seasonId ?? null,
    })
    .returning();
  return quest;
}

export async function updateQuest(db: DB, userId: string, input: UpdateQuestInput) {
  // Verify ownership
  await getQuestById(db, userId, input.id);

  const updates: Record<string, unknown> = {};
  if (input.title !== undefined) updates.title = input.title;
  if (input.description !== undefined) updates.description = input.description;
  if (input.rank !== undefined) {
    updates.rank = input.rank;
    updates.xpReward = QUEST_XP[input.rank as QuestRank];
  }
  if (input.dueDate !== undefined)
    updates.dueDate = input.dueDate ? new Date(input.dueDate) : null;
  if (input.isRestQuest !== undefined) updates.isRestQuest = input.isRestQuest;

  if (Object.keys(updates).length === 0) {
    return getQuestById(db, userId, input.id);
  }

  const [quest] = await db
    .update(quests)
    .set(updates)
    .where(and(eq(quests.id, input.id), eq(quests.userId, userId)))
    .returning();
  return quest;
}

export async function completeQuest(db: DB, userId: string, questId: string) {
  const quest = await getQuestById(db, userId, questId);

  if (quest.status !== 'active') {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Quest is not active' });
  }

  // Use transaction for XP cascade
  const result = await db.transaction(async (tx) => {
    // 1. Mark quest completed
    const [completedQuest] = await tx
      .update(quests)
      .set({ status: 'completed', completedAt: new Date() })
      .where(eq(quests.id, questId))
      .returning();

    const xpGained = completedQuest.xpReward;
    let seasonCompleted = false;
    let badgeEarned = false;

    // 2. Update season XP if quest belongs to a season
    if (completedQuest.seasonId) {
      const [updatedSeason] = await tx
        .update(seasons)
        .set({ xpEarned: sql`${seasons.xpEarned} + ${xpGained}` })
        .where(eq(seasons.id, completedQuest.seasonId))
        .returning();

      // 3. Check if season target met → auto-complete + badge
      if (updatedSeason && updatedSeason.xpEarned >= updatedSeason.xpTarget && updatedSeason.status === 'active') {
        await tx
          .update(seasons)
          .set({ status: 'completed', endedAt: new Date() })
          .where(eq(seasons.id, updatedSeason.id));

        await tx.insert(badges).values({
          userId,
          seasonId: updatedSeason.id,
          type: 'season_complete',
        });

        seasonCompleted = true;
        badgeEarned = true;
      }
    }

    // 4. Update user lifetime XP + recalculate level
    const [updatedUser] = await tx
      .update(users)
      .set({
        lifetimeXp: sql`${users.lifetimeXp} + ${xpGained}`,
      })
      .where(eq(users.id, userId))
      .returning();

    const newLevel = calculateLevel(updatedUser.lifetimeXp);
    const leveledUp = newLevel > updatedUser.level;

    if (leveledUp) {
      await tx.update(users).set({ level: newLevel }).where(eq(users.id, userId));
    }

    return {
      quest: completedQuest,
      xpGained,
      newLevel: leveledUp ? newLevel : updatedUser.level,
      leveledUp,
      seasonCompleted,
      badgeEarned,
    };
  });

  return result;
}

export async function archiveQuest(db: DB, userId: string, questId: string) {
  const quest = await getQuestById(db, userId, questId);
  if (quest.status === 'archived') {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Quest already archived' });
  }

  const [archived] = await db
    .update(quests)
    .set({ status: 'archived' })
    .where(and(eq(quests.id, questId), eq(quests.userId, userId)))
    .returning();
  return archived;
}

export async function deleteQuest(db: DB, userId: string, questId: string) {
  await getQuestById(db, userId, questId);

  await db
    .delete(quests)
    .where(and(eq(quests.id, questId), eq(quests.userId, userId)));

  return { success: true };
}
