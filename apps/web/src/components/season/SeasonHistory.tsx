import { Skeleton } from '@/components/ui/skeleton';
import { SeasonCard } from './SeasonCard';
import { trpc } from '@/lib/trpc';

export function SeasonHistory() {
  const { data: currentSeason } = trpc.season.getCurrent.useQuery();
  const { data: history, isLoading } = trpc.season.getHistory.useQuery({
    limit: 20,
    offset: 0,
  });

  return (
    <div>
      <h2 className="mb-4 font-heading text-2xl text-rpg-gold">Seasons</h2>

      {/* Current season */}
      {currentSeason && (
        <div className="mb-6">
          <h3 className="mb-2 text-sm font-medium text-rpg-parchment/60">Current</h3>
          <SeasonCard
            number={currentSeason.number}
            xpEarned={currentSeason.xpEarned}
            xpTarget={currentSeason.xpTarget}
            status={currentSeason.status}
            startedAt={currentSeason.startedAt.toString()}
            endedAt={currentSeason.endedAt?.toString() ?? null}
          />
        </div>
      )}

      {/* History */}
      <h3 className="mb-2 text-sm font-medium text-rpg-parchment/60">Past Seasons</h3>
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : history && history.length > 0 ? (
        <div className="space-y-2">
          {history.map((season) => (
            <SeasonCard
              key={season.id}
              number={season.number}
              xpEarned={season.xpEarned}
              xpTarget={season.xpTarget}
              status={season.status}
              startedAt={season.startedAt.toString()}
              endedAt={season.endedAt?.toString() ?? null}
            />
          ))}
        </div>
      ) : (
        <p className="py-8 text-center text-rpg-parchment/40">
          No completed seasons yet.
        </p>
      )}
    </div>
  );
}
