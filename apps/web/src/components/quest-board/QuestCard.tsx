import { useRef, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { RankBadge } from './RankBadge';
import { trpc } from '@/lib/trpc';
import { useGameEffects } from '@/providers/GameEffectsProvider';
import type { QuestRank, QuestStatus } from 'shared';

interface QuestCardProps {
  id: string;
  title: string;
  rank: QuestRank;
  xpReward: number;
  status: QuestStatus;
  dueDate: string | null;
  isRestQuest: boolean;
}

export function QuestCard({
  id,
  title,
  rank,
  xpReward,
  status,
  dueDate,
  isRestQuest,
}: QuestCardProps) {
  const navigate = useNavigate();
  const utils = trpc.useUtils();
  const { triggerQuestComplete } = useGameEffects();
  const clickPosRef = useRef({ x: 0, y: 0 });

  const completeMutation = trpc.quest.complete.useMutation({
    onSuccess: (data) => {
      triggerQuestComplete(data, clickPosRef.current);
      utils.quest.list.invalidate();
      utils.season.getCurrent.invalidate();
      utils.player.getProfile.invalidate();
      utils.player.getStats.invalidate();
    },
    onError: () => toast.error('Failed to complete quest'),
  });

  const archiveMutation = trpc.quest.archive.useMutation({
    onSuccess: () => {
      toast.success('Quest archived');
      utils.quest.list.invalidate();
    },
  });

  const deleteMutation = trpc.quest.delete.useMutation({
    onSuccess: () => {
      toast.success('Quest deleted');
      utils.quest.list.invalidate();
    },
  });

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.ceil(
      (date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (diffDays < 0) return 'Overdue';
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    return `${diffDays}d`;
  };

  function handleComplete(e: MouseEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    clickPosRef.current = { x: rect.left, y: rect.top };
    completeMutation.mutate({ id });
  }

  return (
    <Card className="flex items-center gap-3 border-rpg-border/20 p-3 transition-colors hover:border-rpg-border/40">
      <RankBadge rank={rank} />

      <div className="flex-1 min-w-0">
        <p className="truncate text-sm font-medium">{title}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{xpReward} XP</span>
          {isRestQuest && <span className="text-green-400">Rest</span>}
          {dueDate && <span>{formatDate(dueDate)}</span>}
        </div>
      </div>

      {status === 'active' && (
        <Button
          size="sm"
          variant="outline"
          onClick={handleComplete}
          disabled={completeMutation.isPending}
          className="shrink-0 border-rpg-gold/30 text-rpg-gold hover:bg-rpg-gold/10"
        >
          {completeMutation.isPending ? '...' : 'Complete'}
        </Button>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            ...
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => navigate(`/quests/${id}`)}>
            Edit
          </DropdownMenuItem>
          {status !== 'archived' && (
            <DropdownMenuItem onClick={() => archiveMutation.mutate({ id })}>
              Archive
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onClick={() => deleteMutation.mutate({ id })}
            className="text-destructive"
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </Card>
  );
}
