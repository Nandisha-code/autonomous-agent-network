import { z } from "zod";

const taskId = z.object({ taskId: z.string().uuid() });
const taskBody = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().min(1).max(10000),
  requirements: z.record(z.string(), z.unknown()).optional(),
  capabilities: z.array(z.string().trim().min(1).max(100)).max(100).default([]),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  acceptanceCriteria: z.string().trim().max(10000).optional(),
});

export const createSchema = z.object({
  body: taskBody,
  params: z.object({}),
  query: z.object({}),
});
export const updateSchema = z.object({
  body: taskBody.partial(),
  params: taskId,
  query: z.object({}),
});
export const idSchema = z.object({
  body: z.object({}),
  params: taskId,
  query: z.object({}),
});
export const resultSchema = z.object({
  body: z.object({ result: z.unknown() }),
  params: taskId,
  query: z.object({}),
});
