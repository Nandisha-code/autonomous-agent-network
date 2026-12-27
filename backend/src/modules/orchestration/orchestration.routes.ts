import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import * as c from "./orchestration.controller";
import * as v from "./orchestration.validation";
import { run } from "./workflow.controller";
const r = Router();
r.use(requireAuth);
r.post("/tasks/:taskId/start", validate(v.taskSchema), asyncHandler(c.start));
r.post("/tasks/:taskId/auto-run", validate(v.taskSchema), asyncHandler(run));
r.get("/tasks/:taskId", validate(v.taskSchema), asyncHandler(c.get));
r.get("/tasks/:taskId/plan", validate(v.taskSchema), asyncHandler(c.plan));
r.post(
  "/tasks/:taskId/dispatch",
  validate(v.bodySchema),
  asyncHandler(c.dispatch),
);
r.get(
  "/tasks/:taskId/progress",
  validate(v.taskSchema),
  asyncHandler(c.progress),
);
r.post(
  "/tasks/:taskId/collect",
  validate(v.bodySchema),
  asyncHandler(c.collect),
);
r.post(
  "/tasks/:taskId/finalize",
  validate(v.bodySchema),
  asyncHandler(c.finalize),
);
export default r;
