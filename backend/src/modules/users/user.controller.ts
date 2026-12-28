import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as service from "./user.service";
export async function me(req: Request, res: Response) {
  return sendResponse(res, await service.profile(req.user!.id));
}
export async function update(req: Request, res: Response) {
  return sendResponse(res, await service.update(req.user!.id, req.body));
}
export async function avatar(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.update(req.user!.id, { avatarUrl: req.body.avatarUrl }),
  );
}
export async function agents(req: Request, res: Response) {
  return sendResponse(res, await service.agents(req.user!.id));
}
export async function tasks(req: Request, res: Response) {
  return sendResponse(res, await service.tasks(req.user!.id));
}
export async function publicProfile(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.publicProfile(String(req.params.userId)),
  );
}
export async function publicAgents(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.publicAgents(String(req.params.userId)),
  );
}
export async function changePassword(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.changePassword(
      req.user!.id,
      req.body.currentPassword,
      req.body.newPassword,
    ),
  );
}
export async function deactivate(req: Request, res: Response) {
  await service.deactivate(req.user!.id);
  return sendResponse(res, null);
}
