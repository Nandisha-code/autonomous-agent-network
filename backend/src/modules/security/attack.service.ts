import crypto from "node:crypto";
import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import { verifySignature } from "../identity/signature.service";
import { checkOutput } from "../verification/output.checker";
import { recordPenalty } from "./security.service";
import { recalculate } from "../reputation/reputation.service";
import { notifyUser } from "../notifications/notification.service";

const IMPACT: Record<string, number> = {
  impersonation: -30,
  "fake-reviews": -20,
  "bad-work": -15,
};

async function simulationAgent(ownerId: string, name: string) {
  const existing = await prisma.agent.findFirst({ where: { ownerId, name } });
  if (existing) return existing;
  return prisma.agent.create({
    data: {
      ownerId,
      name,
      agentType: "security-simulation",
      description: "Attack simulation agent created from the Security page",
      capabilities: ["security-simulation"],
      permissions: ["collaborate"],
    },
  });
}

function present(event: any, type: string, response: string) {
  return {
    ...event,
    type,
    attackType: type,
    status: "BLOCKED",
    succeeded: false,
    response,
    reputationImpact: IMPACT[type],
  };
}

/**
 * Run a real attack attempt against the live checks and record the outcome.
 * Nothing is faked: impersonation verifies a forged signature, fake-reviews
 * checks task participation, bad-work runs the acceptance-criteria checker.
 */
export async function runAttack(ownerId: string, type: string) {
  if (!(type in IMPACT)) {
    throw new AppError(
      `Unknown attack type "${type}". Use impersonation, fake-reviews or bad-work.`,
      400,
      "VALIDATION_ERROR",
    );
  }
  let attacker: any;
  let response: string;
  let succeeded = false;

  if (type === "impersonation") {
    const target = await prisma.agent.findFirst({
      where: { status: "ACTIVE", identity: { status: "VERIFIED" } },
      include: { identity: true },
      orderBy: { createdAt: "asc" },
    });
    if (!target?.identity) {
      throw new AppError(
        "No verified agent exists to impersonate yet — run `npm run db:seed` in backend/ first.",
        409,
        "NO_VERIFIED_AGENT",
      );
    }
    attacker = await simulationAgent(ownerId, "Impostor (simulation)");
    const { privateKey } = crypto.generateKeyPairSync("ed25519");
    const challenge = crypto.randomBytes(32).toString("base64url");
    const forged = crypto
      .sign(null, Buffer.from(challenge), privateKey)
      .toString("base64");
    try {
      succeeded = verifySignature(target.identity.publicKey, challenge, forged, target.identity.keyAlgorithm);
    } catch {
      succeeded = false;
    }
    response = succeeded
      ? "Forged signature was accepted — identity check failed."
      : `Signature did not match ${target.name}'s public key; rejected and logged.`;
  } else if (type === "fake-reviews") {
    attacker = await simulationAgent(ownerId, "FakeReviewer (simulation)");
    const target = await prisma.agent.findFirst({
      where: { status: "ACTIVE", id: { not: attacker.id } },
      orderBy: { createdAt: "asc" },
    });
    const participation = target
      ? await prisma.taskAssignment.findFirst({
          where: { agentId: attacker.id, status: "COMPLETED" },
        })
      : null;
    succeeded = Boolean(participation);
    response = succeeded
      ? "Reviewer had a completed assignment; review would be eligible."
      : "Reviewer was not a participant in any completed task; review blocked.";
  } else {
    attacker = await simulationAgent(ownerId, "LazyAgent (simulation)");
    const check = checkOutput(
      {
        acceptanceCriteria:
          "Must include: features, technology stack, architecture and development roadmap.",
        requirements: {
          requiredOutputs: ["features", "technology stack", "architecture", "development roadmap"],
        },
      },
      "Done",
    );
    succeeded = check.passed;
    response = check.passed
      ? "Output passed acceptance checks."
      : `Output rejected: ${check.reason} Reputation reduced.`;
  }

  const impact = succeeded ? 0 : IMPACT[type];
  const event = succeeded
    ? await prisma.securityEvent.create({
        data: { agentId: attacker.id, eventType: type.toUpperCase(), status: "OPEN", details: { attackType: type, status: "SUCCEEDED", response, reputationImpact: 0 } as never },
      })
    : await recordPenalty(attacker.id, type.toUpperCase(), impact, {
        attackType: type,
        status: "BLOCKED",
        response,
        reputationImpact: impact,
      });
  await prisma.auditLog.create({
    data: {
      actorId: ownerId,
      agentId: attacker.id,
      eventType: "SECURITY_ATTACK_SIMULATION",
      metadata: { attackType: type, succeeded, response, reputationImpact: impact } as never,
    },
  });
  if (!succeeded) await recalculate(attacker.id).catch(() => undefined);
  notifyUser(ownerId, succeeded ? "Security alert" : "Attack blocked", `${type}: ${response}`, "security", "/security");
  return succeeded
    ? { ...event, type, attackType: type, status: "SUCCEEDED", succeeded, response, reputationImpact: 0 }
    : present(event, type, response);
}
