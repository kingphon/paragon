import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

interface SeasonCardProps {
  number: number;
  xpEarned: number;
  xpTarget: number;
  status: string;
  startedAt: string;
  endedAt: string | null;
}

export function SeasonCard({
  number,
  xpEarned,
  xpTarget,
  status,
  startedAt,
  endedAt,
}: SeasonCardProps) {
  const percentage = xpTarget > 0 ? Math.min(100, (xpEarned / xpTarget) * 100) : 0;
  const targetMet = xpEarned >= xpTarget;

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <Card className="border-rpg-border/20 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-heading text-lg text-rpg-gold">
            Season {number}
          </span>
          {targetMet && (
            <Badge variant="outline" className="border-rpg-gold/40 text-rpg-gold text-xs">
              Target Met
            </Badge>
          )}
        </div>
        <Badge
          variant="outline"
          className={status === 'active'
            ? 'border-green-400/40 text-green-400'
            : 'border-rpg-parchment/30 text-rpg-parchment/50'
          }
        >
          {status}
        </Badge>
      </div>

      <div className="mt-3">
        <div className="flex justify-between text-xs text-rpg-parchment/60">
          <span>{xpEarned} / {xpTarget} XP</span>
          <span>{Math.round(percentage)}%</span>
        </div>
        <Progress value={percentage} className="mt-1 h-2" />
      </div>

      <div className="mt-2 text-xs text-rpg-parchment/40">
        {formatDate(startedAt)}
        {endedAt && ` — ${formatDate(endedAt)}`}
      </div>
    </Card>
  );
}
