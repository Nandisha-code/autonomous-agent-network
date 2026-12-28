import { api } from "@/lib/api";
export const auditLogs = () => api("/audit-logs");
export const overview = () => api("/monitoring/overview");
export const agents = () => api("/monitoring/agents");
export const executions = () => api("/monitoring/executions");
export const task = (taskId: string) => api(`/monitoring/tasks/${taskId}`);
export const agentActivity = (agentId: string) => api(`/monitoring/agents/${agentId}/activity`);
export const approvals = () => api("/monitoring/approvals");
