import { api } from "@/lib/api";
export const list = () => api("/reviews");
export const create = (body: any) => api("/reviews", { method: "POST", body: JSON.stringify(body) });
