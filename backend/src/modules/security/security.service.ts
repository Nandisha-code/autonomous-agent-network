import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { notifyUser } from "../notifications/notification.service";
export async function recordPenalty(agentId: string, eventType: string, delta: number, details?: unknown, sourceId?: string) {
  const event = await prisma.securityEvent.create({ data: { agentId, eventType, details: details as never, status: "OPEN" } });
  await prisma.reputationEvent.upsert({ where: { agentId_eventType_sourceId: { agentId, eventType, sourceId: sourceId || event.id } }, create: { agentId, eventType, delta, sourceId: sourceId || event.id, details: details as never }, update: {} });
  const agent = await prisma.agent.findUnique({ where: { id: agentId }, select: { ownerId: true, name: true } });
  if (agent) notifyUser(agent.ownerId, "Security event detected", `${eventType.replaceAll("_", " ")} was recorded for ${agent.name}.`, "warning", "/security");
  return event;
}
export async function events() {
  const rows = await prisma.securityEvent.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return rows.map((e) => {
    const d = (e.details || {}) as Record<string, unknown>;
    return {
      ...e,
      type: (d.attackType as string) || e.eventType.toLowerCase(),
      attackType: (d.attackType as string) || e.eventType.toLowerCase(),
      status: (d.status as string) || e.status,
      response: (d.response as string) || e.eventType,
      reputationImpact: (d.reputationImpact as number) ?? 0,
    };
  });
}
export async function event(id: string) {
  const e = await prisma.securityEvent.findUnique({ where: { id } });
  if (!e) throw new AppError("Security event not found", 404, "NOT_FOUND");
  return e;
}
export const verifyIdentity = async (agentId: string) =>
  prisma.agentIdentity.update({
    where: { agentId },
    data: { status: "VERIFIED", verifiedAt: new Date() },
  });
export const checkReview = async (details: unknown) =>
  prisma.securityEvent.create({
    data: {
      eventType: "REVIEW_CHECK",
      details: details as never,
      status: "RESOLVED",
    },
  });
export const checkOutput = async (details: unknown) =>
  prisma.securityEvent.create({
    data: {
      eventType: "OUTPUT_CHECK",
      details: details as never,
      status: "RESOLVED",
    },
  });
export async function resolve(id: string) {
  await event(id);
  return prisma.securityEvent.update({
    where: { id },
    data: { status: "RESOLVED", resolvedAt: new Date() },
  });
}
export const suspend = (id: string) =>
  prisma.agent.update({ where: { id }, data: { status: "INACTIVE" } });
export const restore = (id: string) =>
  prisma.agent.update({ where: { id }, data: { status: "ACTIVE" } });
