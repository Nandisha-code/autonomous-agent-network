import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { recordReputationEvent, recalculate } from "../reputation/reputation.service";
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
    throw new AppError("Task not found", 404, "NOT_FOUND");
  }
  if (t.status !== "COMPLETED")
    throw new AppError(
      "You can review only after the task is completed",
      409,
      "REVIEW_NOT_ELIGIBLE",
    );
  const a = await prisma.taskAssignment.findUnique({
    where: { taskId_agentId: { taskId: d.taskId, agentId: d.agentId } },
  });
  if (!a)
    throw new AppError(
      "This agent did not work on the task, so it cannot be reviewed for it",
      409,
      "REVIEW_NOT_ELIGIBLE",
    );
  const agent = await prisma.agent.findUnique({ where: { id: d.agentId } });
  if (agent?.ownerId === u) {
    throw new AppError("Self-reviews are not allowed", 400, "SELF_REVIEW");
  }
  const duplicate = await prisma.review.findUnique({ where: { reviewerId_taskId_agentId: { reviewerId: u, taskId: d.taskId, agentId: d.agentId } } });
  if (duplicate) {
    throw new AppError("A review already exists for this task and agent", 409, "DUPLICATE_REVIEW");
  }
  const rating = Math.round(Number(d.rating));
  if (!(rating >= 1 && rating <= 5))
    throw new AppError("Rating must be between 1 and 5", 400, "VALIDATION_ERROR");
  const created = await prisma.review.create({
    data: {
      reviewerId: u,
      agentId: d.agentId,
      taskId: d.taskId,
      rating,
      comment: d.comment || null,
      status: "PUBLISHED",
    },
  });
  // Review moves trust by (rating - 3): 5 stars +2, 1 star -2, once per
  // review (idempotent on the review id), then the passport recalculates.
  await recordReputationEvent(d.agentId, "USER_REVIEW", rating - 3, { taskId: d.taskId, rating }, created.id).catch(() => undefined);
  await recalculate(d.agentId).catch(() => undefined);
  return enrich(created);
}
async function enrich(review: any) {
  const [agent, reviewer, task] = await Promise.all([
    prisma.agent.findUnique({ where: { id: review.agentId }, select: { name: true } }),
    prisma.user.findUnique({ where: { id: review.reviewerId }, select: { name: true } }),
    prisma.task.findUnique({ where: { id: review.taskId }, select: { title: true } }),
  ]);
  return {
    ...review,
    agentName: agent?.name || "Agent",
    reviewerName: reviewer?.name || "User",
    taskTitle: task?.title || "Task",
  };
}
export const list = async () => {
  const rows = await prisma.review.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return Promise.all(rows.map(enrich));
};
export const listRaw = () =>
  prisma.review.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { createdAt: "desc" },
  });
export const get = (id: string, u: string) => getReview(id, u);
export const agent = async (id: string) => {
  const rows = await prisma.review.findMany({
    where: { agentId: id, status: "PUBLISHED" },
    orderBy: { createdAt: "desc" },
  });
  return Promise.all(rows.map(enrich));
};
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
