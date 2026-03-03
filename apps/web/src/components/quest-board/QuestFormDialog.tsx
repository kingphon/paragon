import { useState } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
import { QUEST_RANKS, QUEST_XP, type QuestRank } from 'shared';
import { trpc } from '@/lib/trpc';

export function QuestFormDialog({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [rank, setRank] = useState<QuestRank>('C');
  const [isRestQuest, setIsRestQuest] = useState(false);

  const utils = trpc.useUtils();
  const createMutation = trpc.quest.create.useMutation({
    onSuccess: () => {
      toast.success('Quest created!');
      utils.quest.list.invalidate();
      setOpen(false);
      resetForm();
    },
    onError: () => toast.error('Failed to create quest'),
  });

  function resetForm() {
    setTitle('');
    setDescription('');
    setRank('C');
    setIsRestQuest(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    createMutation.mutate({
      title,
      description: description || undefined,
      rank,
      isRestQuest,
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="border-rpg-border/30">
        <DialogHeader>
          <DialogTitle className="font-heading text-rpg-gold">
            New Quest
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="quest-title">Title</Label>
            <Input
              id="quest-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter quest title..."
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="quest-desc">Description (optional)</Label>
            <Textarea
              id="quest-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Quest details..."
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

          <div className="flex items-center justify-between">
            <Label htmlFor="rest-quest">Rest Quest</Label>
            <Switch
              id="rest-quest"
              checked={isRestQuest}
              onCheckedChange={setIsRestQuest}
            />
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? 'Creating...' : 'Create Quest'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
