import { z } from "zod";
const task = z.object({ taskId: z.string().uuid() });
const assignment = z.object({ assignmentId: z.string().uuid() });
const body = z.object({
  output: z.unknown().optional(),
  feedback: z.string().max(10000).optional(),
});
export const taskSchema = z.object({
  body: z.object({}),
  params: task,
  query: z.object({}),
});
export const assignmentSchema = z.object({
  body,
  params: assignment,
  query: z.object({}),
});
