import { prisma } from "../../config/database";
export const record = (
  eventType: string,
  data: {
    actorId?: string;
    taskId?: string;
    agentId?: string;
    metadata?: unknown;
  },
) =>
  prisma.auditLog.create({
    data: { eventType, ...data, metadata: data.metadata as never },
  });
export const list = () =>
  prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
export const get = (id: string) =>
  prisma.auditLog.findUnique({ where: { id } });
export const task = (id: string) =>
  prisma.auditLog.findMany({
    where: { taskId: id },
    orderBy: { createdAt: "desc" },
  });
export const agent = (id: string) =>
  prisma.auditLog.findMany({
    where: { agentId: id },
    orderBy: { createdAt: "desc" },
  });
export const security = () =>
  prisma.auditLog.findMany({
    where: { eventType: { contains: "SECURITY" } },
    orderBy: { createdAt: "desc" },
  });
