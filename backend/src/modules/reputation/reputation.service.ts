import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { calculate, DEFAULT_BASE_TRUST } from "./score.engine";
import { presentAgents } from "../agents/agent.presenter";
export async function recordReputationEvent(agentId: string, eventType: string, delta: number, details?: unknown, sourceId?: string) {
  if (!sourceId) return prisma.reputationEvent.create({ data: { agentId, eventType, delta, details: details as never } });
  return prisma.reputationEvent.upsert({ where: { agentId_eventType_sourceId: { agentId, eventType, sourceId } }, create: { agentId, eventType, delta, sourceId, details: details as never }, update: {} });
}
async function agent(id: string) {
  const a = await prisma.agent.findUnique({
    where: { id },
    select: { id: true, name: true, status: true },
  });
  if (!a) throw new AppError("Agent not found", 404, "NOT_FOUND");
  return a;
}
export async function recalculate(id: string) {
  await agent(id);
  const completed = await prisma.taskAssignment.count({
    where: { agentId: id, status: "COMPLETED" },
  });
  const reviews = await prisma.review.findMany({
    where: { agentId: id, status: "PUBLISHED" },
    select: { rating: true },
  });
  const violations = await prisma.securityEvent.count({
    where: { agentId: id, status: "RESOLVED" },
  });
  const reputationEvents = await prisma.reputationEvent.findMany({ where: { agentId: id } });
  const reviewScore = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 20
    : 0;
  // Trust Passport: base (earliest snapshot) + event deltas only.
  // Completed counts / review averages are stored as statistics and
  // must not be added again — rewards/penalties already are events.
  const earliest = await prisma.reputationSnapshot.findFirst({
    where: { agentId: id },
    orderBy: { createdAt: "asc" },
    select: { score: true },
  });
  const eventDelta = reputationEvents.reduce((sum, event) => sum + event.delta, 0);
  const score = calculate(earliest?.score ?? DEFAULT_BASE_TRUST, eventDelta);
  return prisma.reputationSnapshot.create({
    data: {
      agentId: id,
      score,
      completed,
      quality: reviewScore,
      reviewScore,
      violations,
    },
  });
}
export async function profile(id: string) {
  await agent(id);
  return (
    prisma.reputationSnapshot.findFirst({
      where: { agentId: id },
      orderBy: { createdAt: "desc" },
    }) || recalculate(id)
  );
}
export const score = async (id: string) => ({
  score: (await profile(id))?.score || 0,
});
export const history = (id: string) =>
  prisma.reputationSnapshot.findMany({
    where: { agentId: id },
    orderBy: { createdAt: "desc" },
  });
export async function leaderboard() {
  const agents = await prisma.agent.findMany({
    where: { status: "ACTIVE" },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      identity: { select: { status: true } },
    },
  });
  const presented = await presentAgents(agents);
  return presented.sort((a, b) => b.trust - a.trust).slice(0, 50);
}
export async function badges(id: string) {
  const p = await profile(id);
  return p ? { badges: p.badges || [], score: p.score } : null;
}
