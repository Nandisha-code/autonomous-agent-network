import { ShieldCheck, TrendingUp } from "lucide-react";
import { BaseCard } from "../../../components/global/cards/BaseCard";
export function TrustScoreCard({ score = 0 }: { score?: number }) {
  return (
    <BaseCard className="trust-score-card">
      <div className="trust-score-ring">
        <strong>{score ? score.toFixed(1) : "—"}</strong>
        <span>/ 100</span>
      </div>
      <div>
        <span className="eyebrow">NETWORK TRUST</span>
        <h3>{score ? "Current network trust" : "Trust not calculated"}</h3>
        <p>
          <TrendingUp size={14} /> Calculated from verified outcomes
        </p>
      </div>
      <ShieldCheck className="trust-shield" size={20} />
    </BaseCard>
  );
}
