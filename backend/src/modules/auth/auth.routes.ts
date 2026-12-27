import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import * as c from "./auth.controller";
import * as v from "./auth.validation";
const router = Router();

router.post("/register", validate(v.registerSchema), asyncHandler(c.register));
router.post("/login", validate(v.loginSchema), asyncHandler(c.login));
router.get("/me", requireAuth, asyncHandler(c.me));
router.post("/refresh", validate(v.tokenSchema), asyncHandler(c.refresh));
router.post("/logout", asyncHandler(c.logout));
router.post("/logout-all", requireAuth, asyncHandler(c.logoutAll));
router.post(
  "/forgot-password",
  validate(v.forgotSchema),
  asyncHandler(c.forgotPassword),
);
router.post(
  "/reset-password",
  validate(v.resetSchema),
  asyncHandler(c.resetPassword),
);
router.patch(
  "/change-password",
  requireAuth,
  validate(v.changePasswordSchema),
  asyncHandler(c.changePassword),
);
router.post(
  "/verify-email",
  validate(v.verifySchema),
  asyncHandler(c.verifyEmail),
);
router.post(
  "/resend-verification",
  requireAuth,
  asyncHandler(c.resendVerification),
);
export default router;
