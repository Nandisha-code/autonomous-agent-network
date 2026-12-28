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
/**
 * Team check: required items must be covered by the COMBINED deliverable,
 * not by every single agent. Each stage covers its own capability, so
 * requiring every output to contain every term made verification fail
 * for correctly-split work and left tasks stuck in "needs review".
 * Every output must still be non-empty.
 */
export function checkCombinedOutputs(task: TaskForCheck, outputs: unknown[]): OutputCheck & { emptyStages: number[] } {
  const emptyStages = outputs
    .map((output, i) => ({ output, i }))
    .filter(({ output }) => { const t = outputText(output); return !t || t === "{}" || t === "null"; })
    .map(({ i }) => i);
  const combined = outputs.map(outputText).join("\n");
  const missing = requiredTerms(task).filter((term) => !combined.includes(term));
  const passed = missing.length === 0 && emptyStages.length === 0 && outputs.length > 0;
  return {
    passed,
    missing,
    emptyStages,
    reason: passed
      ? "Combined deliverable covers all required items."
      : [
          missing.length ? `Combined deliverable is missing required items: ${missing.join(", ")}` : "",
          emptyStages.length ? `Stage(s) ${emptyStages.map((i) => i + 1).join(", ")} returned no usable output.` : "",
          !outputs.length ? "No agent outputs were produced." : "",
        ].filter(Boolean).join(" "),
  };
}
