import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import * as c from "./agent.controller";
import * as v from "./agent.validation";
const router = Router();
router.post("/", requireAuth, validate(v.createSchema), asyncHandler(c.create));
router.get("/", requireAuth, asyncHandler(c.list));
router.get("/:agentId", validate(v.idSchema), asyncHandler(c.get));
router.patch(
  "/:agentId",
  requireAuth,
  validate(v.updateSchema),
  asyncHandler(c.update),
);
router.delete(
  "/:agentId",
  requireAuth,
  validate(v.idSchema),
  asyncHandler(c.remove),
);
router.patch(
  "/:agentId/status",
  requireAuth,
  validate(v.statusSchema),
  asyncHandler(c.status),
);
router.get("/:agentId/owner", validate(v.idSchema), asyncHandler(c.owner));
router.get("/:agentId/tasks", validate(v.idSchema), asyncHandler(c.tasks));
router.get(
  "/:agentId/activity",
  validate(v.idSchema),
  asyncHandler(c.activity),
);
router.get(
  "/:agentId/statistics",
  validate(v.idSchema),
  asyncHandler(c.statistics),
);
export default router;
