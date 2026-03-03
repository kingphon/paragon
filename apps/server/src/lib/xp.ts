import { XP_BASE, XP_EXPONENT } from 'shared';

export function calculateLevel(totalXp: number): number {
  if (totalXp <= 0) return 1;
  return Math.max(1, Math.floor(Math.pow(totalXp / XP_BASE, 1 / XP_EXPONENT)));
}

export function xpForNextLevel(currentLevel: number): number {
  return Math.ceil(XP_BASE * Math.pow(currentLevel + 1, XP_EXPONENT));
}

export function xpProgress(totalXp: number, currentLevel: number) {
  const currentLevelXp =
    currentLevel <= 1
      ? 0
      : Math.ceil(XP_BASE * Math.pow(currentLevel, XP_EXPONENT));
  const nextLevelXp = xpForNextLevel(currentLevel);
  const current = Math.max(0, totalXp - currentLevelXp);
  const required = nextLevelXp - currentLevelXp;
  return {
    current,
    required,
    percentage: required > 0 ? Math.min(100, (current / required) * 100) : 0,
  };
}
