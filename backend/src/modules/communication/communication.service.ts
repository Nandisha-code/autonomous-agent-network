import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { verifySignature } from "../identity/signature.service";
import { recordPenalty } from "../security/security.service";
import { notifyUser } from "../notifications/notification.service";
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
  if (actorAgentId !== data.senderAgentId) {
    await recordPenalty(actorAgentId, "IMPERSONATION_ATTEMPT", -30, { reason: "Actor agent does not match the claimed sender", actorAgentId, claimedAgentId: data.senderAgentId });
    throw new AppError("The signing agent must match the message sender", 403, "SENDER_ACTOR_MISMATCH");
  }
  if (!data.signature) {
    await recordPenalty(actorAgentId, "IMPERSONATION_ATTEMPT", -30, { reason: "Message signature missing", claimedAgentId: data.senderAgentId });
    throw new AppError("Signed agent messages are required", 401, "MESSAGE_SIGNATURE_REQUIRED");
  }
  const agent = await prisma.agent.findUnique({ where: { id: data.senderAgentId }, include: { identity: true } });
  if (!agent || agent.ownerId !== userId) {
    await recordPenalty(actorAgentId, "IMPERSONATION_ATTEMPT", -30, { reason: "Sender agent is not owned by the authenticated user", claimedAgentId: data.senderAgentId });
    throw new AppError("You cannot send as an agent you do not own", 403, "SENDER_NOT_OWNED");
  }
  if (!agent?.identity || agent.identity.status !== "VERIFIED") throw new AppError("Agent identity is not verified", 403, "IDENTITY_NOT_VERIFIED");
  const payload = [data.taskId || "", data.senderAgentId, data.recipientAgentId || "", data.messageType || "TEXT", data.content].join("|");
  let valid = false;
  try { valid = verifySignature(agent.identity.publicKey, payload, data.signature, agent.identity.keyAlgorithm); } catch { valid = false; }
  if (!valid) {
    await recordPenalty(actorAgentId, "IMPERSONATION_ATTEMPT", -30, { reason: "Invalid message signature", claimedAgentId: data.senderAgentId });
    throw new AppError("Message signature verification failed", 401, "MESSAGE_SIGNATURE_INVALID");
  }
  const { actorAgentId: _actorAgentId, ...message } = data;
  const created = await prisma.agentMessage.create({ data: { ...message, signingKeyVersion: agent.identity.keyVersion } });
  notifyUser(userId, "Agent message sent", `A message was sent by ${agent.name}.`, "info", "/communication");
  if (data.recipientAgentId) {
    const recipient = await prisma.agent.findUnique({ where: { id: data.recipientAgentId } });
    if (recipient && recipient.ownerId !== userId) notifyUser(recipient.ownerId, "New agent message", `A message was sent to ${recipient.name}.`, "info", "/communication");
  }
  return created;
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
  const updated = await prisma.agentMessage.update({
    where: { id },
    data: { acknowledgedAt: new Date() },
  });
  notifyUser(userId, "Message acknowledged", "An agent message was acknowledged.", "success", "/communication");
  return updated;
}
