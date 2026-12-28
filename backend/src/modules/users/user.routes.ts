import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import * as c from "./user.controller";
import * as v from "./user.validation";
const router = Router();
router.get("/me", requireAuth, asyncHandler(c.me));
router.patch(
  "/me",
  requireAuth,
  validate(v.updateSchema),
  asyncHandler(c.update),
);
router.patch(
  "/me/avatar",
  requireAuth,
  validate(v.avatarSchema),
  asyncHandler(c.avatar),
);
router.post("/me/password", requireAuth, asyncHandler(c.changePassword));
router.get("/me/agents", requireAuth, asyncHandler(c.agents));
router.get("/me/tasks", requireAuth, asyncHandler(c.tasks));
router.get("/:userId", validate(v.idSchema), asyncHandler(c.publicProfile));
router.get(
  "/:userId/agents",
  validate(v.idSchema),
  asyncHandler(c.publicAgents),
);
router.delete("/me", requireAuth, asyncHandler(c.deactivate));
export default router;
