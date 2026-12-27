import { z } from "zod";
const task = z.object({ taskId: z.string().uuid() });
const body = z.object({
  plan: z.unknown().optional(),
  assignmentIds: z.array(z.string().uuid()).optional(),
  output: z.unknown().optional(),
});
export const taskSchema = z.object({
  body: z.object({}),
  params: task,
  query: z.object({}),
});
export const bodySchema = z.object({ body, params: task, query: z.object({}) });
