import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as s from "./verification.service";
const t = (r: Request) => String(r.params.taskId),
  a = (r: Request) => String(r.params.assignmentId);
export const start = async (r: Request, x: Response) =>
  sendResponse(x, await s.start(t(r), r.user!.id));
export const get = async (r: Request, x: Response) =>
  sendResponse(x, await s.get(t(r), r.user!.id));
export const validate = async (r: Request, x: Response) =>
  sendResponse(x, await s.validate(a(r), r.user!.id, r.body));
export const approve = async (r: Request, x: Response) =>
  sendResponse(
    x,
    await s.decide(a(r), r.user!.id, "APPROVED", r.body.feedback),
  );
export const reject = async (r: Request, x: Response) =>
  sendResponse(
    x,
    await s.decide(a(r), r.user!.id, "REJECTED", r.body.feedback),
  );
export const results = async (r: Request, x: Response) =>
  sendResponse(x, await s.results(t(r), r.user!.id));
