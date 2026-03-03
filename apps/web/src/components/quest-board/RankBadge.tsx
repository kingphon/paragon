import { RANK_COLORS, QUEST_XP, type QuestRank } from 'shared';
import { Badge } from '@/components/ui/badge';

export function RankBadge({
  rank,
  showXp = false,
}: {
  rank: QuestRank;
  showXp?: boolean;
}) {
  return (
    <Badge
      variant="outline"
      className="font-heading text-sm font-bold border-current"
      style={{ color: RANK_COLORS[rank] }}
    >
      {rank}
      {showXp && (
        <span className="ml-1 font-body text-xs opacity-70">
          {QUEST_XP[rank]}xp
        </span>
      )}
    </Badge>
  );
}
