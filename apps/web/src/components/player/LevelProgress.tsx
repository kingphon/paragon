import { Progress } from '@/components/ui/progress';

interface LevelProgressProps {
  level: number;
  xpProgress: number;
  xpToNextLevel: number;
}

export function LevelProgress({ level, xpProgress, xpToNextLevel }: LevelProgressProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="font-heading text-3xl text-rpg-gold">Lv. {level}</span>
        <span className="text-xs text-rpg-parchment/50">
          {xpToNextLevel > 0 ? `${xpToNextLevel} XP to next` : 'Max level'}
        </span>
      </div>
      <Progress value={xpProgress} className="mt-2 h-2" />
    </div>
  );
}
