import { router, protectedProcedure } from '../../trpc/trpc';
import { updateSettingsInput } from 'shared';
import * as service from './settings.service';

export const settingsRouter = router({
  get: protectedProcedure.query(({ ctx }) => {
    return service.getSettings(ctx.db, ctx.user.id);
  }),

  update: protectedProcedure.input(updateSettingsInput).mutation(({ ctx, input }) => {
    return service.updateSettings(ctx.db, ctx.user.id, input);
  }),
});
