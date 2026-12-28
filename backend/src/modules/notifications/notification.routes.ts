import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { sendResponse } from "../../utils/api-response";
import { notifications } from "./notification.service";

const router = Router();
router.use(requireAuth);
router.get("/", async (req, res, next) => { try { sendResponse(res, await notifications.list(req.user!.id)); } catch (e) { next(e); } });
router.post("/read-all", async (req, res, next) => { try { sendResponse(res, await notifications.markAllRead(req.user!.id)); } catch (e) { next(e); } });
router.patch("/:id/read", async (req, res, next) => {
  try { sendResponse(res, await notifications.markRead(req.user!.id, String(req.params.id))); }
  catch (error) { next(error); }
});
export default router;
