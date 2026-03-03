import { motion } from 'motion/react';
import { Progress } from '@/components/ui/progress';
import { trpc } from '@/lib/trpc';
import { useAnimationSettings } from '@/hooks/useAnimationSettings';

export function SeasonBar() {
  const { data: season } = trpc.season.getCurrent.useQuery();
  const { animationsEnabled } = useAnimationSettings();

  if (!season) return null;

  const percentage = season.xpTarget > 0
    ? Math.min(100, (season.xpEarned / season.xpTarget) * 100)
    : 0;

  return (
    <motion.div
      initial={animationsEnabled ? { opacity: 0, y: -10 } : false}
      animate={{ opacity: 1, y: 0 }}
      className="border-b border-rpg-border/20 bg-rpg-dark px-4 py-2"
    >
      <div className="flex items-center justify-between text-xs">
        <span className="font-heading text-rpg-gold">
          Season {season.number}
        </span>
        <span className="text-rpg-parchment/60">
          {season.xpEarned} / {season.xpTarget} XP
        </span>
      </div>
      <div className="relative mt-1">
        <Progress value={percentage} className="h-1.5" />
        {percentage >= 100 && (
          <div className="absolute inset-0 h-1.5 rounded-full bg-rpg-gold/20 animate-pulse" />
        )}
      </div>
    </motion.div>
  );
}
