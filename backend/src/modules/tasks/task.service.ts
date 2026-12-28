import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import * as repository from "./task.repository";
import { notifyUser } from "../notifications/notification.service";

type TaskStatus =
  | "DRAFT"
  | "READY"
  | "RUNNING"
  | "PAUSED"
  | "COMPLETED"
  | "CANCELLED";
const transitions: Record<string, TaskStatus[]> = {
  DRAFT: ["READY", "RUNNING", "CANCELLED"],
  READY: ["RUNNING", "CANCELLED"],
  RUNNING: ["PAUSED", "COMPLETED", "CANCELLED"],
  PAUSED: ["RUNNING", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

async function owned(id: string, ownerId: string) {
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) throw new AppError("Task not found", 404, "NOT_FOUND");
  if (task.ownerId !== ownerId)
    throw new AppError("You do not have access to this task", 403, "FORBIDDEN");
  return task;
}

export async function create(ownerId: string, data: Record<string, unknown>) {
  return prisma.$transaction(async (tx) => {
    const task = await tx.task.create({
      data: {
        ...data,
        ownerId,
        capabilities: (data.capabilities || []) as string[],
      } as never,
    });
    await tx.taskTimeline.create({
      data: { taskId: task.id, event: "TASK_CREATED", toStatus: "DRAFT" },
    });
    notifyUser(ownerId, "Task created", `${task.title} was created.`, "task", "/tasks");
    return task;
  });
}
export const list = (ownerId: string) => repository.findMany(ownerId);
export async function get(id: string, ownerId: string) {
  await owned(id, ownerId);
  return repository.findById(id);
}
export async function update(
  id: string,
  ownerId: string,
  data: Record<string, unknown>,
) {
  await owned(id, ownerId);
  const updated = await repository.update(id, data as never);
  notifyUser(ownerId, "Task updated", `${updated.title} was updated.`, "info", "/tasks");
  return updated;
}
export async function remove(id: string, ownerId: string) {
  await owned(id, ownerId);
  await repository.remove(id);
  notifyUser(ownerId, "Task deleted", "A task was removed from your workspace.", "warning", "/tasks");
}

export async function transition(
  id: string,
  ownerId: string,
  toStatus: TaskStatus,
) {
  const task = await owned(id, ownerId);
  if (!transitions[task.status].includes(toStatus))
    throw new AppError(
      `Cannot transition task from ${task.status} to ${toStatus}`,
      409,
      "INVALID_TASK_TRANSITION",
    );
  const now = new Date();
  const dates =
    toStatus === "RUNNING"
      ? { startedAt: task.startedAt || now, pausedAt: null }
      : toStatus === "PAUSED"
        ? { pausedAt: now }
        : toStatus === "COMPLETED"
          ? { completedAt: now }
          : toStatus === "CANCELLED"
            ? { cancelledAt: now }
            : {};
  return prisma.$transaction(async (tx) => {
    const updated = await tx.task.update({
      where: { id },
      data: { status: toStatus, ...dates },
    });
    await tx.taskTimeline.create({
      data: {
        taskId: id,
        event: `TASK_${toStatus}`,
        fromStatus: task.status,
        toStatus,
      },
    });
    notifyUser(ownerId, "Task status changed", `${updated.title} is now ${toStatus.toLowerCase()}.`, toStatus === "CANCELLED" ? "warning" : "info", "/tasks");
    return updated;
  });
}
export async function timeline(id: string, ownerId: string) {
  await owned(id, ownerId);
  return prisma.taskTimeline.findMany({
    where: { taskId: id },
    orderBy: { createdAt: "asc" },
  });
}
export async function results(id: string, ownerId: string) {
  const task = await owned(id, ownerId);
  return prisma.taskResult.findMany({
    where: { taskId: task.id },
    orderBy: { createdAt: "desc" },
  });
}
export async function addResult(id: string, ownerId: string, result: unknown) {
  const task = await owned(id, ownerId);
  return prisma.$transaction(async (tx) => {
    const saved = await tx.taskResult.create({
      data: { taskId: task.id, result: result as never },
    });
    await tx.task.update({ where: { id }, data: { result: result as never } });
    await tx.taskTimeline.create({
      data: {
        taskId: id,
        event: "TASK_RESULT_RECORDED",
        metadata: result as never,
      },
    });
    return saved;
  });
}
