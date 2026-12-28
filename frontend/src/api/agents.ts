import { api } from "@/lib/api";
export const list = () => api("/agents");
export const create = (body: any) => api("/agents", { method: "POST", body: JSON.stringify(body) });
export const update = (id: string, body: any) => api(`/agents/${id}`, { method: "PATCH", body: JSON.stringify(body) });
export const remove = (id: string) => api(`/agents/${id}`, { method: "DELETE" });
export const setStatus = (id: string, status: "ACTIVE" | "INACTIVE") => api(`/agents/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
export const statistics = (id: string) => api(`/agents/${id}/statistics`);
