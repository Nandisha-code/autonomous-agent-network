import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import * as c from "./task.controller";
import * as v from "./task.validation";
const router = Router();
router.use(requireAuth);
router.post("/", validate(v.createSchema), asyncHandler(c.create));
router.post("/demo", asyncHandler(c.demo));
router.get("/", asyncHandler(c.list));
router.get("/:taskId", validate(v.idSchema), asyncHandler(c.get));
router.patch("/:taskId", validate(v.updateSchema), asyncHandler(c.update));
router.delete("/:taskId", validate(v.idSchema), asyncHandler(c.remove));
router.post("/:taskId/start", validate(v.idSchema), asyncHandler(c.start));
router.post("/:taskId/run", validate(v.idSchema), asyncHandler(c.run));
router.post("/:taskId/approve", validate(v.idSchema), asyncHandler(c.approve));
router.post("/:taskId/stop", validate(v.idSchema), asyncHandler(c.stop));
router.post("/:taskId/understand", validate(v.idSchema), asyncHandler(c.understand));
router.post("/:taskId/pause", validate(v.idSchema), asyncHandler(c.pause));
router.post("/:taskId/resume", validate(v.idSchema), asyncHandler(c.resume));
router.post("/:taskId/cancel", validate(v.idSchema), asyncHandler(c.cancel));
router.get("/:taskId/timeline", validate(v.idSchema), asyncHandler(c.timeline));
router.get("/:taskId/results", validate(v.idSchema), asyncHandler(c.results));
router.post(
  "/:taskId/results",
  validate(v.resultSchema),
  asyncHandler(c.addResult),
);
export default router;
