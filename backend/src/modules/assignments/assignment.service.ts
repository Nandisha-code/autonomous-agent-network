import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
async function owned(id: string, userId: string) {
  const a = await prisma.taskAssignment.findUnique({ where: { id } });
  if (!a) throw new AppError("Assignment not found", 404, "NOT_FOUND");
  const task = await prisma.task.findUnique({ where: { id: a.taskId } });
  if (!task || task.ownerId !== userId)
    throw new AppError("Assignment not found", 404, "NOT_FOUND");
  return a;
}
async function canRespond(id: string, userId: string) {
  const a = await prisma.taskAssignment.findUnique({ where: { id } });
  if (!a) throw new AppError("Assignment not found", 404, "NOT_FOUND");
  const task = await prisma.task.findUnique({ where: { id: a.taskId } });
  const agent = await prisma.agent.findUnique({ where: { id: a.agentId } });
  if (!task || (task.ownerId !== userId && agent?.ownerId !== userId))
    throw new AppError("Assignment not found", 404, "NOT_FOUND");
  return a;
}
export async function create(
  taskId: string,
  userId: string,
  data: { agentId: string; instructions?: string },
) {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task || task.ownerId !== userId)
    throw new AppError("Task not found", 404, "NOT_FOUND");
  const agent = await prisma.agent.findUnique({ where: { id: data.agentId } });
  if (!agent || agent.status !== "ACTIVE")
    throw new AppError("Active agent not found", 404, "AGENT_NOT_FOUND");
  const existing = await prisma.taskAssignment.findUnique({
    where: { taskId_agentId: { taskId, agentId: data.agentId } },
  });
  if (existing)
    throw new AppError(
      "Agent is already assigned to this task",
      409,
      "DUPLICATE_ASSIGNMENT",
    );
  return prisma.taskAssignment.create({
    data: {
      taskId,
      agentId: data.agentId,
      assignedById: userId,
      instructions: data.instructions,
    },
  });
}
export async function list(taskId: string, userId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task || task.ownerId !== userId)
    throw new AppError("Task not found", 404, "NOT_FOUND");
  return prisma.taskAssignment.findMany({
    where: { taskId },
    orderBy: { createdAt: "asc" },
  });
}
export async function get(id: string, userId: string) {
  return owned(id, userId);
}
export async function update(
  id: string,
  userId: string,
  data: {
    instructions?: string;
    status?:
      | "PENDING"
      | "ACCEPTED"
      | "REJECTED"
      | "IN_PROGRESS"
      | "COMPLETED"
      | "FAILED"
      | "CANCELLED";
  },
) {
  const a = await owned(id, userId);
  if (
    data.status &&
    ![
      "PENDING",
      "ACCEPTED",
      "REJECTED",
      "IN_PROGRESS",
      "COMPLETED",
      "FAILED",
      "CANCELLED",
    ].includes(data.status)
  )
    throw new AppError("Invalid assignment status", 400, "VALIDATION_ERROR");
  return prisma.taskAssignment.update({ where: { id: a.id }, data });
}
export async function respond(
  id: string,
  userId: string,
  status: "ACCEPTED" | "REJECTED",
) {
  const a = await canRespond(id, userId);
  if (a.status !== "PENDING")
    throw new AppError(
      "Only pending assignments can be responded to",
      409,
      "INVALID_ASSIGNMENT_STATE",
    );
  return prisma.taskAssignment.update({
    where: { id },
    data: { status, acceptedAt: status === "ACCEPTED" ? new Date() : null },
  });
}
export async function remove(id: string, userId: string) {
  await owned(id, userId);
  await prisma.taskAssignment.delete({ where: { id } });
}
