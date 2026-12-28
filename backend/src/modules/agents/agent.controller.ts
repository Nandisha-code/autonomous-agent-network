import type { Request, Response } from "express";
import * as service from "./agent.service";
import { sendResponse } from "../../utils/api-response";
export async function create(req: Request, res: Response) {
  return sendResponse(res, await service.create(req.user!.id, req.body), 201);
}
export async function list(req: Request, res: Response) {
  return sendResponse(res, await service.list(req.user?.id));
}
export async function get(req: Request, res: Response) {
  return sendResponse(res, await service.get(String(req.params.agentId), req.user?.id));
}
export async function update(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.update(String(req.params.agentId), req.user!.id, req.body),
  );
}
export async function remove(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.remove(String(req.params.agentId), req.user!.id),
  );
}
export async function status(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.setStatus(
      String(req.params.agentId),
      req.user!.id,
      req.body.status,
    ),
  );
}
export async function owner(req: Request, res: Response) {
  return sendResponse(res, await service.owner(String(req.params.agentId)));
}
export async function tasks(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.agentTasks(String(req.params.agentId)),
  );
}
export async function activity(req: Request, res: Response) {
  return sendResponse(res, await service.activity(String(req.params.agentId)));
}
export async function statistics(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.statistics(String(req.params.agentId)),
  );
}
