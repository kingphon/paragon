import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { QuestCard } from './QuestCard';
import { QuestFormDialog } from './QuestFormDialog';
import { trpc } from '@/lib/trpc';
import { useAnimationSettings } from '@/hooks/useAnimationSettings';
import type { QuestStatus } from 'shared';

const STATUS_TABS: { label: string; value: QuestStatus | undefined }[] = [
  { label: 'Active', value: 'active' },
  { label: 'Completed', value: 'completed' },
  { label: 'Archived', value: 'archived' },
];

export function QuestBoard() {
  const { animationsEnabled } = useAnimationSettings();
  const [statusFilter, setStatusFilter] = useState<QuestStatus | undefined>(
    'active',
  );

  const { data: quests, isLoading } = trpc.quest.list.useQuery({
    status: statusFilter,
    limit: 50,
    offset: 0,
  });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-heading text-2xl text-rpg-gold">Quest Board</h2>
        <QuestFormDialog>
          <Button className="bg-rpg-gold text-rpg-bg hover:bg-rpg-gold/90">
            + New Quest
          </Button>
        </QuestFormDialog>
      </div>

      {/* Status tabs */}
      <div className="mb-4 flex gap-1 rounded-lg bg-rpg-dark p-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.label}
            onClick={() => setStatusFilter(tab.value)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm transition-colors ${
              statusFilter === tab.value
                ? 'bg-rpg-gold/10 text-rpg-gold'
                : 'text-rpg-parchment/50 hover:text-rpg-parchment/70'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Quest list */}
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : quests && quests.length > 0 ? (
        <div className="space-y-2">
          <AnimatePresence mode="popLayout">
            {quests.map((quest) => (
              <motion.div
                key={quest.id}
                layout={animationsEnabled}
                initial={animationsEnabled ? { opacity: 0, x: -20 } : false}
                animate={{ opacity: 1, x: 0 }}
                exit={animationsEnabled ? { opacity: 0, x: 50 } : undefined}
                transition={{ duration: 0.25 }}
              >
                <QuestCard
                  id={quest.id}
                  title={quest.title}
                  rank={quest.rank}
                  xpReward={quest.xpReward}
                  status={quest.status}
                  dueDate={quest.dueDate?.toString() ?? null}
                  isRestQuest={quest.isRestQuest}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="py-12 text-center">
          <p className="text-rpg-parchment/40">
            {statusFilter === 'active'
              ? 'No active quests. Create your first quest!'
              : `No ${statusFilter} quests.`}
          </p>
        </div>
      )}
    </div>
  );
}
