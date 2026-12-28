import axios from "axios";
import { toast } from "react-toastify";

const configuredApiUrl = String(import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const defaultApiUrl = import.meta.env.PROD
  ? "https://startrust.onrender.com/api/v1"
  : "/api/v1";
const selectedApiUrl = import.meta.env.PROD && configuredApiUrl.startsWith("/")
  ? defaultApiUrl
  : configuredApiUrl || defaultApiUrl;
const apiBaseUrl = selectedApiUrl
  ? selectedApiUrl.endsWith("/api/v1")
    ? selectedApiUrl
    : `${selectedApiUrl}/api/v1`
  : defaultApiUrl;
const client = axios.create({ baseURL: apiBaseUrl });
client.interceptors.request.use((c) => {
  const t = localStorage.getItem("StarTrust_token");
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});

/** Extract the backend's human-readable message, never an HTTP status line. */
export function errorMessage(e: any): string {
  const data = e?.response?.data;
  return (
    data?.error?.message ||
    data?.message ||
    (e?.code === "ERR_NETWORK"
      ? "Backend not reachable. Start the backend on port 5000, then refresh."
      : undefined) ||
    e?.message?.replace(/^Request failed with status code \d+$/, "Request failed — please retry") ||
    "Something went wrong"
  );
}

export async function api<T = any>(
  path: string,
  init: { method?: string; body?: string } = {},
): Promise<T> {
  try {
    const r = await client.request({
      url: path,
      method: init.method || "GET",
      data: init.body ? JSON.parse(init.body) : undefined,
    });
    return r.data.data ?? r.data;
  } catch (e: any) {
    throw new Error(errorMessage(e));
  }
}

export function notify<T>(promise: Promise<T>, loading: string, success: string) {
  return toast.promise(promise, {
    pending: loading,
    success,
    error: { render: ({ data }: any) => data?.message || "Something went wrong" },
  });
}
export default client;
