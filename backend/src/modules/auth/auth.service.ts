import bcrypt from "bcrypt";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { prisma } from "../../config/database";
import { AppError } from "../../utils/app-error";
import type { AuthTokens } from "./auth.types";

type RequestMeta = { userAgent?: string; ipAddress?: string };
type RegisterInput = { email: string; password: string; name: string };
type AuthenticatedUser = { id: string; email: string; name: string };

const getAccessSecret = () =>
  process.env.JWT_ACCESS_SECRET || "dev-access-secret";
const getRefreshSecret = () =>
  process.env.JWT_REFRESH_SECRET || "dev-refresh-secret";
const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");
const createRandomToken = () => crypto.randomBytes(32).toString("hex");

function createAuthTokens(user: AuthenticatedUser): AuthTokens {
  const accessToken = jwt.sign({ email: user.email }, getAccessSecret(), {
    subject: user.id,
    expiresIn: (process.env.JWT_ACCESS_EXPIRES_IN ||
      "15m") as jwt.SignOptions["expiresIn"],
  });
  const refreshToken = jwt.sign({}, getRefreshSecret(), {
    subject: user.id,
    expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN ||
      "30d") as jwt.SignOptions["expiresIn"],
  });
  return {
    accessToken,
    refreshToken,
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
  };
}

async function createSession(
  userId: string,
  refreshToken: string,
  meta?: RequestMeta,
) {
  await prisma.session.create({
    data: {
      userId,
      refreshTokenHash: hashToken(refreshToken),
      userAgent: meta?.userAgent,
      ipAddress: meta?.ipAddress,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });
}

export async function registerUser(input: RegisterInput, meta?: RequestMeta) {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existingUser)
    throw new AppError("Email is already registered", 409, "EMAIL_EXISTS");

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: { email: input.email, name: input.name, passwordHash },
    select: { id: true, email: true, name: true },
  });

  const tokens = createAuthTokens(user);
  await createSession(user.id, tokens.refreshToken, meta);
  return { user, ...tokens };
}

export async function loginUser(
  email: string,
  password: string,
  meta?: RequestMeta,
) {
  const user = await prisma.user.findUnique({ where: { email } });
  const isPasswordValid = user
    ? await bcrypt.compare(password, user.passwordHash)
    : false;

  if (!user || !isPasswordValid || user.status !== "ACTIVE") {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  const publicUser = { id: user.id, email: user.email, name: user.name };
  const tokens = createAuthTokens(publicUser);
  await createSession(user.id, tokens.refreshToken, meta);
  return { user: publicUser, ...tokens };
}

export async function refreshAccessToken(refreshToken: string) {
  try {
    const payload = jwt.verify(refreshToken, getRefreshSecret()) as {
      sub: string;
    };
    const session = await prisma.session.findUnique({
      where: { refreshTokenHash: hashToken(refreshToken) },
      include: { user: true },
    });

    const sessionIsValid =
      session &&
      !session.revokedAt &&
      session.expiresAt >= new Date() &&
      session.user.id === payload.sub;
    if (!sessionIsValid) throw new Error("Invalid session");

    const tokens = createAuthTokens(session.user);
    await prisma.session.update({
      where: { id: session.id },
      data: {
        refreshTokenHash: hashToken(tokens.refreshToken),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
    return tokens;
  } catch {
    throw new AppError(
      "Invalid or expired refresh token",
      401,
      "INVALID_REFRESH_TOKEN",
    );
  }
}

export async function logout(refreshToken?: string) {
  if (!refreshToken) return;
  await prisma.session.updateMany({
    where: { refreshTokenHash: hashToken(refreshToken) },
    data: { revokedAt: new Date() },
  });
}

export async function logoutAllSessions(userId: string) {
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getCurrentUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      avatarUrl: true,
      bio: true,
      emailVerifiedAt: true,
      createdAt: true,
    },
  });
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return undefined;

  const rawToken = createRandomToken();
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });
  return rawToken;
}

export async function resetPassword(rawToken: string, newPassword: string) {
  const token = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
  });
  if (!token || token.usedAt || token.expiresAt < new Date()) {
    throw new AppError(
      "Invalid or expired reset token",
      400,
      "INVALID_RESET_TOKEN",
    );
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.$transaction([
    prisma.user.update({ where: { id: token.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({
      where: { id: token.id },
      data: { usedAt: new Date() },
    }),
    prisma.session.updateMany({
      where: { userId: token.userId },
      data: { revokedAt: new Date() },
    }),
  ]);
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  const isPasswordValid = user
    ? await bcrypt.compare(currentPassword, user.passwordHash)
    : false;
  if (!user || !isPasswordValid)
    throw new AppError(
      "Current password is incorrect",
      400,
      "INVALID_PASSWORD",
    );

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await bcrypt.hash(newPassword, 12) },
  });
  await logoutAllSessions(userId);
}

export async function createEmailVerification(userId: string) {
  const rawToken = createRandomToken();
  await prisma.emailVerificationToken.create({
    data: {
      userId,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });
  return rawToken;
}

export async function verifyEmail(rawToken: string) {
  const token = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
  });
  if (!token || token.usedAt || token.expiresAt < new Date()) {
    throw new AppError(
      "Invalid or expired verification token",
      400,
      "INVALID_VERIFICATION_TOKEN",
    );
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: token.userId },
      data: { emailVerifiedAt: new Date() },
    }),
    prisma.emailVerificationToken.update({
      where: { id: token.id },
      data: { usedAt: new Date() },
    }),
  ]);
}
