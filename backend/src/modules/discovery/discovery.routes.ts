import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import * as c from "./discovery.controller";
import * as v from "./discovery.validation";
const router = Router();
router.use(requireAuth);
router.get("/search", validate(v.searchSchema), asyncHandler(c.search));
router.post("/match", validate(v.matchSchema), asyncHandler(c.match));
router.get(
  "/recommended",
  validate(v.recommendedSchema),
  asyncHandler(c.recommended),
);
router.get(
  "/capabilities",
  validate(v.searchSchema),
  asyncHandler(c.capabilities),
);
router.get(
  "/agents/:agentId/similar",
  validate(v.similarSchema),
  asyncHandler(c.similar),
);
router.post("/refresh", validate(v.refreshSchema), asyncHandler(c.refresh));
export default router;
