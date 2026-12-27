import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { sendResponse } from "../../utils/api-response";
import { notifications } from "./notification.service";

const router = Router();
router.use(requireAuth);
router.get("/", (req, res) => sendResponse(res, notifications.list(req.user!.id)));
router.post("/read-all", (req, res) => sendResponse(res, notifications.markAllRead(req.user!.id)));
router.patch("/:id/read", (req, res, next) => {
  try { sendResponse(res, notifications.markRead(req.user!.id, String(req.params.id))); }
  catch (error) { next(error); }
});
export default router;
