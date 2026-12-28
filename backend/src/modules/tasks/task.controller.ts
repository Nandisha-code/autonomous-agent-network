import type { Request, Response } from "express";
import { sendResponse } from "../../utils/api-response";
import * as service from "./task.service";
import * as understanding from "./task-understanding.service";
import { autoRun } from "../orchestration/workflow.service";
const id = (req: Request) => String(req.params.taskId);
export async function create(req: Request, res: Response) {
  return sendResponse(res, await service.create(req.user!.id, req.body), 201);
}
export async function list(req: Request, res: Response) {
  return sendResponse(res, await service.list(req.user!.id));
}
export async function get(req: Request, res: Response) {
  return sendResponse(res, await service.get(id(req), req.user!.id));
}
export async function update(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.update(id(req), req.user!.id, req.body),
  );
}
export async function remove(req: Request, res: Response) {
  await service.remove(id(req), req.user!.id);
  return sendResponse(res, null);
}
export async function start(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.transition(id(req), req.user!.id, "RUNNING"),
  );
}
export async function pause(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.transition(id(req), req.user!.id, "PAUSED"),
  );
}
export async function resume(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.transition(id(req), req.user!.id, "RUNNING"),
  );
}
export async function cancel(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.transition(id(req), req.user!.id, "CANCELLED"),
  );
}
export async function timeline(req: Request, res: Response) {
  return sendResponse(res, await service.timeline(id(req), req.user!.id));
}
export async function results(req: Request, res: Response) {
  return sendResponse(res, await service.results(id(req), req.user!.id));
}
export async function addResult(req: Request, res: Response) {
  return sendResponse(
    res,
    await service.addResult(id(req), req.user!.id, req.body.result),
    201,
  );
}
export async function understand(req: Request, res: Response) { return sendResponse(res, await understanding.understand(String(req.params.taskId), req.user!.id)); }

export async function demo(req: Request, res: Response) {
  const task = await service.create(req.user!.id, {
    title: "VOXORA messaging application",
    description:
      "I want to develop a VOXORA messaging application. Prepare its features, technology stack, architecture and development roadmap.",
    capabilities: [],
    priority: "HIGH",
  });
  return sendResponse(res, await autoRun(task.id, req.user!.id), 201);
}
export async function run(req: Request, res: Response) {
  return sendResponse(res, await autoRun(id(req), req.user!.id));
}
export async function stop(req: Request, res: Response) {
  const task = await service.get(id(req), req.user!.id);
  if (task && ["COMPLETED", "CANCELLED"].includes(task.status)) {
    return sendResponse(res, task);
  }
  return sendResponse(res, await service.transition(id(req), req.user!.id, "CANCELLED"));
}

export async function approve(req: Request, res: Response) {
  return sendResponse(res, await service.approve(id(req), req.user!.id));
}
