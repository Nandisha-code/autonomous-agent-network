import { api } from "@/lib/api";
export const overview = () => api("/dashboard/overview");
export const health = () => api("/../health");
