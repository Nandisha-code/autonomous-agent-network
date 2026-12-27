import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import * as c from "./assignment.controller";
import * as v from "./assignment.validation";
const r = Router();
r.use(requireAuth);
r.post(
  "/tasks/:taskId/assignments",
  validate(v.createSchema),
  asyncHandler(c.create),
);
r.get(
  "/tasks/:taskId/assignments",
  validate(v.taskSchema),
  asyncHandler(c.list),
);
r.get("/assignments/:assignmentId", validate(v.idSchema), asyncHandler(c.get));
r.patch(
  "/assignments/:assignmentId",
  validate(v.idSchema),
  asyncHandler(c.update),
);
r.post(
  "/assignments/:assignmentId/accept",
  validate(v.idSchema),
  asyncHandler(c.accept),
);
r.post(
  "/assignments/:assignmentId/reject",
  validate(v.idSchema),
  asyncHandler(c.reject),
);
r.delete(
  "/assignments/:assignmentId",
  validate(v.idSchema),
  asyncHandler(c.remove),
);
export default r;
