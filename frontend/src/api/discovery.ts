import { api } from "@/lib/api";
export const search = () => api("/discovery/search");
export const match = (taskId: string) => api("/discovery/match", { method: "POST", body: JSON.stringify({ taskId }) });
