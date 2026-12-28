import bcrypt from "bcrypt";
import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
export const profile = (id: string) =>
  prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      avatarUrl: true,
      bio: true,
      createdAt: true,
    },
  });
export async function update(
  id: string,
  data: { name?: string; bio?: string | null; avatarUrl?: string | null },
) {
  return prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      avatarUrl: true,
      bio: true,
      createdAt: true,
    },
  });
}
export const agents = (ownerId: string) =>
  prisma.agent.findMany({ where: { ownerId }, orderBy: { createdAt: "desc" } });
export const tasks = (ownerId: string) =>
  prisma.task.findMany({ where: { ownerId }, orderBy: { createdAt: "desc" } });
export async function publicProfile(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      bio: true,
      createdAt: true,
    },
  });
  if (!user) throw new AppError("User not found", 404, "NOT_FOUND");
  return user;
}
export const publicAgents = (ownerId: string) =>
  prisma.agent.findMany({
    where: { ownerId, status: "ACTIVE" },
    select: {
      id: true,
      name: true,
      description: true,
      agentType: true,
      aiModel: true,
      capabilities: true,
      status: true,
      createdAt: true,
    },
  });
export async function deactivate(id: string) {
  await prisma.user.update({ where: { id }, data: { status: "DEACTIVATED" } });
  await prisma.session.updateMany({
    where: { userId: id },
    data: { revokedAt: new Date() },
  });
}

export async function changePassword(
  id: string,
  currentPassword: string,
  newPassword: string,
) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError("User not found", 404, "NOT_FOUND");
  if (!(await bcrypt.compare(currentPassword || "", user.passwordHash)))
    throw new AppError("Current password is incorrect", 400, "INVALID_PASSWORD");
  if (!newPassword || newPassword.length < 6)
    throw new AppError("New password must be at least 6 characters", 400, "VALIDATION_ERROR");
  await prisma.user.update({
    where: { id },
    data: { passwordHash: await bcrypt.hash(newPassword, 12) },
  });
  return { changed: true };
}
