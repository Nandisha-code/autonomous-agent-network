import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../config/database";
import { AppError } from "../utils/app-error";

export const requireAuth: RequestHandler = async (req, _res, next) => {
  try {
    const token = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.slice(7)
      : undefined;
    if (!token)
      return next(new AppError("Authentication required", 401, "UNAUTHORIZED"));
    const payload = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET || "dev-access-secret",
    ) as { sub: string; email: string };
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, status: true },
    });
    if (!user || user.status !== "ACTIVE")
      return next(new AppError("Account is unavailable", 401, "UNAUTHORIZED"));
    req.user = { id: user.id, email: user.email };
    next();
  } catch {
    next(new AppError("Invalid or expired access token", 401, "UNAUTHORIZED"));
  }
};
