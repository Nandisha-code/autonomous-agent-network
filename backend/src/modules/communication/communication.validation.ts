import { z } from "zod";
const msg = z.object({
  taskId: z.string().uuid().optional(),
  senderAgentId: z.string().uuid(),
  actorAgentId: z.string().uuid().optional(),
  recipientAgentId: z.string().uuid().optional(),
  content: z.string().min(1).max(50000),
  messageType: z.string().max(40).optional(),
  signature: z.string().min(1).optional(),
});
export const createSchema = z.object({
  body: msg,
  params: z.object({}),
  query: z.object({}),
});
const id = z.object({ messageId: z.string().uuid() });
export const idSchema = z.object({
  body: z.object({}),
  params: id,
  query: z.object({}),
});
const task = z.object({ taskId: z.string().uuid() });
export const taskSchema = z.object({
  body: z.object({}),
  params: task,
  query: z.object({}),
});
const agent = z.object({ agentId: z.string().uuid() });
export const agentSchema = z.object({
  body: z.object({}),
  params: agent,
  query: z.object({}),
});
