import { ArrowUpRight, Sparkles } from "lucide-react";
import { BaseCard } from "../../../components/global/cards/BaseCard";
import { ProgressBar } from "../../../components/global/data-display/ProgressBar";
export function AgentMatchCard({
  name,
  role,
  score,
  matches,
}: {
  name: string;
  role: string;
  score: number;
  matches: string[];
}) {
  return (
    <BaseCard className="match-card">
      <div className="match-avatar">
        <Sparkles size={17} />
      </div>
      <div className="match-main">
        <div className="card-row">
          <div>
            <strong>{name}</strong>
            <span className="muted-text">{role}</span>
          </div>
          <b className="match-score">{score}%</b>
        </div>
        <ProgressBar value={score} />
        <div className="tag-list">
          {matches.map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
      </div>
      <button className="round-arrow">
        <ArrowUpRight size={16} />
      </button>
    </BaseCard>
  );
}
