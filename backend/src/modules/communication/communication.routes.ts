import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import * as c from "./communication.controller";
import * as v from "./communication.validation";
const r = Router();
r.use(requireAuth);
r.post("/messages", validate(v.createSchema), asyncHandler(c.create));
r.get("/tasks/:taskId/messages", validate(v.taskSchema), asyncHandler(c.task));
r.get(
  "/agents/:agentId/messages",
  validate(v.agentSchema),
  asyncHandler(c.agent),
);
r.get("/messages/:messageId", validate(v.idSchema), asyncHandler(c.get));
r.post(
  "/messages/:messageId/acknowledge",
  validate(v.idSchema),
  asyncHandler(c.acknowledge),
);
export default r;
