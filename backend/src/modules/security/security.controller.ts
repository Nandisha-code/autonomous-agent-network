import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as s from "./security.service";
import { runAttack } from "./attack.service";
export const events = async (_r: Request, x: Response) =>
  sendResponse(x, await s.events());
export const event = async (r: Request, x: Response) =>
  sendResponse(x, await s.event(String(r.params.eventId)));
export const verifyIdentity = async (r: Request, x: Response) =>
  sendResponse(x, await s.verifyIdentity(r.body.agentId));
export const checkReview = async (r: Request, x: Response) =>
  sendResponse(x, await s.checkReview(r.body));
export const checkOutput = async (r: Request, x: Response) =>
  sendResponse(x, await s.checkOutput(r.body));
export const resolve = async (r: Request, x: Response) =>
  sendResponse(x, await s.resolve(String(r.params.eventId)));
export const suspend = async (r: Request, x: Response) =>
  sendResponse(x, await s.suspend(String(r.params.agentId)));
export const restore = async (r: Request, x: Response) =>
  sendResponse(x, await s.restore(String(r.params.agentId)));
export const attack = async (r: Request, x: Response) =>
  sendResponse(x, await runAttack(r.user!.id, String(r.params.type)));
