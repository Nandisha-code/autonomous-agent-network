import { api } from "@/lib/api";
export const events = () => api("/security/events");
export const attack = (type: string) => api(`/security/attacks/${type}`, { method: "POST", body: "{}" });
export const resolve = (eventId: string) => api(`/security/events/${eventId}/resolve`, { method: "POST", body: "{}" });
export const suspendAgent = (agentId: string) => api(`/security/agents/${agentId}/suspend`, { method: "POST", body: "{}" });
export const restoreAgent = (agentId: string) => api(`/security/agents/${agentId}/restore`, { method: "POST", body: "{}" });
