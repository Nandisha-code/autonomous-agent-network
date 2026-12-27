import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as s from "./communication.service";
export const create = async (r: Request, x: Response) =>
  sendResponse(x, await s.create(r.user!.id, r.body), 201);
export const task = async (r: Request, x: Response) =>
  sendResponse(x, await s.task(String(r.params.taskId), r.user!.id));
export const agent = async (r: Request, x: Response) =>
  sendResponse(x, await s.agent(String(r.params.agentId), r.user!.id));
export const get = async (r: Request, x: Response) =>
  sendResponse(x, await s.get(String(r.params.messageId), r.user!.id));
export const acknowledge = async (r: Request, x: Response) =>
  sendResponse(x, await s.acknowledge(String(r.params.messageId), r.user!.id));
