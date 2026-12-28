import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { recordPenalty } from "../security/security.service";
import { notifyUser } from "../notifications/notification.service";
async function getReview(id: string, u: string) {
  const r = await prisma.review.findUnique({ where: { id } });
  if (!r || r.reviewerId !== u)
    throw new AppError("Review not found", 404, "NOT_FOUND");
  return r;
}
export async function create(
  u: string,
  d: { agentId: string; taskId: string; rating: number; comment?: string },
) {
  const t = await prisma.task.findUnique({ where: { id: d.taskId } });
  if (!t || t.ownerId !== u) {
    if (await prisma.agent.findUnique({ where: { id: d.agentId } })) await recordPenalty(d.agentId, "FAKE_REVIEW_ATTEMPT", -20, { reason: "Review is not linked to an owned task", taskId: d.taskId });
    throw new AppError("Task not found", 404, "NOT_FOUND");
  }
  const a = await prisma.taskAssignment.findUnique({
    where: { taskId_agentId: { taskId: d.taskId, agentId: d.agentId } },
  });
  const v =
    a &&
    (await prisma.assignmentVerification.findUnique({
      where: { assignmentId: a.id },
    }));
  if (!v || v.status !== "APPROVED") {
    await recordPenalty(d.agentId, "FAKE_REVIEW_ATTEMPT", -20, { reason: "Review lacks verified completed-task evidence", taskId: d.taskId });
    throw new AppError(
      "A verified completed assignment is required",
      409,
      "REVIEW_NOT_ELIGIBLE",
    );
  }
  const agent = await prisma.agent.findUnique({ where: { id: d.agentId } });
  if (agent?.ownerId === u) {
    await recordPenalty(d.agentId, "FAKE_REVIEW_ATTEMPT", -20, { reason: "Self-review attempted", taskId: d.taskId });
    throw new AppError("Self-reviews are not allowed", 400, "SELF_REVIEW");
  }
  const duplicate = await prisma.review.findUnique({ where: { reviewerId_taskId_agentId: { reviewerId: u, taskId: d.taskId, agentId: d.agentId } } });
  if (duplicate) {
    await recordPenalty(d.agentId, "FAKE_REVIEW_ATTEMPT", -20, { reason: "Duplicate review attempted", taskId: d.taskId });
    throw new AppError("A review already exists for this task and agent", 409, "DUPLICATE_REVIEW");
  }
  const review = await prisma.review.create({ data: { reviewerId: u, ...d } as never });
  notifyUser(u, "Review submitted", "Your agent review was submitted.", "success", "/reviews");
  if (agent && agent.ownerId !== u) notifyUser(agent.ownerId, "New agent review", `A new review was submitted for ${agent.name}.`, "info", "/reviews");
  return review;
}
export async function list() {
  const rows = await prisma.review.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { createdAt: "desc" },
  });
  const [users, tasks, agents] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: rows.map((row) => row.reviewerId) } }, select: { id: true, name: true, email: true } }),
    prisma.task.findMany({ where: { id: { in: rows.map((row) => row.taskId) } }, select: { id: true, title: true } }),
    prisma.agent.findMany({ where: { id: { in: rows.map((row) => row.agentId) } }, select: { id: true, name: true } }),
  ]);
  const userById = new Map(users.map((user) => [user.id, user]));
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const agentById = new Map(agents.map((agent) => [agent.id, agent]));
  return rows.map((row) => ({
    ...row,
    reviewerName: userById.get(row.reviewerId)?.name || userById.get(row.reviewerId)?.email || "User",
    taskTitle: taskById.get(row.taskId)?.title || "Task",
    agentName: agentById.get(row.agentId)?.name || "Agent",
  }));
}
export const get = (id: string, u: string) => getReview(id, u);
export const agent = (id: string) =>
  prisma.review.findMany({
    where: { agentId: id, status: "PUBLISHED" },
    orderBy: { createdAt: "desc" },
  });
export async function update(
  id: string,
  u: string,
  d: { rating?: number; comment?: string },
) {
  await getReview(id, u);
  const review = await prisma.review.update({ where: { id }, data: d });
  notifyUser(u, "Review updated", "Your agent review was updated.", "info", "/reviews");
  return review;
}
export async function remove(id: string, u: string) {
  await getReview(id, u);
  await prisma.review.delete({ where: { id } });
  notifyUser(u, "Review deleted", "Your agent review was deleted.", "warning", "/reviews");
}
export async function report(id: string, u: string) {
  await getReview(id, u);
  const review = await prisma.review.update({ where: { id }, data: { status: "REPORTED" } });
  notifyUser(u, "Review reported", "The review was reported for moderation.", "warning", "/reviews");
  return review;
}
