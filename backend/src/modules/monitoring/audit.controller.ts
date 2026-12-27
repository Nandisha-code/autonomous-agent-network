import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as a from "./audit.service";
export const list = async (_r: Request, x: Response) =>
  sendResponse(x, await a.list());
export const get = async (r: Request, x: Response) =>
  sendResponse(x, await a.get(String(r.params.logId)));
export const task = async (r: Request, x: Response) =>
  sendResponse(x, await a.task(String(r.params.taskId)));
export const agent = async (r: Request, x: Response) =>
  sendResponse(x, await a.agent(String(r.params.agentId)));
export const security = async (_r: Request, x: Response) =>
  sendResponse(x, await a.security());
