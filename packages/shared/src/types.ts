import type { z } from 'zod';
import type {
  createQuestInput,
  updateQuestInput,
  listQuestsInput,
  createSeasonInput,
  updateSeasonTargetInput,
  updateSettingsInput,
} from './schemas';
import type { QuestRank, QuestStatus, SeasonStatus } from './constants';

export type CreateQuestInput = z.infer<typeof createQuestInput>;
export type UpdateQuestInput = z.infer<typeof updateQuestInput>;
export type ListQuestsInput = z.infer<typeof listQuestsInput>;
export type CreateSeasonInput = z.infer<typeof createSeasonInput>;
export type UpdateSeasonTargetInput = z.infer<typeof updateSeasonTargetInput>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsInput>;

export interface Quest {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  rank: QuestRank;
  xpReward: number;
  status: QuestStatus;
  dueDate: string | null;
  isRestQuest: boolean;
  completedAt: string | null;
  seasonId: string | null;
  createdAt: string;
}

export interface Season {
  id: string;
  userId: string;
  number: number;
  xpTarget: number;
  xpEarned: number;
  status: SeasonStatus;
  startedAt: string;
  endedAt: string | null;
}

export interface Badge {
  id: string;
  userId: string;
  seasonId: string;
  type: string;
  earnedAt: string;
}

export interface UserSettings {
  userId: string;
  soundEnabled: boolean;
  animationsEnabled: boolean;
  wellnessEnabled: boolean;
  defaultXpTarget: number;
  timezone: string;
}

export interface PlayerProfile {
  id: string;
  email: string;
  displayName: string | null;
  lifetimeXp: number;
  level: number;
  createdAt: string;
}

export interface QuestCompleteResult {
  quest: Quest;
  xpGained: number;
  newLevel: number;
  leveledUp: boolean;
  seasonCompleted: boolean;
  badgeEarned: boolean;
}

export interface PlayerStats {
  totalQuestsCompleted: number;
  totalSeasons: number;
  currentStreak: number;
  badgesCount: number;
  xpToNextLevel: number;
  xpProgress: number;
}
