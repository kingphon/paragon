import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { trpc } from '@/lib/trpc';

export function BadgeGrid() {
  const { data: badges, isLoading } = trpc.badge.list.useQuery();

  if (isLoading) {
    return (
      <div className="flex gap-2">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-8 w-20" />
        ))}
      </div>
    );
  }

  if (!badges || badges.length === 0) {
    return (
      <p className="text-sm text-rpg-parchment/40">
        No badges earned yet. Complete a season to earn your first!
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {badges.map((badge) => (
        <Badge
          key={badge.id}
          variant="outline"
          className="border-rpg-gold/40 text-rpg-gold"
        >
          S{badge.seasonId ? '✦' : ''} {badge.type.replace('_', ' ')}
        </Badge>
      ))}
    </div>
  );
}
