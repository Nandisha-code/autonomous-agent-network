import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { calculate, INITIAL_TRUST_SCORE } from "./score.engine";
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
  const [initialSnapshot, reputationEvents] = await Promise.all([
    prisma.reputationSnapshot.findFirst({ where: { agentId: id }, orderBy: { createdAt: "asc" } }),
    prisma.reputationEvent.findMany({ where: { agentId: id } }),
  ]);
  const reviewScore = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 20
    : 0;
  const rewards = reputationEvents.reduce((sum, event) => sum + Math.max(0, event.delta), 0);
  const penalties = reputationEvents.reduce((sum, event) => sum + Math.max(0, -event.delta), 0);
  const initialScore = initialSnapshot?.score ?? INITIAL_TRUST_SCORE;
  const score = calculate(initialScore, rewards, penalties);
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
export async function passport(id: string) {
  const agentRecord = await prisma.agent.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      identity: { select: { status: true, keyAlgorithm: true, keyVersion: true, verifiedAt: true, publicKey: true } },
    },
  });
  if (!agentRecord) throw new AppError("Agent not found", 404, "NOT_FOUND");
  const [latest, snapshots, assignments, assignmentVerifications, reviews, reputationEvents, securityEvents, auditLogs] = await Promise.all([
    prisma.reputationSnapshot.findFirst({ where: { agentId: id }, orderBy: { createdAt: "desc" } }),
    prisma.reputationSnapshot.findMany({ where: { agentId: id }, orderBy: { createdAt: "asc" }, take: 24 }),
    prisma.taskAssignment.findMany({ where: { agentId: id }, include: { task: { select: { id: true, title: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.assignmentVerification.findMany({ where: { assignmentId: { in: (await prisma.taskAssignment.findMany({ where: { agentId: id }, select: { id: true } })).map((assignment) => assignment.id) } } }),
    prisma.review.findMany({ where: { agentId: id, status: "PUBLISHED" }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.reputationEvent.findMany({ where: { agentId: id }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.securityEvent.findMany({ where: { agentId: id }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.auditLog.findMany({ where: { agentId: id }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  const completed = assignments.filter((assignment) => assignment.status === "COMPLETED").length;
  const failed = assignments.filter((assignment) => assignment.status === "FAILED").length;
  const averageRating = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  const rewards = reputationEvents.filter((event) => event.delta > 0);
  const penalties = reputationEvents.filter((event) => event.delta < 0);
  const score = latest?.score ?? INITIAL_TRUST_SCORE;
  const timeline = [
    ...reputationEvents.map((event) => ({ id: event.id, type: "REPUTATION", title: event.eventType, delta: event.delta, createdAt: event.createdAt, details: event.details })),
    ...securityEvents.map((event) => ({ id: event.id, type: "SECURITY", title: event.eventType, delta: 0, createdAt: event.createdAt, details: event.details })),
    ...auditLogs.map((event) => ({ id: event.id, type: "AUDIT", title: event.eventType, delta: 0, createdAt: event.createdAt, details: event.metadata })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 100);
  return {
    agent: { id: agentRecord.id, name: agentRecord.name, description: agentRecord.description, agentType: agentRecord.agentType, aiModel: agentRecord.aiModel, capabilities: agentRecord.capabilities, permissions: agentRecord.permissions, status: agentRecord.status, createdAt: agentRecord.createdAt },
    owner: agentRecord.owner,
    identity: agentRecord.identity ? { ...agentRecord.identity, publicKey: undefined } : { status: "NOT_REGISTERED", keyAlgorithm: null, keyVersion: null, verifiedAt: null },
    trust: { score, initialScore: snapshots[0]?.score ?? INITIAL_TRUST_SCORE, rewards: rewards.reduce((sum, event) => sum + event.delta, 0), penalties: penalties.reduce((sum, event) => sum + Math.abs(event.delta), 0), history: snapshots },
    performance: { tasksCompleted: completed, tasksFailed: failed, averageRating, reviews: reviews.length, assignments: assignments.length },
    rewards: rewards.map((event) => event),
    penalties: penalties.map((event) => event),
    securityEvents,
    assignments: assignments.map((assignment) => ({ id: assignment.id, taskId: assignment.taskId, taskTitle: assignment.task.title, status: assignment.status, verificationStatus: assignmentVerifications.find((verification) => verification.assignmentId === assignment.id)?.status || "PENDING", createdAt: assignment.createdAt, completedAt: assignment.completedAt })),
    timeline,
  };
}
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
