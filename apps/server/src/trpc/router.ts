import { router } from './trpc';
import { questsRouter } from '../modules/quests/quests.router';
import { seasonsRouter } from '../modules/seasons/seasons.router';
import { playerRouter } from '../modules/player/player.router';
import { badgesRouter } from '../modules/badges/badges.router';
import { settingsRouter } from '../modules/settings/settings.router';

export const appRouter = router({
  quest: questsRouter,
  season: seasonsRouter,
  player: playerRouter,
  badge: badgesRouter,
  settings: settingsRouter,
});

export type AppRouter = typeof appRouter;
