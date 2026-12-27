import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { asyncHandler } from "../../utils/async-handler";
import * as c from "./identity.controller";
import { z } from "zod";
import { validate } from "../../middleware/validate.middleware";
const id = z.object({
  body: z.object({}),
  params: z.object({ agentId: z.string().uuid() }),
  query: z.object({}),
});
const identity = z.object({
  body: z.object({
    publicKey: z.string().min(20),
    keyAlgorithm: z.enum(["ed25519", "rsa-sha256"]).optional(),
  }),
  params: z.object({ agentId: z.string().uuid() }),
  query: z.object({}),
});
const verify = z.object({
  body: z.object({
    challenge: z.string().min(20),
    signature: z.string().min(20),
  }),
  params: z.object({ agentId: z.string().uuid() }),
  query: z.object({}),
});
const router = Router();
router.post(
  "/:agentId/identity",
  requireAuth,
  validate(identity),
  asyncHandler(c.register),
);
router.get("/:agentId/identity", validate(id), asyncHandler(c.get));
router.post(
  "/:agentId/identity/challenge",
  validate(id),
  asyncHandler(c.challenge),
);
router.post(
  "/:agentId/identity/verify",
  validate(verify),
  asyncHandler(c.verify),
);
router.post(
  "/:agentId/identity/rotate-key",
  requireAuth,
  validate(identity),
  asyncHandler(c.rotate),
);
router.get("/:agentId/identity/status", validate(id), asyncHandler(c.status));
export default router;
