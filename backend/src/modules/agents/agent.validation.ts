import { z } from "zod";
const id = z.object({ agentId: z.string().uuid() });
const base = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().max(1000).optional(),
  agentType: z.string().min(2).max(80).default("general"),
  aiModel: z.string().max(120).optional(),
  capabilities: z.array(z.string().min(1)).max(100).default([]),
  permissions: z.union([z.array(z.string().min(1)).max(100), z.record(z.string(), z.unknown())]).optional(),
});
export const createSchema = z.object({
  body: base,
  params: z.object({}),
  query: z.object({}),
});
export const updateSchema = z.object({
  body: base.partial(),
  params: id,
  query: z.object({}),
});
export const idSchema = z.object({
  body: z.object({}),
  params: id,
  query: z.object({}),
});
export const statusSchema = z.object({
  body: z.object({ status: z.enum(["ACTIVE", "INACTIVE"]) }),
  params: id,
  query: z.object({}),
});
