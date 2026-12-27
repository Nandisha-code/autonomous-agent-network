import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { verifySignature } from "../identity/signature.service";
import { recordPenalty } from "../security/security.service";
async function ownsAgent(agentId: string, userId: string) {
  const a = await prisma.agent.findUnique({ where: { id: agentId } });
  if (!a || a.ownerId !== userId)
    throw new AppError("Agent not found", 404, "NOT_FOUND");
  return a;
}
export async function create(
  userId: string,
  data: {
    taskId?: string;
    senderAgentId: string;
    actorAgentId?: string;
    recipientAgentId?: string;
    content: string;
    messageType?: string;
    signature?: string;
  },
) {
  const actorAgentId = data.actorAgentId || data.senderAgentId;
  await ownsAgent(actorAgentId, userId);
  if (!data.signature) {
    await recordPenalty(actorAgentId, "IMPERSONATION_ATTEMPT", -30, { reason: "Message signature missing", claimedAgentId: data.senderAgentId });
    throw new AppError("Signed agent messages are required", 401, "MESSAGE_SIGNATURE_REQUIRED");
  }
  const agent = await prisma.agent.findUnique({ where: { id: data.senderAgentId }, include: { identity: true } });
  if (!agent?.identity || agent.identity.status !== "VERIFIED") throw new AppError("Agent identity is not verified", 403, "IDENTITY_NOT_VERIFIED");
  const payload = [data.taskId || "", data.senderAgentId, data.recipientAgentId || "", data.messageType || "TEXT", data.content].join("|");
  let valid = false;
  try { valid = verifySignature(agent.identity.publicKey, payload, data.signature, agent.identity.keyAlgorithm); } catch { valid = false; }
  if (!valid) {
    await recordPenalty(actorAgentId, "IMPERSONATION_ATTEMPT", -30, { reason: "Invalid message signature", claimedAgentId: data.senderAgentId });
    throw new AppError("Message signature verification failed", 401, "MESSAGE_SIGNATURE_INVALID");
  }
  const { actorAgentId: _actorAgentId, ...message } = data;
  return prisma.agentMessage.create({ data: { ...message, signingKeyVersion: agent.identity.keyVersion } });
}
export async function task(taskId: string, userId: string) {
  const t = await prisma.task.findUnique({ where: { id: taskId } });
  if (!t || t.ownerId !== userId)
    throw new AppError("Task not found", 404, "NOT_FOUND");
  return prisma.agentMessage.findMany({
    where: { taskId },
    orderBy: { createdAt: "asc" },
  });
}
export async function agent(agentId: string, userId: string) {
  await ownsAgent(agentId, userId);
  return prisma.agentMessage.findMany({
    where: { OR: [{ senderAgentId: agentId }, { recipientAgentId: agentId }] },
    orderBy: { createdAt: "asc" },
  });
}
export async function get(id: string, userId: string) {
  const m = await prisma.agentMessage.findUnique({ where: { id } });
  if (!m) throw new AppError("Message not found", 404, "NOT_FOUND");
  await ownsAgent(m.senderAgentId, userId);
  return m;
}
export async function acknowledge(id: string, userId: string) {
  await get(id, userId);
  return prisma.agentMessage.update({
    where: { id },
    data: { acknowledgedAt: new Date() },
  });
}
