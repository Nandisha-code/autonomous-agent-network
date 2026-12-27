import { ArrowRight, Bot } from "lucide-react";
import { BaseCard } from "../../../components/global/cards/BaseCard";
import { StatusBadge } from "../../../components/global/data-display/StatusBadge";
export function AssignmentCard({
  agent,
  task,
  status,
}: {
  agent: string;
  task: string;
  status: string;
}) {
  return (
    <BaseCard className="assignment-card">
      <span className="agent-avatar small">
        <Bot size={16} />
      </span>
      <div>
        <strong>{agent}</strong>
        <span className="muted-text">{task}</span>
      </div>
      <StatusBadge status={status} />
      <ArrowRight size={15} className="muted-icon" />
    </BaseCard>
  );
}
