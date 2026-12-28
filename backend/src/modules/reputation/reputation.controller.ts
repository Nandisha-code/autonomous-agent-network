import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as s from "./reputation.service";
const id = (r: Request) => String(r.params.agentId);
export const profile = async (r: Request, x: Response) =>
  sendResponse(x, await s.profile(id(r)));
export const score = async (r: Request, x: Response) =>
  sendResponse(x, await s.score(id(r)));
export const history = async (r: Request, x: Response) =>
  sendResponse(x, await s.history(id(r)));
export const passport = async (r: Request, x: Response) =>
  sendResponse(x, await s.passport(id(r)));
export const leaderboard = async (_r: Request, x: Response) =>
  sendResponse(x, await s.leaderboard());
export const badges = async (r: Request, x: Response) =>
  sendResponse(x, await s.badges(id(r)));
export const recalculate = async (r: Request, x: Response) =>
  sendResponse(x, await s.recalculate(id(r)));
