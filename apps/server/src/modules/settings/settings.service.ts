import { eq } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { userSettings } from '../../db/schema';
import type { Context } from '../../trpc/context';
import type { UpdateSettingsInput } from 'shared';

type DB = Context['db'];

export async function getSettings(db: DB, userId: string) {
  const [settings] = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId));

  if (!settings) {
    throw new TRPCError({ code: 'NOT_FOUND', message: 'Settings not found' });
  }

  return settings;
}

export async function updateSettings(
  db: DB,
  userId: string,
  input: UpdateSettingsInput,
) {
  const updates: Record<string, unknown> = {};
  if (input.soundEnabled !== undefined) updates.soundEnabled = input.soundEnabled;
  if (input.animationsEnabled !== undefined)
    updates.animationsEnabled = input.animationsEnabled;
  if (input.wellnessEnabled !== undefined)
    updates.wellnessEnabled = input.wellnessEnabled;
  if (input.defaultXpTarget !== undefined)
    updates.defaultXpTarget = input.defaultXpTarget;
  if (input.timezone !== undefined) updates.timezone = input.timezone;

  if (Object.keys(updates).length === 0) {
    return getSettings(db, userId);
  }

  const [settings] = await db
    .update(userSettings)
    .set(updates)
    .where(eq(userSettings.userId, userId))
    .returning();

  if (!settings) {
    throw new TRPCError({ code: 'NOT_FOUND', message: 'Settings not found' });
  }

  return settings;
}
