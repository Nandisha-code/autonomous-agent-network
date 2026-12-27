import { z } from 'zod';
const query = z.object({
  capabilities: z.string().optional(),
  permissions: z.string().optional(),
  search: z.string().max(200).optional(),
  taskId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});
const body = z.object({
  capabilities: z.array(z.string().trim().min(1)).max(100).optional(),
  permissions: z.array(z.string().trim().min(1)).max(100).optional(),
  search: z.string().max(200).optional(),
  taskId: z.string().uuid().optional(),
  limit: z.number().int().min(1).max(100).optional(),
});
const id = z.object({ agentId: z.string().uuid() });
export const searchSchema = z.object({
  body: z.object({}),
  params: z.object({}),
  query,
});
export const matchSchema = z.object({
  body,
  params: z.object({}),
  query: z.object({}),
});
export const recommendedSchema = z.object({
  body: z.object({}),
  params: z.object({}),
  query,
});
export const similarSchema = z.object({
  body: z.object({}),
  params: id,
  query: z.object({
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
});
export const refreshSchema = z.object({
  body,
  params: z.object({}),
  query: z.object({}),
});
