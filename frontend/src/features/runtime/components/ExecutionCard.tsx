import { Activity, Terminal } from "lucide-react";
import { BaseCard } from "../../../components/global/cards/BaseCard";
import { StatusBadge } from "../../../components/global/data-display/StatusBadge";
export function ExecutionCard({
  agent,
  prompt,
  status,
}: {
  agent: string;
  prompt: string;
  status: string;
}) {
  return (
    <BaseCard className="execution-card">
      <div className="card-row">
        <span className="terminal-icon">
          <Terminal size={16} />
        </span>
        <StatusBadge status={status} />
      </div>
      <strong>{agent}</strong>
      <p>{prompt}</p>
      <span className="muted-text">
        <Activity size={13} /> Execution started 4m ago
      </span>
    </BaseCard>
  );
}
