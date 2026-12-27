import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as s from "./review.service";
export const create = async (r: Request, x: Response) =>
  sendResponse(x, await s.create(r.user!.id, r.body), 201);
export const list = async (_r: Request, x: Response) =>
  sendResponse(x, await s.list());
export const get = async (r: Request, x: Response) =>
  sendResponse(x, await s.get(String(r.params.reviewId), r.user!.id));
export const agent = async (r: Request, x: Response) =>
  sendResponse(x, await s.agent(String(r.params.agentId)));
export const update = async (r: Request, x: Response) =>
  sendResponse(
    x,
    await s.update(String(r.params.reviewId), r.user!.id, r.body),
  );
export const remove = async (r: Request, x: Response) => {
  await s.remove(String(r.params.reviewId), r.user!.id);
  return sendResponse(x, null);
};
export const report = async (r: Request, x: Response) =>
  sendResponse(x, await s.report(String(r.params.reviewId), r.user!.id));
