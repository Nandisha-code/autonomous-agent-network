import { api } from "@/lib/api";
export const list = () => api("/notifications");
export const markRead = (id: string) => api(`/notifications/${id}/read`, { method: "PATCH", body: "{}" });
export const markAllRead = () => api("/notifications/read-all", { method: "POST", body: "{}" });
