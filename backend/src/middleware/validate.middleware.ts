import type { RequestHandler } from "express";
import type { ZodTypeAny } from "zod";
import { AppError } from "../utils/app-error";

/**
 * Validate { body, params, query } against a Zod schema.
 * GET/DELETE requests have no body in Express 5 (req.body is undefined),
 * so missing parts default to {} instead of failing every GET schema that
 * declares `body: z.object({})` (this was the discovery/search 400).
 * Parsed values (defaults + coercion) are written back to the request.
 */
export const validate =
  (schema: ZodTypeAny): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse({
      body: req.body ?? {},
      params: req.params ?? {},
      query: req.query ?? {},
    });
    if (!result.success) {
      const details = result.error.issues
        .map((issue) => {
          const path = issue.path.filter((p) => p !== "body").join(".");
          return path ? `${path}: ${issue.message}` : issue.message;
        })
        .join("; ");
      return next(
        new AppError(`Validation failed — ${details}`, 400, "VALIDATION_ERROR"),
      );
    }
    const data = result.data as {
      body: unknown;
      params: unknown;
      query: unknown;
    };
    req.body = data.body;
    // req.query / req.params are getter-only in Express 5; redefine safely.
    for (const key of ["query", "params"] as const) {
      try {
        Object.defineProperty(req, key, {
          value: data[key],
          writable: true,
          configurable: true,
          enumerable: true,
        });
      } catch {
        /* keep original values if the runtime forbids redefinition */
      }
    }
    next();
  };
