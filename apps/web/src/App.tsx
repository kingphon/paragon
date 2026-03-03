import { QUEST_RANKS, QUEST_XP, RANK_COLORS } from 'shared';

export default function App() {
  return (
    <div className="min-h-screen bg-rpg-bg text-rpg-parchment flex flex-col items-center justify-center p-8">
      <h1 className="font-heading text-5xl text-rpg-gold mb-4">QuestLog</h1>
      <p className="font-body text-lg text-rpg-parchment/70 mb-8">
        Your RPG Task Manager
      </p>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {QUEST_RANKS.map((rank) => (
          <div
            key={rank}
            className="flex flex-col items-center gap-1 rounded-lg border border-rpg-border/30 bg-rpg-dark/50 px-4 py-3"
          >
            <span
              className="font-heading text-2xl font-bold"
              style={{ color: RANK_COLORS[rank] }}
            >
              {rank}
            </span>
            <span className="font-body text-sm text-rpg-parchment/50">
              {QUEST_XP[rank]} XP
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
