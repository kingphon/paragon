import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  pgEnum,
} from 'drizzle-orm/pg-core';

export const questRankEnum = pgEnum('quest_rank', [
  'F',
  'D',
  'C',
  'B',
  'A',
  'S',
]);
export const questStatusEnum = pgEnum('quest_status', [
  'active',
  'completed',
  'archived',
]);
export const seasonStatusEnum = pgEnum('season_status', [
  'active',
  'completed',
]);

export const users = pgTable('users', {
  id: uuid('id').primaryKey(), // matches auth.users.id
  email: text('email').notNull().unique(),
  displayName: text('display_name'),
  lifetimeXp: integer('lifetime_xp').default(0).notNull(),
  level: integer('level').default(1).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const seasons = pgTable('seasons', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  number: integer('number').notNull(),
  xpTarget: integer('xp_target').notNull(),
  xpEarned: integer('xp_earned').default(0).notNull(),
  status: seasonStatusEnum('status').default('active').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
  endedAt: timestamp('ended_at', { withTimezone: true }),
});

export const quests = pgTable('quests', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description'),
  rank: questRankEnum('rank').default('F').notNull(),
  xpReward: integer('xp_reward').default(10).notNull(),
  status: questStatusEnum('status').default('active').notNull(),
  dueDate: timestamp('due_date', { withTimezone: true }),
  isRestQuest: boolean('is_rest_quest').default(false).notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  seasonId: uuid('season_id').references(() => seasons.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const badges = pgTable('badges', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  seasonId: uuid('season_id')
    .notNull()
    .references(() => seasons.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  earnedAt: timestamp('earned_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const userSettings = pgTable('user_settings', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  soundEnabled: boolean('sound_enabled').default(true).notNull(),
  animationsEnabled: boolean('animations_enabled').default(true).notNull(),
  wellnessEnabled: boolean('wellness_enabled').default(false).notNull(),
  defaultXpTarget: integer('default_xp_target').default(500).notNull(),
  timezone: text('timezone').default('UTC').notNull(),
});
