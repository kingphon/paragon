import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { QUEST_RANKS, QUEST_XP, type QuestRank } from 'shared';
import { trpc } from '@/lib/trpc';

export function QuestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: quest, isLoading } = trpc.quest.getById.useQuery(
    { id: id! },
    { enabled: !!id },
  );

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [rank, setRank] = useState<QuestRank>('C');
  const [isRestQuest, setIsRestQuest] = useState(false);
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    if (quest) {
      setTitle(quest.title);
      setDescription(quest.description ?? '');
      setRank(quest.rank as QuestRank);
      setIsRestQuest(quest.isRestQuest);
      setDueDate(quest.dueDate ? quest.dueDate.toString().slice(0, 10) : '');
    }
  }, [quest]);

  const utils = trpc.useUtils();
  const updateMutation = trpc.quest.update.useMutation({
    onSuccess: () => {
      toast.success('Quest updated!');
      utils.quest.list.invalidate();
      navigate('/quests');
    },
    onError: () => toast.error('Failed to update quest'),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    updateMutation.mutate({
      id,
      title,
      description: description || undefined,
      rank,
      isRestQuest,
      dueDate: dueDate ? new Date(dueDate).toISOString() : null,
    });
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (!quest) {
    return (
      <div className="py-12 text-center">
        <p className="text-rpg-parchment/40">Quest not found.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate('/quests')}>
          Back to Quests
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg">
      <h2 className="mb-4 font-heading text-2xl text-rpg-gold">Edit Quest</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="quest-title">Title</Label>
          <Input
            id="quest-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="quest-desc">Description</Label>
          <Textarea
            id="quest-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label>Rank</Label>
          <Select value={rank} onValueChange={(v) => setRank(v as QuestRank)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {QUEST_RANKS.map((r) => (
                <SelectItem key={r} value={r}>
                  {r} - {QUEST_XP[r]} XP
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="quest-due">Due Date</Label>
          <Input
            id="quest-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="rest-quest">Rest Quest</Label>
          <Switch
            id="rest-quest"
            checked={isRestQuest}
            onCheckedChange={setIsRestQuest}
          />
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => navigate('/quests')}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="flex-1"
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}
