import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as s from "./assignment.service";
const taskId = (r: Request) => String(r.params.taskId);
const assignmentId = (r: Request) => String(r.params.assignmentId);
export const create = async (r: Request, x: Response) =>
  sendResponse(x, await s.create(taskId(r), r.user!.id, r.body), 201);
export const list = async (r: Request, x: Response) =>
  sendResponse(x, await s.list(taskId(r), r.user!.id));
export const get = async (r: Request, x: Response) =>
  sendResponse(x, await s.get(assignmentId(r), r.user!.id));
export const update = async (r: Request, x: Response) =>
  sendResponse(x, await s.update(assignmentId(r), r.user!.id, r.body));
export const accept = async (r: Request, x: Response) =>
  sendResponse(x, await s.respond(assignmentId(r), r.user!.id, "ACCEPTED"));
export const reject = async (r: Request, x: Response) =>
  sendResponse(x, await s.respond(assignmentId(r), r.user!.id, "REJECTED"));
export const remove = async (r: Request, x: Response) => {
  await s.remove(assignmentId(r), r.user!.id);
  return sendResponse(x, null);
};
