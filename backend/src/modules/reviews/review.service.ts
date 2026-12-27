import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { recordPenalty } from "../security/security.service";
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
  return prisma.review.create({ data: d as never });
}
export const list = () =>
  prisma.review.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { createdAt: "desc" },
  });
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
  return prisma.review.update({ where: { id }, data: d });
}
export async function remove(id: string, u: string) {
  await getReview(id, u);
  await prisma.review.delete({ where: { id } });
}
export async function report(id: string, u: string) {
  await getReview(id, u);
  return prisma.review.update({ where: { id }, data: { status: "REPORTED" } });
}
