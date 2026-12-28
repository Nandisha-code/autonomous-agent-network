import crypto from "node:crypto";
import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { verifySignature } from "./signature.service";
const findAgent = async (agentId: string, ownerId?: string) => {
  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    include: { identity: true },
  });
  if (!agent || (ownerId && agent.ownerId !== ownerId))
    throw new AppError("Agent not found", 404, "NOT_FOUND");
  return agent;
};
export async function register(
  agentId: string,
  ownerId: string,
  publicKey: string,
  keyAlgorithm = "ed25519",
) {
  const agent = await findAgent(agentId, ownerId);
  if (agent.identity)
    throw new AppError(
      "Agent identity already exists; rotate the key instead",
      409,
      "IDENTITY_EXISTS",
    );
  return prisma.agentIdentity.create({
    data: { agentId, publicKey, keyAlgorithm, status: "PENDING" },
  });
}
export async function get(agentId: string) {
  const agent = await findAgent(agentId);
  if (!agent.identity)
    throw new AppError(
      "Agent identity is not registered",
      404,
      "IDENTITY_NOT_FOUND",
    );
  return agent.identity;
}
export async function challenge(agentId: string, ownerId: string) {
  const agent = await findAgent(agentId, ownerId);
  if (!agent.identity) throw new AppError("Agent identity is not registered", 404, "IDENTITY_NOT_FOUND");
  const identity = agent.identity;
  const value = crypto.randomBytes(32).toString("base64url");
  const result = await prisma.identityChallenge.create({
    data: {
      identityId: identity.id,
      challenge: value,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    },
  });
  return { challenge: result.challenge, expiresAt: result.expiresAt };
}
export async function verify(
  agentId: string,
  ownerId: string,
  signedChallenge: string,
  signature: string,
) {
  const agent = await findAgent(agentId, ownerId);
  if (!agent.identity) throw new AppError("Agent identity is not registered", 404, "IDENTITY_NOT_FOUND");
  const identity = agent.identity;
  const record = await prisma.identityChallenge.findUnique({
    where: { challenge: signedChallenge },
  });
  if (
    !record ||
    record.identityId !== identity.id ||
    record.usedAt ||
    record.expiresAt < new Date()
  )
    throw new AppError(
      "Invalid or expired identity challenge",
      400,
      "INVALID_CHALLENGE",
    );
  if (
    !verifySignature(
      identity.publicKey,
      signedChallenge,
      signature,
      identity.keyAlgorithm,
    )
  )
    throw new AppError(
      "Signature verification failed",
      401,
      "SIGNATURE_INVALID",
    );
  await prisma.$transaction([
    prisma.identityChallenge.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.agentIdentity.update({
      where: { id: identity.id },
      data: { status: "VERIFIED", verifiedAt: new Date() },
    }),
  ]);
  return { verified: true, status: "VERIFIED" };
}
export async function rotate(
  agentId: string,
  ownerId: string,
  publicKey: string,
  keyAlgorithm = "ed25519",
) {
  const agent = await findAgent(agentId, ownerId);
  if (!agent.identity)
    throw new AppError(
      "Agent identity is not registered",
      404,
      "IDENTITY_NOT_FOUND",
    );
  return prisma.agentIdentity.update({
    where: { id: agent.identity.id },
    data: {
      publicKey,
      keyAlgorithm,
      keyVersion: { increment: 1 },
      status: "PENDING",
      verifiedAt: null,
    },
  });
}
export async function status(agentId: string) {
  const identity = await get(agentId);
  return {
    status: identity.status,
    verifiedAt: identity.verifiedAt,
    keyVersion: identity.keyVersion,
    keyAlgorithm: identity.keyAlgorithm,
  };
}
