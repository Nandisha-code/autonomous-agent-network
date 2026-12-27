import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as service from "./dashboard.service";
export const overview = async (req: Request, res: Response) => sendResponse(res, await service.overview(req.user!.id));
export const agents = async (req: Request, res: Response) => sendResponse(res, await service.agents(req.user!.id));
export const tasks = async (req: Request, res: Response) => sendResponse(res, await service.tasks(req.user!.id));
export const activity = async (req: Request, res: Response) => sendResponse(res, await service.activity(req.user!.id));
