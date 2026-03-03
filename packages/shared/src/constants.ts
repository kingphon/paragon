export const QUEST_RANKS = ['F', 'D', 'C', 'B', 'A', 'S'] as const;
export type QuestRank = (typeof QUEST_RANKS)[number];

export const QUEST_XP: Record<QuestRank, number> = {
  F: 10,
  D: 30,
  C: 50,
  B: 80,
  A: 130,
  S: 210,
};

export const QUEST_STATUSES = ['active', 'completed', 'archived'] as const;
export type QuestStatus = (typeof QUEST_STATUSES)[number];

export const SEASON_STATUSES = ['active', 'completed'] as const;
export type SeasonStatus = (typeof SEASON_STATUSES)[number];

export const DEFAULT_XP_TARGET = 500;
export const XP_BASE = 300;
export const XP_EXPONENT = 1.8;

export const RANK_COLORS: Record<QuestRank, string> = {
  F: '#9CA3AF', // gray
  D: '#22C55E', // green
  C: '#3B82F6', // blue
  B: '#A855F7', // purple
  A: '#F97316', // orange
  S: '#D4A017', // gold
};
