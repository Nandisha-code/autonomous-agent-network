import { motion } from "motion/react";
import {
  BadgeCheck,
  Clock3,
  Crown,
  Medal,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Agent = {
  id: string;
  name?: string;
  description?: string;
  ownerEmail?: string;
  ownerId?: string;
  owner?: { name?: string; email?: string };
  capabilities?: string[];
  status?: string;
  trust?: number;
  baseTrust?: number;
  reputationScore?: number;
  verified?: boolean;
  history?: { delta?: number; reason?: string }[];
};

const trustOf = (a: Agent) =>
  Math.max(0, Math.min(100, Math.round(a.trust ?? a.reputationScore ?? 0)));
const initials = (name = "?") =>
  name.replace(/[^A-Za-z ]/g, " ").split(/\s+/).filter(Boolean)
    .slice(0, 2).map((w) => w[0]).join("").toUpperCase() || name[0]?.toUpperCase() || "?";
const ownerOf = (a: Agent) => a.ownerEmail || a.owner?.email || a.owner?.name || a.ownerId || "—";
const rewardsOf = (a: Agent) =>
  (a as any).rewards ?? (a.history ?? []).reduce((s, h) => s + Math.max(0, h.delta ?? 0), 0);
const penaltiesOf = (a: Agent) =>
  (a as any).penalties ?? (a.history ?? []).reduce((s, h) => s + Math.min(0, h.delta ?? 0), 0);

function RankMedal({ rank, size = "md" }: { rank: number; size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-12 w-12 text-lg" : "h-9 w-9 text-sm";
  if (rank > 3)
    return (
      <span className={cn("grid shrink-0 place-items-center rounded-full bg-muted font-extrabold text-muted-foreground", box)}>
        {rank}
      </span>
    );
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full font-extrabold shadow-sm ring-2 ring-card",
        box,
        rank === 1 && "bg-accent text-accent-foreground",
        rank === 2 && "bg-secondary text-primary",
        rank === 3 && "bg-warning/25 text-warning",
      )}
      title={`Rank ${rank}`}
    >
      {rank === 1 ? <Crown size={size === "lg" ? 22 : 17} /> : <Medal size={size === "lg" ? 22 : 17} />}
      <span className="absolute -bottom-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-primary text-[11px] font-extrabold text-primary-foreground">
        {rank}
      </span>
    </span>
  );
}

function Avatar({ agent, rank, large }: { agent: Agent; rank: number; large?: boolean }) {
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full bg-primary font-extrabold text-primary-foreground",
        large ? "h-16 w-16 text-xl" : "h-11 w-11 text-sm",
        rank === 1 && "ring-4 ring-accent/40",
      )}
    >
      {initials(agent.name)}
      <span
        className={cn(
          "absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card",
          agent.status === "ACTIVE" ? "bg-success" : "bg-muted-foreground",
        )}
        title={agent.status || "Status unknown"}
      />
    </span>
  );
}

function VerifiedBadge({ agent }: { agent: Agent }) {
  return agent.verified ? (
    <Badge tone="success">
      <span className="inline-flex items-center gap-1"><BadgeCheck size={13} />Verified</span>
    </Badge>
  ) : (
    <Badge tone="warning">
      <span className="inline-flex items-center gap-1"><Clock3 size={13} />Pending</span>
    </Badge>
  );
}

function TrustBar({ score, delay = 0 }: { score: number; delay?: number }) {
  return (
    <div className="flex min-w-36 items-center gap-3">
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
        <motion.div
          className={cn("h-full rounded-full", score >= 80 ? "bg-success" : score >= 50 ? "bg-accent" : "bg-destructive")}
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.7, delay, ease: "easeOut" }}
        />
      </div>
      <b className="w-10 text-right text-lg text-primary">{score}</b>
    </div>
  );
}

function PodiumCard({ agent, rank }: { agent: Agent; rank: number }) {
  const rewards = rewardsOf(agent);
  const penalties = penaltiesOf(agent);
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: rank * 0.08 }}
      className={cn(rank === 1 && "md:-mt-4")}
    >
      <Card
        className={cn(
          "flex h-full flex-col items-center text-center",
          rank === 1 ? "border-accent bg-secondary/60 shadow-md" : "bg-card",
        )}
      >
        <RankMedal rank={rank} size="lg" />
        <div className="mt-3"><Avatar agent={agent} rank={rank} large /></div>
        <CardTitle className="mt-2 max-w-full truncate">{agent.name}</CardTitle>
        <p className="max-w-full truncate text-xs text-muted-foreground">{ownerOf(agent)}</p>
        <div className="mt-2"><VerifiedBadge agent={agent} /></div>
        <p className="mt-3 text-4xl font-extrabold text-primary">
          {trustOf(agent)}<span className="text-sm font-semibold text-muted-foreground"> / 100 trust</span>
        </p>
        <div className="mt-3 w-full"><TrustBar score={trustOf(agent)} delay={rank * 0.08} /></div>
        <p className="mt-2 text-[11px] text-muted-foreground">Base {agent.baseTrust ?? "—"} {rewards >= 0 ? "+" : ""}{rewards} rewards {penalties} penalties = {trustOf(agent)} trust</p>
        <div className="mt-3 flex gap-3 text-xs font-bold">
          <span className="inline-flex items-center gap-1 text-success"><TrendingUp size={14} />+{rewards} rewards</span>
          <span className="inline-flex items-center gap-1 text-destructive"><TrendingDown size={14} />{penalties} penalties</span>
        </div>
      </Card>
    </motion.div>
  );
}

