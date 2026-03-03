import { router, protectedProcedure } from '../../trpc/trpc';
import * as service from './badges.service';

export const badgesRouter = router({
  list: protectedProcedure.query(({ ctx }) => {
    return service.listBadges(ctx.db, ctx.user.id);
  }),
});
