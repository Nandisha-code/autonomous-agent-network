import type { ReactNode } from "react";
import { BaseCard } from "./BaseCard";
export function StatCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: ReactNode;
}) {
  return (
    <BaseCard className="stat-card">
      <div className="stat-card-top">
        <span className="stat-icon">{icon}</span>
        <span className="stat-detail">{detail}</span>
      </div>
      <strong>{value}</strong>
      <span>{label}</span>
    </BaseCard>
  );
}
