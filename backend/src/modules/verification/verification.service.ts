import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { checkOutput } from "./output.checker";
import { recordPenalty } from "../security/security.service";
async function ownedTask(id: string, u: string) {
  const t = await prisma.task.findUnique({ where: { id } });
  if (!t || t.ownerId !== u)
    throw new AppError("Task not found", 404, "NOT_FOUND");
  return t;
}
async function assignment(id: string, u: string) {
  const a = await prisma.taskAssignment.findUnique({ where: { id } });
  if (!a) throw new AppError("Assignment not found", 404, "NOT_FOUND");
  await ownedTask(a.taskId, u);
  return a;
}
export async function start(id: string, u: string) {
  const t = await ownedTask(id, u);
  return prisma.verification.upsert({
    where: { taskId: id },
    create: {
      taskId: id,
      criteria: t.acceptanceCriteria
        ? { text: t.acceptanceCriteria }
        : undefined,
      status: "IN_REVIEW",
    },
    update: { status: "IN_REVIEW" },
  });
}
export async function get(id: string, u: string) {
  await ownedTask(id, u);
  return prisma.verification.findUnique({ where: { taskId: id } });
}
export async function validate(
  id: string,
  u: string,
  data: { output?: unknown; feedback?: string },
) {
  const a = await assignment(id, u);
  return prisma.assignmentVerification.upsert({
    where: { assignmentId: id },
    create: {
      assignmentId: id,
      status: "IN_REVIEW",
      output: data.output as never,
      feedback: data.feedback,
    },
    update: {
      status: "IN_REVIEW",
      output: data.output as never,
      feedback: data.feedback,
    },
  });
}
export async function decide(
  id: string,
  u: string,
  status: "APPROVED" | "REJECTED",
  feedback?: string,
) {
  const a = await assignment(id, u);
  const task = await ownedTask(a.taskId, u);
  const check = checkOutput(task, a.output);
  if (status === "APPROVED" && !check.passed) throw new AppError(`Output failed deterministic checks: ${check.reason}`, 409, "OUTPUT_CHECK_FAILED");
  const v = await prisma.assignmentVerification.upsert({
    where: { assignmentId: id },
    create: { assignmentId: id, status, feedback },
    update: { status, feedback },
  });
  if (status === "APPROVED")
    await prisma.taskAssignment.update({
      where: { id: a.id },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
  if (status === "REJECTED") await recordPenalty(a.agentId, "CONFIRMED_BAD_WORK", -15, { reason: feedback || check.reason, taskId: a.taskId }, a.id);
  return { ...v, outputCheck: check };
}
export async function results(id: string, u: string) {
  await ownedTask(id, u);
  return prisma.assignmentVerification.findMany({
    where: {
      assignmentId: {
        in: (
          await prisma.taskAssignment.findMany({
            where: { taskId: id },
            select: { id: true },
          })
        ).map((a) => a.id),
      },
    },
  });
}
