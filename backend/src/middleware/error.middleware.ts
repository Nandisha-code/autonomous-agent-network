import type { ErrorRequestHandler } from "express";
import { AppError } from "../utils/app-error";

export const errorMiddleware: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next,
) => {
  console.error("[API ERROR]", error);

  const isKnownError = error instanceof AppError;
  const appError = isKnownError
    ? error
    : new AppError(
        process.env.NODE_ENV === "development" && error instanceof Error
          ? error.message
          : "Internal server error",
        500,
        "INTERNAL_ERROR",
      );

  if (!res.headersSent) {
    res.status(appError.statusCode).json({
      success: false,
      error: { code: appError.code, message: appError.message },
    });
  }
};
