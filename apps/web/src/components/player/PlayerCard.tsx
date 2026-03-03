import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { LevelProgress } from './LevelProgress';
import { StreakDisplay } from './StreakDisplay';
import { BadgeGrid } from './BadgeGrid';
import { trpc } from '@/lib/trpc';

export function PlayerCard() {
  const { data: profile, isLoading: profileLoading } = trpc.player.getProfile.useQuery();
  const { data: stats, isLoading: statsLoading } = trpc.player.getStats.useQuery();

  if (profileLoading || statsLoading) {
    return (
      <Card className="border-rpg-border/20 p-6 space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-60" />
        <Skeleton className="h-2 w-full" />
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      </Card>
    );
  }

  if (!profile || !stats) return null;

  return (
    <div className="space-y-6">
      <Card className="border-rpg-border/20 p-6">
        <div className="mb-4">
          <h2 className="font-heading text-2xl text-rpg-gold">
            {profile.displayName || 'Adventurer'}
          </h2>
          <p className="text-sm text-rpg-parchment/50">{profile.email}</p>
        </div>

        <LevelProgress
          level={profile.level}
          xpProgress={stats.xpProgress}
          xpToNextLevel={stats.xpToNextLevel}
        />

        <p className="mt-2 text-xs text-rpg-parchment/40">
          {profile.lifetimeXp.toLocaleString()} lifetime XP
        </p>
      </Card>

      <Card className="border-rpg-border/20 p-6">
        <h3 className="mb-3 font-heading text-lg text-rpg-gold">Stats</h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatItem label="Quests" value={stats.totalQuestsCompleted} />
          <StatItem label="Seasons" value={stats.totalSeasons} />
          <StatItem label="Badges" value={stats.badgesCount} />
          <div>
            <StreakDisplay currentStreak={stats.currentStreak} />
          </div>
        </div>
      </Card>

      <Card className="border-rpg-border/20 p-6">
        <h3 className="mb-3 font-heading text-lg text-rpg-gold">Badges</h3>
        <BadgeGrid />
      </Card>
    </div>
  );
}

function StatItem({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="font-heading text-2xl text-rpg-gold">{value}</p>
      <p className="text-xs text-rpg-parchment/50">{label}</p>
    </div>
  );
}
