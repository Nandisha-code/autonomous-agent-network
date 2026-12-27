import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import { AppError } from "../../utils/app-error";
import * as authService from "./auth.service";

const requestMeta = (req: Request) => ({
    userAgent: req.get("user-agent"),
    ipAddress: req.ip,
});

const getRefreshToken = (req: Request): string | undefined =>
    req.body.refreshToken || req.body.token;

export async function register(req: Request, res: Response) {
    const user = await authService.registerUser(req.body, requestMeta(req));
    return sendResponse(res, user, 201, "User registered successfully");
}

export async function login(req: Request, res: Response) {
    const session = await authService.loginUser(
        req.body.email,
        req.body.password,
        requestMeta(req),
    );
    return sendResponse(res, session, 200, "Login successful");
}

export async function me(req: Request, res: Response) {
    const user = await authService.getCurrentUser(req.user!.id);
    return sendResponse(res, user, 200, "User profile retrieved successfully");
}

export async function refresh(req: Request, res: Response) {
    const token = getRefreshToken(req);
    if (!token)
        throw new AppError("Refresh token is required", 400, "TOKEN_REQUIRED");
    const tokens = await authService.refreshAccessToken(token);
    return sendResponse(res, tokens, 200, "Access token refreshed successfully");
}

export async function logout(req: Request, res: Response) {
    await authService.logout(getRefreshToken(req));
    return sendResponse(res, null, 200, "Logged out successfully");
}

export async function logoutAll(req: Request, res: Response) {
    await authService.logoutAllSessions(req.user!.id);
    return sendResponse(res, null, 200, "All sessions logged out successfully");
}

export async function forgotPassword(req: Request, res: Response) {
    const token = await authService.requestPasswordReset(req.body.email);
    const data =
        process.env.NODE_ENV === "production"
            ? { message: "If the account exists, a reset email will be sent" }
            : {
                message: "If the account exists, a reset email will be sent",
                resetToken: token,
            };
    return sendResponse(res, data, 200, "Password reset request processed");
}

export async function resetPassword(req: Request, res: Response) {
    await authService.resetPassword(req.body.token, req.body.password);
    return sendResponse(res, null, 200, "Password reset successfully");
}

export async function changePassword(req: Request, res: Response) {
    await authService.changePassword(
        req.user!.id,
        req.body.currentPassword,
        req.body.newPassword,
    );
    return sendResponse(res, null, 200, "Password changed successfully");
}

export async function verifyEmail(req: Request, res: Response) {
    await authService.verifyEmail(req.body.token);
    return sendResponse(res, null, 200, "Email verified successfully");
}

export async function resendVerification(req: Request, res: Response) {
    const token = await authService.createEmailVerification(req.user!.id);
    return sendResponse(
        res,
        process.env.NODE_ENV === "production"
            ? { message: "Verification email sent" }
            : { message: "Verification email sent", verificationToken: token },
        200,
        "Verification email request processed",
    );
}
