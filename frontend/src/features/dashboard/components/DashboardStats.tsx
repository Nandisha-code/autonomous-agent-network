import { Activity, Bot, CheckCircle2, ShieldCheck } from "lucide-react";
import { StatCard } from "../../../components/global/cards/StatCard";
export function DashboardStats({
  stats,
}: {
  stats: {
    activeAgents: number;
    runningTasks: number;
    completedTasks: number;
    trustScore: number;
    securityIncidents?: number;
  };
}) {
  return (
    <div className="stats-grid">
      <StatCard
        icon={<Bot size={17} />}
        label="Active agents"
        value={String(stats.activeAgents)}
        detail="Currently available"
      />
      <StatCard
        icon={<Activity size={17} />}
        label="Running tasks"
        value={String(stats.runningTasks)}
        detail="Live now"
      />
      <StatCard
        icon={<CheckCircle2 size={17} />}
        label="Verified outcomes"
        value={String(stats.completedTasks)}
        detail="Verified outcomes"
      />
      <StatCard
        icon={<ShieldCheck size={17} />}
        label="Network trust"
        value={stats.trustScore ? stats.trustScore.toFixed(1) : "—"}
        detail={
          stats.securityIncidents
            ? `${stats.securityIncidents} open incidents`
            : "No open incidents"
        }
      />
    </div>
  );
}
