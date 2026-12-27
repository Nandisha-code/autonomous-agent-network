import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import { autoRun } from "./workflow.service";
export const run = async (req: Request, res: Response) => sendResponse(res, await autoRun(String(req.params.taskId), req.user!.id), 202);
