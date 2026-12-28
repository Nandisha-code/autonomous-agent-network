import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import * as repository from "./task.repository";
import { notifyUser } from "../notifications/notification.service";
import { extractCapabilities, normalizeCapabilities, selectTeam } from "../discovery/selection";
import { trustByAgent } from "../agents/agent.presenter";
import { recordReputationEvent, recalculate } from "../reputation/reputation.service";

type TaskStatus =
  | "DRAFT"
  | "READY"
  | "RUNNING"
  | "PAUSED"
  | "COMPLETED"
  | "CANCELLED";
const transitions: Record<string, TaskStatus[]> = {
  DRAFT: ["READY", "RUNNING", "PAUSED", "CANCELLED"],
  READY: ["RUNNING", "PAUSED", "CANCELLED"],
  RUNNING: ["PAUSED", "COMPLETED", "CANCELLED"],
  PAUSED: ["RUNNING", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

async function owned(id: string, ownerId: string) {
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task || task.ownerId !== ownerId)
    throw new AppError("Task not found", 404, "NOT_FOUND");
  return task;
}

/**
 * A task is only created when it is actually runnable: capabilities must
 * be detectable (explicit list or task text) and at least three active,
 * identity-verified agents must match them. Unmatchable tasks are
 * rejected before creation instead of being created and stuck.
 */
export async function assertMatchable(title: string, description: string, requested: unknown) {
  const explicit = normalizeCapabilities(Array.isArray(requested) ? requested.map(String) : []);
  const capabilities = explicit.length ? explicit : extractCapabilities(`${title} ${description}`);
  if (!capabilities.length)
    throw new AppError(
      "No required capabilities could be detected from the task. Add capabilities (for example: research, security, ui design) and try again.",
      400,
      "NO_CAPABILITIES",
    );
  const candidates = await prisma.agent.findMany({
    where: { status: "ACTIVE", identity: { status: "VERIFIED" } },
    include: { identity: { select: { status: true } } },
  });
  const trust = await trustByAgent(candidates.map((a) => a.id));
  const team = selectTeam(
    candidates.map((a) => ({ ...a, trust: trust.get(a.id) ?? 50, verified: true, available: true })),
    capabilities,
    3,
  );
  if (team.length < 3)
    throw new AppError(
      `Task not created: only ${team.length} verified agent(s) match the required capabilities (${capabilities.join(", ")}); at least 3 are required. Register more agents with those capabilities first.`,
      409,
      "INSUFFICIENT_AGENTS",
    );
  return capabilities;
}

export async function create(ownerId: string, data: Record<string, unknown>) {
  const capabilities = await assertMatchable(
    String(data.title || ""),
    String(data.description || ""),
    data.capabilities,
  );
  const task = await prisma.$transaction(async (tx) => {
    const task = await tx.task.create({
      data: {
        ...data,
        ownerId,
        capabilities,
        status: "READY",
      } as never,
    });
    await tx.taskTimeline.create({
      data: { taskId: task.id, event: "TASK_CREATED", toStatus: "READY" },
    });
    return task;
  });
  notifyUser(ownerId, "Task created", task.title, "task", "/tasks");
  return task;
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
  return repository.update(id, data as never);
}
export async function remove(id: string, ownerId: string) {
  await owned(id, ownerId);
  await repository.remove(id);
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

/**
 * Human approval for a task whose agents finished but automatic
 * verification did not approve ("needs review"). The owner reviews the
 * deliverable and approves it: task completes, assignments complete,
 * verification is marked APPROVED (human), and each team agent gets the
 * verified-success reward once (idempotent per assignment). This is the
 * escape hatch that unblocks reviews for such tasks.
 */
export async function approve(id: string, ownerId: string) {
  const task = await owned(id, ownerId);
  if (task.status === "COMPLETED") return task;
  if (task.status === "CANCELLED")
    throw new AppError("A cancelled task cannot be approved", 409, "INVALID_TASK_STATE");
  const result = (task.result || {}) as any;
  const outputs = Array.isArray(result.outputs) ? result.outputs : [];
  const assignments = await prisma.taskAssignment.findMany({ where: { taskId: id } });
  if (!outputs.length && !assignments.length)
    throw new AppError(
      "This task has no agent output to approve yet. Run the task first.",
      409,
      "NO_OUTPUT_TO_APPROVE",
    );
  const updated = await prisma.$transaction(async (tx) => {
    await tx.verification.upsert({
      where: { taskId: id },
      create: { taskId: id, status: "APPROVED", criteria: { text: task.acceptanceCriteria }, summary: "Approved by task owner after human review." },
      update: { status: "APPROVED", summary: "Approved by task owner after human review." },
    });
    for (const a of assignments) {
      await tx.assignmentVerification.upsert({
        where: { assignmentId: a.id },
        create: { assignmentId: a.id, status: "APPROVED", output: a.output as never, feedback: "Approved by task owner after human review." },
        update: { status: "APPROVED", feedback: "Approved by task owner after human review." },
      });
      await tx.taskAssignment.update({
        where: { id: a.id },
        data: { status: "COMPLETED", completedAt: a.completedAt || new Date() },
      });
    }
    const done = await tx.task.update({
      where: { id },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
    await tx.taskTimeline.create({
      data: { taskId: id, event: "TASK_APPROVED_BY_OWNER", fromStatus: task.status, toStatus: "COMPLETED" },
    });
    await tx.auditLog.create({
      data: { actorId: ownerId, taskId: id, eventType: "TASK_APPROVED_BY_OWNER", metadata: {} as never },
    });
    return done;
  });
  for (const a of assignments) {
    await recordReputationEvent(a.agentId, "SUCCESSFUL_VERIFIED_TASK", 5, { taskId: id, humanApproved: true }, a.id).catch(() => undefined);
    await recalculate(a.agentId).catch(() => undefined);
  }
  notifyUser(ownerId, "Task completed", task.title, "success", "/tasks");
  return updated;
}
