import type { Request, Response } from "express";
import * as service from "./identity.service";
import { sendResponse } from "../../utils/api-response";
export async function register(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.register(
      String(req.params.agentId),
      req.user!.id,
      req.body.publicKey,
      req.body.keyAlgorithm,
    ),
    201,
  );
}
export async function get(req: Request, res: Response) {
  return sendResponse(res, await service.get(String(req.params.agentId)));
}
export async function challenge(req: Request, res: Response) {
  return sendResponse(res, await service.challenge(String(req.params.agentId), req.user!.id));
}
export async function verify(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.verify(
      String(req.params.agentId),
      req.user!.id,
      req.body.challenge,
      req.body.signature,
    ),
  );
}
export async function rotate(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.rotate(
      String(req.params.agentId),
      req.user!.id,
      req.body.publicKey,
      req.body.keyAlgorithm,
    ),
  );
}
export async function status(req: Request, res: Response) {
  return sendResponse(res, await service.status(String(req.params.agentId)));
}
