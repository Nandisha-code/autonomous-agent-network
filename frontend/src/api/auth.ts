import { api } from "@/lib/api";
export const login = (body: any) => api("/auth/login", { method: "POST", body: JSON.stringify(body) });
export const register = (body: any) => api("/auth/register", { method: "POST", body: JSON.stringify(body) });
export const me = () => api("/auth/me");
