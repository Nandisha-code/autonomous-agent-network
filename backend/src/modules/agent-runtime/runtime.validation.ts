import { z } from "zod";
const body = z.object({
  agentId: z.string().uuid(),
  taskId: z.string().uuid().optional(),
  assignmentId: z.string().uuid().optional(),
  prompt: z.string().min(1).max(50000),
  context: z.unknown().optional(),
});
const id = z.object({ executionId: z.string().uuid() });
const agent = z.object({ agentId: z.string().uuid() });
export const executeSchema = z.object({
  body,
  params: z.object({}),
  query: z.object({}),
});
export const executionSchema = z.object({
  body: z.object({}),
  params: id,
  query: z.object({}),
});
export const agentSchema = z.object({
  body: z.object({}),
  params: agent,
  query: z.object({}),
});
