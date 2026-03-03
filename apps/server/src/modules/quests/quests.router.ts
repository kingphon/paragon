import { router, protectedProcedure } from '../../trpc/trpc';
import {
  createQuestInput,
  updateQuestInput,
  completeQuestInput,
  archiveQuestInput,
  deleteQuestInput,
  listQuestsInput,
} from 'shared';
import * as service from './quests.service';

export const questsRouter = router({
  list: protectedProcedure.input(listQuestsInput).query(({ ctx, input }) => {
    return service.listQuests(ctx.db, ctx.user.id, input);
  }),

  getById: protectedProcedure
    .input(completeQuestInput) // reuse { id: uuid }
    .query(({ ctx, input }) => {
      return service.getQuestById(ctx.db, ctx.user.id, input.id);
    }),

  create: protectedProcedure.input(createQuestInput).mutation(({ ctx, input }) => {
    return service.createQuest(ctx.db, ctx.user.id, input);
  }),

  update: protectedProcedure.input(updateQuestInput).mutation(({ ctx, input }) => {
    return service.updateQuest(ctx.db, ctx.user.id, input);
  }),

  complete: protectedProcedure.input(completeQuestInput).mutation(({ ctx, input }) => {
    return service.completeQuest(ctx.db, ctx.user.id, input.id);
  }),

  archive: protectedProcedure.input(archiveQuestInput).mutation(({ ctx, input }) => {
    return service.archiveQuest(ctx.db, ctx.user.id, input.id);
  }),

  delete: protectedProcedure.input(deleteQuestInput).mutation(({ ctx, input }) => {
    return service.deleteQuest(ctx.db, ctx.user.id, input.id);
  }),
});
