import "dotenv/config";
import crypto from "node:crypto";
import bcrypt from "bcrypt";
import { prisma } from "../src/config/database";

/**
 * Idempotent seed: demo user + the three verified demo agents with
 * Ed25519 identities and starting reputation snapshots.
 * Safe to re-run; existing rows are reused, never duplicated.
 */
const DEMO_AGENTS = [
  { name: "ProductAnalyst", agentType: "product-analysis", capabilities: ["product planning", "requirements", "research"], trust: 96 },
  { name: "TechArchitect", agentType: "architecture", capabilities: ["architecture", "system design", "technology stack"], trust: 94 },
  { name: "DevPlanner", agentType: "development-planning", capabilities: ["development planning", "roadmap", "delivery"], trust: 92 },
];

async function main() {
  const email = process.env.SEED_USER_EMAIL || "demo@agenttrust.local";
  const password = process.env.SEED_USER_PASSWORD || "demo1234";
  const owner = await prisma.user.upsert({
    where: { email },
    create: { email, name: "Nandisha Tarlagatti", passwordHash: await bcrypt.hash(password, 12), emailVerifiedAt: new Date() },
    update: {},
  });
  for (const spec of DEMO_AGENTS) {
    let agent = await prisma.agent.findFirst({ where: { ownerId: owner.id, name: spec.name }, include: { identity: true } });
    if (!agent) {
      agent = await prisma.agent.create({
        data: {
          ownerId: owner.id,
          name: spec.name,
          agentType: spec.agentType,
          description: `Verified ${spec.name} agent`,
          capabilities: spec.capabilities,
          permissions: ["read-tasks", "collaborate", "write-results"],
          status: "ACTIVE",
        },
        include: { identity: true },
      });
    }
    if (!agent.identity) {
      const { publicKey } = crypto.generateKeyPairSync("ed25519");
      await prisma.agentIdentity.create({
        data: {
          agentId: agent.id,
          publicKey: publicKey.export({ type: "spki", format: "pem" }).toString(),
          keyAlgorithm: "ed25519",
          status: "VERIFIED",
          verifiedAt: new Date(),
        },
      });
    } else if (agent.identity.status !== "VERIFIED") {
      await prisma.agentIdentity.update({
        where: { agentId: agent.id },
        data: { status: "VERIFIED", verifiedAt: new Date() },
      });
    }
    await prisma.agent.update({
      where: { id: agent.id },
      data: { status: "ACTIVE", permissions: ["read-tasks", "collaborate", "write-results"] },
    });
    const snapshot = await prisma.reputationSnapshot.findFirst({ where: { agentId: agent.id } });
    if (!snapshot) {
      await prisma.reputationSnapshot.create({
        data: { agentId: agent.id, score: spec.trust, quality: spec.trust, reviewScore: spec.trust },
      });
    }
    console.log(`seeded agent ${spec.name} (${agent.id}) trust=${spec.trust}`);
  }
  console.log(`seed complete — login: ${email} / ${password}`);
}

main()
  .catch((error) => { console.error(error); process.exit(1); })
  .finally(() => prisma.$disconnect());
