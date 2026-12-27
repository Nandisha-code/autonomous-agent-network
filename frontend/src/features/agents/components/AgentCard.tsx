import { Bot, MoreHorizontal, ShieldCheck } from "lucide-react";
import { BaseCard } from "../../../components/global/cards/BaseCard";
import { StatusBadge } from "../../../components/global/data-display/StatusBadge";
export function AgentCard({
  name,
  type,
  capabilities,
  score,
  status = "ACTIVE",
}: {
  name: string;
  type: string;
  capabilities: string[];
  score: number;
  status?: string;
}) {
  return (
    <BaseCard className="agent-card">
      <div className="card-row">
        <span className="agent-avatar">
          <Bot size={19} />
        </span>
        <button className="dots">
          <MoreHorizontal size={16} />
        </button>
      </div>
      <div className="agent-title">
        <strong>{name}</strong>
        <StatusBadge status={status} />
      </div>
      <span className="muted-text">{type}</span>
      <div className="tag-list">
        {capabilities.map((cap) => (
          <span key={cap}>{cap}</span>
        ))}
      </div>
      <div className="agent-card-footer">
        <span>
          <ShieldCheck size={14} />{" "}
          {score > 0 ? `${score} trust` : "Trust pending"}
        </span>
        <span className="agent-live-dot">● Online</span>
      </div>
    </BaseCard>
  );
}
