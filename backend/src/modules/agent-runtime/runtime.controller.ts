import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as s from "./runtime.service";
const id = (r: Request) => String(r.params.executionId);
export const execute = async (r: Request, x: Response) =>
  sendResponse(x, await s.execute(r.user!.id, r.body), 201);
export const get = async (r: Request, x: Response) =>
  sendResponse(x, await s.get(id(r), r.user!.id));
export const stop = async (r: Request, x: Response) =>
  sendResponse(x, await s.stop(id(r), r.user!.id));
export const retry = async (r: Request, x: Response) =>
  sendResponse(x, await s.retry(id(r), r.user!.id));
export const logs = async (r: Request, x: Response) =>
  sendResponse(x, await s.logs(id(r), r.user!.id));
export const status = async (r: Request, x: Response) =>
  sendResponse(x, await s.agentStatus(String(r.params.agentId), r.user!.id));
export const history = async (r: Request, x: Response) =>
  sendResponse(x, await s.history(String(r.params.agentId), r.user!.id));
