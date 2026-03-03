interface StreakDisplayProps {
  currentStreak: number;
}

export function StreakDisplay({ currentStreak }: StreakDisplayProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="font-heading text-2xl text-rpg-gold">{currentStreak}</span>
      <span className="text-sm text-rpg-parchment/60">season streak</span>
    </div>
  );
}
