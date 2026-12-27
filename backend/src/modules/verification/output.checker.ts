type TaskForCheck = { acceptanceCriteria: string | null; requirements: unknown };
type OutputCheck = { passed: boolean; missing: string[]; reason: string };
function outputText(output: unknown) { return typeof output === "string" ? output.toLowerCase() : JSON.stringify(output || {}).toLowerCase(); }
function requiredTerms(task: TaskForCheck) {
  const requirements = task.requirements && typeof task.requirements === "object" && !Array.isArray(task.requirements) ? task.requirements as Record<string, unknown> : {};
  const explicit = Array.isArray(requirements.requiredOutputs) ? requirements.requiredOutputs.map(String) : [];
  if (explicit.length) return explicit.map((item) => item.toLowerCase());
  const criteria = (task.acceptanceCriteria || "").toLowerCase();
  const match = criteria.match(/(?:must include|should include|include|cover)[:\s]+([^.;]+)/);
  return match ? match[1].split(/,|\band\b/).map((item) => item.trim()).filter((item) => item.length > 2) : [];
}
export function checkOutput(task: TaskForCheck, output: unknown): OutputCheck {
  const text = outputText(output);
  if (!text || text === "{}" || text === "null") return { passed: false, missing: ["non-empty output"], reason: "The agent returned no usable output." };
  const missing = requiredTerms(task).filter((term) => !text.includes(term));
  return { passed: missing.length === 0, missing, reason: missing.length ? `Output is missing required items: ${missing.join(", ")}` : "Required output checks passed." };
}
export function checkAllOutputs(task: TaskForCheck, outputs: unknown[]) { return outputs.map((output) => checkOutput(task, output)); }
