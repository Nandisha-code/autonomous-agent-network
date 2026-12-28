import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as s from "./monitoring.service";
const t = (r: Request) => String(r.params.taskId),
  a = (r: Request) => String(r.params.agentId);
export const overview = async (_r: Request, x: Response) =>
  sendResponse(x, await s.overview());
export const agents = async (_r: Request, x: Response) =>
  sendResponse(x, await s.agents());
export const task = async (r: Request, x: Response) =>
  sendResponse(x, await s.taskDetails(t(r), r.user!.id));
export const activity = async (r: Request, x: Response) =>
  sendResponse(x, await s.activity(a(r), r.user!.id));
export const pause = async (r: Request, x: Response) =>
  sendResponse(x, await s.control(t(r), r.user!.id, "PAUSED"));
export const resume = async (r: Request, x: Response) =>
  sendResponse(x, await s.control(t(r), r.user!.id, "RUNNING"));
export const stop = async (r: Request, x: Response) =>
  sendResponse(x, await s.control(t(r), r.user!.id, "CANCELLED"));
export const approvals = async (_r: Request, x: Response) =>
  sendResponse(x, await s.approvals());
export const executions = async (r: Request, x: Response) =>
  sendResponse(x, await s.executions(r.user!.id));
