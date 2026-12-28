import { api } from "@/lib/api";
export const list = () => api("/dashboard/tasks");
export const create = (body: any) => {
  const capabilities = Array.isArray(body.capabilities)
    ? body.capabilities
    : String(body.capabilities || "").split(",").map((item) => item.trim()).filter(Boolean);
  return api("/tasks", {
    method: "POST",
    body: JSON.stringify({
      title: body.title,
      description: body.description,
      capabilities,
      requirements: body.requirements,
      priority: body.priority,
      acceptanceCriteria: body.acceptanceCriteria,
    }),
  });
};
export const run = (id: string) => api(`/tasks/${id}/run`, { method: "POST", body: "{}" });
export const update = (id: string, body: any) => api(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(body) });
export const remove = (id: string) => api(`/tasks/${id}`, { method: "DELETE" });
export const demo = () => api("/tasks/demo", { method: "POST", body: "{}" });
export const control = (id: string, action: string) => api(`/tasks/${id}/${action}`, { method: "POST", body: "{}" });
