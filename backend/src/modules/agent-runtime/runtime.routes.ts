import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import * as c from "./runtime.controller";
import * as v from "./runtime.validation";
const r = Router();
r.use(requireAuth);
r.post("/execute", validate(v.executeSchema), asyncHandler(c.execute));
r.get(
  "/executions/:executionId",
  validate(v.executionSchema),
  asyncHandler(c.get),
);
r.get(
  "/agents/:agentId/status",
  validate(v.agentSchema),
  asyncHandler(c.status),
);
r.post(
  "/executions/:executionId/stop",
  validate(v.executionSchema),
  asyncHandler(c.stop),
);
r.post(
  "/executions/:executionId/retry",
  validate(v.executionSchema),
  asyncHandler(c.retry),
);
r.get(
  "/executions/:executionId/logs",
  validate(v.executionSchema),
  asyncHandler(c.logs),
);
r.get(
  "/agents/:agentId/history",
  validate(v.agentSchema),
  asyncHandler(c.history),
);
export default r;
