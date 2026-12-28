import type { ErrorRequestHandler } from "express";
import { AppError } from "../utils/app-error";

/** Map well-known Prisma errors to actionable API errors. */
function fromPrisma(error: unknown): AppError | null {
  const e = error as { code?: string; meta?: { table?: string }; message?: string };
  if (!e || typeof e !== "object") return null;
  if (e.code === "P2021" || e.code === "P2022" || /does not exist in the current database/.test(e.message || "")) {
    const table = e.meta?.table || "a required table";
    return new AppError(
      `Database table ${table} is missing — the schema has not been migrated. ` +
        "Run `npm run db:setup` in backend/, or restart with AGENTTRUST_MODE=demo.",
      503,
      "DATABASE_NOT_MIGRATED",
    );
  }
  if (e.code === "P2002") return new AppError("A record with these unique values already exists", 409, "CONFLICT");
  if (e.code === "P2025") return new AppError("Record not found", 404, "NOT_FOUND");
  if (e.code === "P2003") return new AppError("Related record does not exist", 400, "INVALID_REFERENCE");
  return null;
}

export const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error("[API ERROR]", error);
  const appError =
    error instanceof AppError
      ? error
      : fromPrisma(error) ||
        new AppError(
          process.env.NODE_ENV === "development" && error instanceof Error
            ? error.message
            : "Internal server error",
          500,
          "INTERNAL_ERROR",
        );
  if (!res.headersSent) {
    // Top-level `message` mirrors error.message so every client (toast,
    // curl, tests) reads the same human-readable text.
    res.status(appError.statusCode).json({
      success: false,
      message: appError.message,
      error: { code: appError.code, message: appError.message },
    });
  }
};
