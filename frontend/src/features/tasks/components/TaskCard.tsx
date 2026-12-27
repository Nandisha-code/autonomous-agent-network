import { ArrowUpRight, Clock3 } from "lucide-react";
import { BaseCard } from "../../../components/global/cards/BaseCard";
import { StatusBadge } from "../../../components/global/data-display/StatusBadge";
import { ProgressBar } from "../../../components/global/data-display/ProgressBar";
export function TaskCard({
  title,
  description,
  status,
  priority,
  progress,
  agents,
  updatedAt,
}: {
  title: string;
  description: string;
  status: string;
  priority: string;
  progress: number;
  agents: number;
  updatedAt?: string;
}) {
  return (
    <BaseCard className="task-card">
      <div className="card-row">
        <span className={`priority-dot priority-${priority.toLowerCase()}`} />
        <StatusBadge status={status} />
        <ArrowUpRight size={16} className="card-arrow" />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      <ProgressBar value={progress} />
      <div className="task-card-footer">
        <span>
          {updatedAt ? (
            <>
              <Clock3 size={14} /> Updated{" "}
              {new Date(updatedAt).toLocaleString()}
            </>
          ) : (
            "Live task state"
          )}
        </span>
        <span>{agents ? `${agents} agents` : "Assignments pending"}</span>
      </div>
    </BaseCard>
  );
}
