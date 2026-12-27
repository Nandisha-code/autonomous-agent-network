import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
async function task(id: string, userId: string) {
  const t = await prisma.task.findUnique({ where: { id } });
  if (!t || t.ownerId !== userId)
    throw new AppError("Task not found", 404, "NOT_FOUND");
  return t;
}
export async function start(id: string, userId: string) {
  await task(id, userId);
  const assignments = await prisma.taskAssignment.findMany({
    where: { taskId: id, status: { in: ["ACCEPTED", "IN_PROGRESS"] } },
  });
  const plan = {
    taskId: id,
    steps: assignments.map((a, i) => ({
      order: i + 1,
      assignmentId: a.id,
      agentId: a.agentId,
      status: "PENDING",
    })),
  };
  return prisma.$transaction(async (tx) => {
    const p = await tx.workflowPlan.upsert({
      where: { taskId: id },
      create: { taskId: id, plan, status: "READY" },
      update: { plan, status: "READY" },
    });
    await tx.task.update({
      where: { id },
      data: { status: "RUNNING", startedAt: new Date() },
    });
    await tx.taskTimeline.create({
      data: {
        taskId: id,
        event: "ORCHESTRATION_STARTED",
        metadata: plan as never,
      },
    });
    return p;
  });
}
export async function get(id: string, userId: string) {
  await task(id, userId);
  return {
    plan: await prisma.workflowPlan.findUnique({ where: { taskId: id } }),
    assignments: await prisma.taskAssignment.findMany({
      where: { taskId: id },
    }),
    executions: await prisma.agentExecution.findMany({
      where: { taskId: id },
      orderBy: { createdAt: "desc" },
    }),
  };
}
export async function plan(id: string, userId: string) {
  await task(id, userId);
  return prisma.workflowPlan.findUnique({ where: { taskId: id } });
}
export async function dispatch(
  id: string,
  userId: string,
  assignmentIds?: string[],
) {
  await task(id, userId);
  const where = {
    taskId: id,
    status: {
      in: ["ACCEPTED", "IN_PROGRESS"] as ("ACCEPTED" | "IN_PROGRESS")[],
    },
    ...(assignmentIds?.length ? { id: { in: assignmentIds } } : {}),
  };
  const assignments = await prisma.taskAssignment.findMany({ where });
  return prisma.$transaction(async (tx) => {
    for (const a of assignments) {
      await tx.taskAssignment.update({
        where: { id: a.id },
        data: { status: "IN_PROGRESS" },
      });
      await tx.agentExecution.create({
        data: {
          taskId: id,
          assignmentId: a.id,
          agentId: a.agentId,
          prompt: a.instructions || "Complete the assigned task.",
        },
      });
    }
    await tx.workflowPlan.update({
      where: { taskId: id },
      data: { status: "DISPATCHED" },
    });
    return assignments.length;
  });
}
export async function progress(id: string, userId: string) {
  await task(id, userId);
  const [total, done, running, failed] = await Promise.all([
    prisma.taskAssignment.count({ where: { taskId: id } }),
    prisma.taskAssignment.count({ where: { taskId: id, status: "COMPLETED" } }),
    prisma.taskAssignment.count({
      where: { taskId: id, status: "IN_PROGRESS" },
    }),
    prisma.taskAssignment.count({ where: { taskId: id, status: "FAILED" } }),
  ]);
  return {
    total,
    completed: done,
    running,
    failed,
    percent: total ? Math.round((done / total) * 100) : 0,
  };
}
export async function collect(id: string, userId: string, output?: unknown) {
  await task(id, userId);
  const executions = await prisma.agentExecution.findMany({
    where: { taskId: id, status: "COMPLETED" },
  });
  const result =
    output ||
    executions.map((e) => ({
      executionId: e.id,
      agentId: e.agentId,
      output: e.output,
    }));
  await prisma.taskResult.create({
    data: { taskId: id, result: result as never },
  });
  return result;
}
export async function finalize(id: string, userId: string, output?: unknown) {
  await task(id, userId);
  const result = await collect(id, userId, output);
  return prisma.$transaction(async (tx) => {
    await tx.task.update({
      where: { id },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
        result: result as never,
      },
    });
    await tx.taskTimeline.create({
      data: { taskId: id, event: "TASK_FINALIZED", toStatus: "COMPLETED" },
    });
    return { status: "COMPLETED", result };
  });
}
