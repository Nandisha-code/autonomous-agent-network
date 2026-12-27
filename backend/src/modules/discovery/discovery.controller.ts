import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as service from "./discovery.service";
type ParsedInput = {
  capabilities?: string[];
  permissions?: string[];
  search?: string;
  taskId?: string;
  limit?: number;
};
const parse = (source: Record<string, unknown>): ParsedInput => ({
  capabilities:
    typeof source.capabilities === "string"
      ? source.capabilities.split(",")
      : undefined,
  permissions:
    typeof source.permissions === "string"
      ? source.permissions.split(",")
      : undefined,
  search: typeof source.search === "string" ? source.search : undefined,
  taskId: typeof source.taskId === "string" ? source.taskId : undefined,
  limit:
    typeof source.limit === "string"
      ? Number(source.limit)
      : typeof source.limit === "number"
        ? source.limit
        : undefined,
});
export async function search(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.search(parse(req.query as Record<string, unknown>)),
  );
}
export async function match(req: Request, res: Response) {
  return sendResponse(res, await service.match(req.user!.id, req.body));
}
export async function recommended(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.recommended(
      req.user!.id,
      parse(req.query as Record<string, unknown>),
    ),
  );
}
export async function capabilities(_req: Request, res: Response) {
  return sendResponse(res, await service.capabilities());
}
export async function similar(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.similar(
      String(req.params.agentId),
      req.query as { limit?: number },
    ),
  );
}
export async function refresh(req: Request, res: Response) {
  return sendResponse(res, await service.refresh(req.user!.id, req.body));
}
