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
      <div className="relative mt-2">
        <Progress value={xpProgress} className="h-2" />
        {xpProgress > 0 && (
          <div
            className="absolute left-0 top-0 h-2 rounded-full"
            style={{
              width: `${xpProgress}%`,
              boxShadow: '0 0 8px rgba(212, 160, 23, 0.4)',
              background: 'rgba(212, 160, 23, 0.05)',
            }}
          />
        )}
      </div>
    </div>
  );
}
