import { api } from "@/lib/api";
export const leaderboard = () => api("/reputation/leaderboard");
export const profile = (agentId: string) => api(`/reputation/agents/${agentId}`);
export const history = (agentId: string) => api(`/reputation/agents/${agentId}/history`);
export const passport = (agentId: string) => api(`/reputation/agents/${agentId}/passport`);
export const recalculate = (agentId: string) => api(`/reputation/agents/${agentId}/recalculate`, { method: "POST", body: "{}" });
