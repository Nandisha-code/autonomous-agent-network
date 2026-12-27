import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import * as c from "./verification.controller";
import * as v from "./verification.validation";
const r = Router();
r.use(requireAuth);
r.post("/tasks/:taskId/start", validate(v.taskSchema), asyncHandler(c.start));
r.get("/tasks/:taskId", validate(v.taskSchema), asyncHandler(c.get));
r.post(
  "/assignments/:assignmentId/validate",
  validate(v.assignmentSchema),
  asyncHandler(c.validate),
);
r.post(
  "/assignments/:assignmentId/approve",
  validate(v.assignmentSchema),
  asyncHandler(c.approve),
);
r.post(
  "/assignments/:assignmentId/reject",
  validate(v.assignmentSchema),
  asyncHandler(c.reject),
);
r.get(
  "/tasks/:taskId/results",
  validate(v.taskSchema),
  asyncHandler(c.results),
);
export default r;
