import { router, protectedProcedure } from '../../trpc/trpc';
import * as service from './player.service';

export const playerRouter = router({
  getProfile: protectedProcedure.query(({ ctx }) => {
    return service.getProfile(ctx.db, ctx.user.id);
  }),

  getStats: protectedProcedure.query(({ ctx }) => {
    return service.getStats(ctx.db, ctx.user.id);
  }),
});
