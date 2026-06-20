import { z } from 'zod';

export const paginationInputSchema = z
  .object({
    limit: z.number().int().min(1).max(100).default(50),
    offset: z.number().int().min(0).default(0)
  })
  .optional();

export const paginationFields = (input?: { limit?: number; offset?: number } | null) => ({
  limit: input?.limit ?? 50,
  offset: input?.offset ?? 0
});
