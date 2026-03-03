import { eq, and, desc } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { seasons, badges, userSettings } from '../../db/schema';
import { DEFAULT_XP_TARGET } from 'shared';
import type { Context } from '../../trpc/context';
import type { CreateSeasonInput, UpdateSeasonTargetInput } from 'shared';

type DB = Context['db'];

function getWeekBounds(timezone: string): { start: Date; end: Date } {
  const now = new Date();

  // Get the current date components in the user's timezone
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  });
  const parts = formatter.formatToParts(now);
  const getPart = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? '';

  const year = parseInt(getPart('year'));
  const month = parseInt(getPart('month')) - 1;
  const day = parseInt(getPart('day'));
  const weekday = getPart('weekday');

  const dayOffsets: Record<string, number> = {
    Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6,
  };
  const offset = dayOffsets[weekday] ?? 0;

  // Construct Monday 00:00:00 as an ISO string in the user's timezone
  // by computing the UTC equivalent
  const mondayLocal = new Date(Date.UTC(year, month, day - offset));

  // Get the UTC offset for that date in the user's timezone
  const tzOffsetMs = getTimezoneOffsetMs(mondayLocal, timezone);

  // Monday 00:00:00 in user's TZ = that time minus the offset
  const start = new Date(mondayLocal.getTime() - tzOffsetMs);

  // Sunday 23:59:59.999
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000 - 1);

  return { start, end };
}

function getTimezoneOffsetMs(date: Date, timezone: string): number {
  // Compare UTC representation with timezone representation
  const utcStr = date.toLocaleString('en-US', { timeZone: 'UTC' });
  const tzStr = date.toLocaleString('en-US', { timeZone: timezone });
  return new Date(tzStr).getTime() - new Date(utcStr).getTime();
}

export async function getCurrentSeason(db: DB, userId: string) {
  const [season] = await db
    .select()
    .from(seasons)
    .where(and(eq(seasons.userId, userId), eq(seasons.status, 'active')))
    .limit(1);

  return season ?? null;
}

export async function getOrCreateCurrentSeason(db: DB, userId: string) {
  const existing = await getCurrentSeason(db, userId);
  if (existing) return existing;

  // Get user timezone for week bounds
  const [settings] = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId));

  const timezone = settings?.timezone ?? 'UTC';
  const xpTarget = settings?.defaultXpTarget ?? DEFAULT_XP_TARGET;
  const { start, end } = getWeekBounds(timezone);

  // Get next season number
  const [lastSeason] = await db
    .select()
    .from(seasons)
    .where(eq(seasons.userId, userId))
    .orderBy(desc(seasons.number))
    .limit(1);

  const nextNumber = (lastSeason?.number ?? 0) + 1;

  const [season] = await db
    .insert(seasons)
    .values({
      userId,
      number: nextNumber,
      xpTarget,
      startedAt: start,
      endedAt: end,
    })
    .returning();

  return season;
}

export async function getSeasonHistory(
  db: DB,
  userId: string,
  limit: number,
  offset: number,
) {
  return db
    .select()
    .from(seasons)
    .where(and(eq(seasons.userId, userId), eq(seasons.status, 'completed')))
    .orderBy(desc(seasons.number))
    .limit(limit)
    .offset(offset);
}

export async function createSeason(db: DB, userId: string, input: CreateSeasonInput) {
  // Check no active season exists
  const active = await getCurrentSeason(db, userId);
  if (active) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'An active season already exists',
    });
  }

  const [settings] = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId));

  const timezone = settings?.timezone ?? 'UTC';
  const { start, end } = getWeekBounds(timezone);

  const [lastSeason] = await db
    .select()
    .from(seasons)
    .where(eq(seasons.userId, userId))
    .orderBy(desc(seasons.number))
    .limit(1);

  const nextNumber = (lastSeason?.number ?? 0) + 1;

  const [season] = await db
    .insert(seasons)
    .values({
      userId,
      number: nextNumber,
      xpTarget: input.xpTarget,
      startedAt: start,
      endedAt: end,
    })
    .returning();

  return season;
}

export async function completeSeason(db: DB, userId: string, seasonId: string) {
  const [season] = await db
    .select()
    .from(seasons)
    .where(and(eq(seasons.id, seasonId), eq(seasons.userId, userId)));

  if (!season) throw new TRPCError({ code: 'NOT_FOUND', message: 'Season not found' });
  if (season.status !== 'active') {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Season is not active' });
  }

  const [completed] = await db
    .update(seasons)
    .set({ status: 'completed', endedAt: new Date() })
    .where(eq(seasons.id, seasonId))
    .returning();

  // Award badge if XP target was met
  if (completed.xpEarned >= completed.xpTarget) {
    await db.insert(badges).values({
      userId,
      seasonId,
      type: 'season_complete',
    });
  }

  return completed;
}

export async function updateSeasonTarget(
  db: DB,
  userId: string,
  input: UpdateSeasonTargetInput,
) {
  const [season] = await db
    .select()
    .from(seasons)
    .where(and(eq(seasons.id, input.id), eq(seasons.userId, userId)));

  if (!season) throw new TRPCError({ code: 'NOT_FOUND', message: 'Season not found' });
  if (season.status !== 'active') {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Can only update active season target' });
  }

  const [updated] = await db
    .update(seasons)
    .set({ xpTarget: input.xpTarget })
    .where(eq(seasons.id, input.id))
    .returning();

  return updated;
}
