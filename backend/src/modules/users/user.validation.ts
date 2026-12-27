import { z } from "zod";
export const updateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    bio: z.string().max(500).nullable().optional(),
    avatarUrl: z.string().url().nullable().optional(),
  }),
  params: z.object({}),
  query: z.object({}),
});
export const avatarSchema = z.object({
  body: z.object({ avatarUrl: z.string().url().nullable() }),
  params: z.object({}),
  query: z.object({}),
});
export const idSchema = z.object({
  body: z.object({}),
  params: z.object({ userId: z.string().uuid() }),
  query: z.object({}),
});
