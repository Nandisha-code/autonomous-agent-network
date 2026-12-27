import { Pause, Square } from "lucide-react";
import { BaseCard } from "../../../components/global/cards/BaseCard";
import { ProgressBar } from "../../../components/global/data-display/ProgressBar";
import { SecondaryButton } from "../../../components/global/buttons/SecondaryButton";
export function LiveTaskProgress({
  task,
}: {
  task: { runningTasks?: number; executions?: number } | null;
}) {
  const runningTasks = task?.runningTasks || 0;
  return (
    <BaseCard className="live-task">
      <div className="section-heading">
        <div>
          <span className="eyebrow">LIVE TASK</span>
          <h3>Live platform activity</h3>
        </div>
        <span className="live-pill">
          <i /> {runningTasks ? "Running" : "Idle"}
        </span>
      </div>
      <div className="live-progress-meta">
        <strong>{runningTasks}</strong>
        <span>running tasks</span>
      </div>
      <ProgressBar value={runningTasks ? 100 : 0} />
      <div className="live-controls">
        <span>{task?.executions || 0} active executions</span>
        <div>
          <SecondaryButton>
            <Pause size={13} /> Pause
          </SecondaryButton>
          <button className="danger-icon">
            <Square size={13} />
          </button>
        </div>
      </div>
    </BaseCard>
  );
}
