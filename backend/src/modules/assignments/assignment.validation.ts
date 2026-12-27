import { z } from "zod";
const id = z.object({ assignmentId: z.string().uuid() });
const task = z.object({ taskId: z.string().uuid() });
const body = z.object({
  agentId: z.string().uuid(),
  instructions: z.string().max(10000).optional(),
});
export const createSchema = z.object({
  body,
  params: task,
  query: z.object({}),
});
export const taskSchema = z.object({
  body: z.object({}),
  params: task,
  query: z.object({}),
});
export const idSchema = z.object({
  body: body.partial(),
  params: id,
  query: z.object({}),
});
