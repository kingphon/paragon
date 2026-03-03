import { z } from 'zod';
import { QUEST_RANKS, QUEST_STATUSES } from './constants';

export const createQuestInput = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  rank: z.enum(QUEST_RANKS).default('C'),
  dueDate: z.string().datetime().optional(),
  isRestQuest: z.boolean().default(false),
  seasonId: z.string().uuid().optional(),
});

export const updateQuestInput = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  rank: z.enum(QUEST_RANKS).optional(),
  dueDate: z.string().datetime().nullable().optional(),
  isRestQuest: z.boolean().optional(),
});

export const completeQuestInput = z.object({ id: z.string().uuid() });
export const archiveQuestInput = z.object({ id: z.string().uuid() });
export const deleteQuestInput = z.object({ id: z.string().uuid() });

export const listQuestsInput = z.object({
  status: z.enum(QUEST_STATUSES).optional(),
  seasonId: z.string().uuid().optional(),
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),
});

export const createSeasonInput = z.object({
  xpTarget: z.number().int().min(10).max(100000),
});

export const updateSeasonTargetInput = z.object({
  id: z.string().uuid(),
  xpTarget: z.number().int().min(10).max(100000),
});

export const updateSettingsInput = z.object({
  soundEnabled: z.boolean().optional(),
  animationsEnabled: z.boolean().optional(),
  wellnessEnabled: z.boolean().optional(),
  defaultXpTarget: z.number().int().min(10).max(100000).optional(),
  timezone: z.string().max(50).optional(),
});

export const paginationInput = z.object({
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});
