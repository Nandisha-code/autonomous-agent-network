import { CheckCircle2, ShieldCheck } from "lucide-react";
import { BaseCard } from "../../../components/global/cards/BaseCard";
import { StatusBadge } from "../../../components/global/data-display/StatusBadge";
export function VerificationCard({
  title,
  agent,
  status,
  score,
}: {
  title: string;
  agent: string;
  status: string;
  score: string;
}) {
  return (
    <BaseCard className="verification-card">
      <div className="card-row">
        <span className="verification-icon">
          <ShieldCheck size={17} />
        </span>
        <StatusBadge status={status} />
      </div>
      <h3>{title}</h3>
      <p className="muted-text">Completed by {agent}</p>
      <div className="verification-score">
        <CheckCircle2 size={16} />
        <span>Quality score</span>
        <strong>{score}</strong>
      </div>
    </BaseCard>
  );
}
