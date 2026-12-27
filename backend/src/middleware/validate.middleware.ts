import type { RequestHandler } from "express";
import type { ZodTypeAny } from "zod";
import { AppError } from "../utils/app-error";

export const validate =
  (schema: ZodTypeAny): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query,
    });
    if (!result.success)
      return next(new AppError("Validation failed", 400, "VALIDATION_ERROR"));
    const data = result.data as {
      body: unknown;
      params: unknown;
      query: unknown;
    };
    req.body = data.body;
    next();
  };
