import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as s from "./orchestration.service";
const id = (r: Request) => String(r.params.taskId);
export const start = async (r: Request, x: Response) =>
  sendResponse(x, await s.start(id(r), r.user!.id));
export const get = async (r: Request, x: Response) =>
  sendResponse(x, await s.get(id(r), r.user!.id));
export const plan = async (r: Request, x: Response) =>
  sendResponse(x, await s.plan(id(r), r.user!.id));
export const dispatch = async (r: Request, x: Response) =>
  sendResponse(x, await s.dispatch(id(r), r.user!.id, r.body.assignmentIds));
export const progress = async (r: Request, x: Response) =>
  sendResponse(x, await s.progress(id(r), r.user!.id));
export const collect = async (r: Request, x: Response) =>
  sendResponse(x, await s.collect(id(r), r.user!.id, r.body.output));
export const finalize = async (r: Request, x: Response) =>
  sendResponse(x, await s.finalize(id(r), r.user!.id, r.body.output));