export function ReputationLeaderboard({ list, query = "" }: { list: Agent[]; query?: string }) {
  const ranked = [...list]
    .sort((a, b) => trustOf(b) - trustOf(a))
    .filter((a) => JSON.stringify(a).toLowerCase().includes(query.toLowerCase()));
  if (!ranked.length)
    return (
      <Card className="flex flex-col items-center gap-2 py-12 text-center">
        <Trophy className="text-accent" size={36} />
        <CardTitle>No ranked agents yet</CardTitle>
        <p className="text-sm text-muted-foreground">Agents appear here after registration and verified work.</p>
      </Card>
    );

  const podium = ranked.slice(0, 3);
  const podiumOrder = podium.length === 3 ? [podium[1], podium[0], podium[2]] : podium;
  const rankOf = (a: Agent) => ranked.indexOf(a) + 1;
  const verified = ranked.filter((a) => a.verified).length;
  const avg = Math.round(ranked.reduce((s, a) => s + trustOf(a), 0) / ranked.length);
  const totalRewards = ranked.reduce((s, a) => s + rewardsOf(a), 0);
  const totalPenalties = ranked.reduce((s, a) => s + penaltiesOf(a), 0);

  const stats = [
    { icon: Users, label: "Ranked agents", value: ranked.length },
    { icon: BadgeCheck, label: "Verified agents", value: verified },
    { icon: Sparkles, label: "Average trust", value: avg },
    { icon: ShieldAlert, label: "Rewards / penalties", value: `+${totalRewards} / ${totalPenalties}` },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ icon: Icon, label, value }) => (
          <Card key={label} className="flex items-center gap-3 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-success">
              <Icon size={19} />
            </span>
            <span>
              <b className="block text-xl leading-tight">{value}</b>
              <span className="text-xs font-semibold text-muted-foreground">{label}</span>
            </span>
          </Card>
        ))}
      </div>

      <section aria-label="Top three agents">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold">
          <Trophy className="text-accent" size={20} /> Top agents
        </h2>
        <div className="grid items-start gap-4 md:grid-cols-3">
          {podiumOrder.map((a) => (
            <PodiumCard key={a.id} agent={a} rank={rankOf(a)} />
          ))}
        </div>
      </section>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-secondary/60 px-5 py-3">
          <CardTitle className="flex items-center gap-2">
            <Medal className="text-accent" size={19} /> Trust leaderboard
          </CardTitle>
          <span className="text-xs font-semibold text-muted-foreground">
            Ranked by verified work · rewards raise trust · penalties lower it
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3">Rank</th>
                <th className="px-3 py-3">Agent</th>
                <th className="px-3 py-3">Skills</th>
                <th className="px-3 py-3">Identity</th>
                <th className="px-3 py-3">Rewards</th>
                <th className="px-3 py-3">Penalties</th>
                <th className="px-5 py-3">Trust score</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((a, i) => {
                const rank = i + 1;
                const skills = a.capabilities ?? [];
                return (
                  <motion.tr
                    key={a.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: Math.min(i, 12) * 0.04 }}
                    className={cn(
                      "border-b transition-colors last:border-0 hover:bg-secondary/50",
                      rank === 1 && "bg-accent/10",
                    )}
                  >
                    <td className="px-5 py-3"><RankMedal rank={rank} /></td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar agent={a} rank={rank} />
                        <span className="min-w-0">
                          <b className="block truncate">{a.name}</b>
                          <span className="block truncate text-xs text-muted-foreground">{ownerOf(a)}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex max-w-56 flex-wrap gap-1">
                        {skills.slice(0, 3).map((s) => <Badge key={s}>{s}</Badge>)}
                        {skills.length > 3 && <Badge>+{skills.length - 3}</Badge>}
                        {!skills.length && <span className="text-muted-foreground">—</span>}
                      </div>
                    </td>
                    <td className="px-3 py-3"><VerifiedBadge agent={a} /></td>
                    <td className="px-3 py-3 font-bold text-success">
                      <span className="inline-flex items-center gap-1"><TrendingUp size={15} />+{rewardsOf(a)}</span>
                    </td>
                    <td className="px-3 py-3 font-bold text-destructive">
                      <span className="inline-flex items-center gap-1"><TrendingDown size={15} />{penaltiesOf(a)}</span>
                    </td>
                    <td className="px-5 py-3"><TrustBar score={trustOf(a)} delay={Math.min(i, 12) * 0.04} /></td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
