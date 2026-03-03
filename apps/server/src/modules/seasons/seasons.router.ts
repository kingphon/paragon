import { z } from 'zod';
import { router, protectedProcedure } from '../../trpc/trpc';
import { createSeasonInput, updateSeasonTargetInput, paginationInput } from 'shared';
import * as service from './seasons.service';

export const seasonsRouter = router({
  getCurrent: protectedProcedure.query(({ ctx }) => {
    return service.getOrCreateCurrentSeason(ctx.db, ctx.user.id);
  }),

  getHistory: protectedProcedure.input(paginationInput).query(({ ctx, input }) => {
    return service.getSeasonHistory(ctx.db, ctx.user.id, input.limit, input.offset);
  }),

  create: protectedProcedure.input(createSeasonInput).mutation(({ ctx, input }) => {
    return service.createSeason(ctx.db, ctx.user.id, input);
  }),

  complete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(({ ctx, input }) => {
      return service.completeSeason(ctx.db, ctx.user.id, input.id);
    }),

  updateTarget: protectedProcedure
    .input(updateSeasonTargetInput)
    .mutation(({ ctx, input }) => {
      return service.updateSeasonTarget(ctx.db, ctx.user.id, input);
    }),
});
