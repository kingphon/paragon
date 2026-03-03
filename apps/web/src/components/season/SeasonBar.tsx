import { Progress } from '@/components/ui/progress';
import { trpc } from '@/lib/trpc';

export function SeasonBar() {
  const { data: season } = trpc.season.getCurrent.useQuery();

  if (!season) return null;

  const percentage = season.xpTarget > 0
    ? Math.min(100, (season.xpEarned / season.xpTarget) * 100)
    : 0;

  return (
    <div className="border-b border-rpg-border/20 bg-rpg-dark px-4 py-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-heading text-rpg-gold">
          Season {season.number}
        </span>
        <span className="text-rpg-parchment/60">
          {season.xpEarned} / {season.xpTarget} XP
        </span>
      </div>
      <Progress value={percentage} className="mt-1 h-1.5" />
    </div>
  );
}
