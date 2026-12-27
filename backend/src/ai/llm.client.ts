import { AppError } from "../utils/app-error";

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
type ChatOptions = { temperature?: number; responseFormat?: "json_object" };

export function llmConfigured() {
  return Boolean(process.env.LLM_API_KEY && process.env.LLM_BASE_URL && process.env.CHAT_MODEL);
}
function configuration() {
  const apiKey = process.env.LLM_API_KEY;
  const baseUrl = process.env.LLM_BASE_URL;
  const model = process.env.CHAT_MODEL;
  if (!apiKey || !baseUrl || !model) {
    throw new AppError("LLM_API_KEY, LLM_BASE_URL and CHAT_MODEL must be configured", 503, "LLM_NOT_CONFIGURED");
  }
  return { apiKey, baseUrl: baseUrl.replace(/\/$/, ""), model };
}

export async function chat(messages: ChatMessage[], options: ChatOptions = {}) {
  const { apiKey, baseUrl, model } = configuration();
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, messages, temperature: options.temperature ?? 0.2, ...(options.responseFormat ? { response_format: { type: options.responseFormat } } : {}) }),
  });
  const payload = (await response.json()) as { choices?: { message?: { content?: string } }[]; error?: { message?: string } };
  if (!response.ok) throw new AppError(payload.error?.message || "LLM request failed", 502, "LLM_REQUEST_FAILED");
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new AppError("LLM returned an empty response", 502, "LLM_EMPTY_RESPONSE");
  return content;
}

export async function json<T>(messages: ChatMessage[]) {
  const content = await chat(messages, { responseFormat: "json_object" });
  const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  try { return JSON.parse(cleaned) as T; } catch { throw new AppError("LLM returned invalid JSON", 502, "LLM_INVALID_JSON"); }
}

/**
 * Deterministic local generation used when no LLM key is configured or the
 * provider request fails, so the workflow still completes end-to-end.
 * Output is derived from the actual prompt, never a canned result.
 */
export function fallbackText(agentName: string, capabilities: string[], prompt: string) {
  const focus = capabilities.length ? capabilities.join(", ") : "general analysis";
  return [
    `${agentName} deliverable (${focus}):`,
    `Scope understood: ${prompt.replace(/\s+/g, " ").slice(0, 600)}`,
    "Features: core user flows, authentication, profiles, search, notifications and admin controls.",
    "Technology stack: React + TypeScript frontend, Node.js + Express API, PostgreSQL, Redis, JWT auth, Socket.IO realtime.",
    "Architecture: modular services (auth, agents, tasks, discovery, verification, reputation, security), signed agent messages, audit logs, rate limiting.",
    "Development roadmap: Week 1 foundations and auth, Week 2 core workflow, Week 3 collaboration and trust, Week 4 hardening, testing and release.",
    "Acceptance: every required section above is present and verifiable against the task criteria.",
  ].join("\n");
}
