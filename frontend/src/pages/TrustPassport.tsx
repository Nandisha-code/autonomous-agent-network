import { useEffect, useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { Award, Check, Copy, Fingerprint, RefreshCw, TriangleAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { agentsApi, reputationApi } from "@/api";

import type { PageProps } from "./types";
import { arr } from "./types";
import PassportCard from "@/components/PassportCard";

const idOf = (a: any) => a?.id || a?.agentId;
const date = (v: any) => v ? new Date(v).toLocaleDateString(undefined, { dateStyle: "medium" }) : "—";
const label = (v: string) => String(v || "Activity").replace(/_/g, " ").toLowerCase().replace(/^./, c => c.toUpperCase());
const card = "rounded-xl border bg-card p-3";
const columns = (min: number) => ({ display: "grid", gap: 12, gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))` });
const Empty = ({ text }: { text: string }) => <p className="rounded-xl bg-secondary p-3 text-sm text-muted-foreground">{text}</p>;

export default function TrustPassport({ data, onAction, agentId, onClose }: PageProps & { agentId: string; onClose: () => void }) {
  const [tab, setTab] = useState("History");
  const agents: any[] = arr(data.reputation).filter(idOf);
  const [history, setHistory] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const agent = agents.find(a => idOf(a) === agentId);
  const id = idOf(agent);

  useEffect(() => {
    setHistory([]); setStats({});
    if (!id) return;
    let active = true;
    Promise.allSettled([reputationApi.history(id), agentsApi.statistics(id)]).then(([h, s]) => {
      if (!active) return;
      if (h.status === "fulfilled") setHistory([...arr(h.value)].sort((a: any, b: any) => +new Date(a.createdAt || 0) - +new Date(b.createdAt || 0)));
      if (s.status === "fulfilled") setStats(s.value || {});
    });
    return () => { active = false; };
  }, [id]);

  if (!agent) return <div className="text-center text-sm"><p className="mb-3">No passport available for this agent.</p><Button size="sm" variant="outline" onClick={onClose}>Close</Button></div>;

  const score = Number(agent.trust ?? agent.reputationScore ?? agent.score ?? 0);
  const rating = score >= 80 ? "Excellent" : score >= 50 ? "Stable" : "Needs review";
  const identity = agent.identityStatus || (agent.verified ? "VERIFIED" : "NOT_REGISTERED");
  const owner = agent.owner?.name || agent.ownerName || agent.ownerEmail || agent.owner?.email;
  const penalties = arr(data.events).filter((e: any) => e.agentId === id && Number(e.reputationImpact) < 0);
  const timeline = arr(data.audit).filter((e: any) => e.agentId === id).slice(0, 6);
  const done = Number(stats.tasksCompleted || 0), failed = Number(stats.tasksFailed || 0);
  const quality = stats.averageRating ? Number(stats.averageRating).toFixed(1) : "—";
  const checks = [
    { title: "Agent identity", value: label(identity), ok: identity === "VERIFIED" },
    { title: "Owner linked", value: owner || "No owner on record", ok: !!(agent.ownerId || agent.owner) },
    { title: "Capabilities registered", value: `${arr(agent.capabilities).length} registered`, ok: arr(agent.capabilities).length > 0 },
    { title: "Collaboration permission", value: "Permission check", ok: JSON.stringify(agent.permissions || []).toLowerCase().includes("collaborate") },
  ];
  const points = history.map((h: any) => Math.min(100, Math.max(0, Number(h.score || 0))));
  const line = points.map((p, i) => `${(i / Math.max(points.length - 1, 1)) * 100},${100 - p}`).join(" ");
  const recalculate = () => onAction("Recalculate trust score", async () => {
    const result = await reputationApi.recalculate(id);
    setHistory(previous => [...previous, result]);
    return result;
  });
  const copy = (text: string) => void navigator.clipboard?.writeText(text);

  return <MotionConfig reducedMotion="user"><div className="space-y-3">
    <div className="flex items-center gap-2">
      <h2 className="mr-auto text-xl font-bold" style={{ fontFamily: "Georgia, serif" }}>Trust Passport</h2>
      <Button size="sm" variant="outline" onClick={recalculate}><RefreshCw size={14} className="mr-1" />Recalculate</Button>
      <Button size="sm" variant="outline" aria-label="Close" onClick={onClose}><X size={16} /></Button>
    </div>

    <div style={columns(280)}>
      <PassportCard agent={agent} id={String(id)} owner={owner} score={score} rating={rating} verified={identity === "VERIFIED"} />

      <div className={`${card} flex flex-col items-center justify-center`}>
        <div className="relative w-full" style={{ maxWidth: 170 }}>
          <svg viewBox="0 0 100 58" fill="none" strokeWidth="8" strokeLinecap="round" className="w-full text-warning" stroke="currentColor">
            <path d="M8 52 A42 42 0 0 1 92 52" opacity="0.2" />
            <motion.path d="M8 52 A42 42 0 0 1 92 52" initial={{ pathLength: 0 }} animate={{ pathLength: Math.min(1, score / 100) }} transition={{ duration: 0.9 }} />
          </svg>
          <p className="absolute inset-x-0 bottom-0 text-center"><b className="text-3xl">{score}</b><span className="text-xs text-muted-foreground"> / 100</span></p>
        </div>
        <span className={`mt-2 rounded-full bg-secondary px-3 py-0.5 text-xs font-bold ${score >= 80 ? "text-success" : "text-warning"}`}>{rating}</span>
        <div className="mt-3 flex w-full justify-around border-t pt-2 text-center text-xs">{[["Completed", done], ["Success", done + failed ? `${Math.round(done / (done + failed) * 100)}%` : "—"], ["Rating", quality], ["Penalties", penalties.length]].map(([k, v]) => <div key={k}><b className="block text-base">{v}</b>{k}</div>)}</div>
      </div>
    </div>

    <div className="flex flex-wrap gap-1 border-b pb-2">{["History", "Identity", "Rewards", "Penalties", "Timeline"].map(t => <Button key={t} size="sm" variant={tab === t ? "default" : "ghost"} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</Button>)}</div>

    <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-2 overflow-y-auto text-sm" style={{ height: 170 }}>
      {tab === "History" && (points.length > 1 ? <>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full text-warning" style={{ height: 135 }}>
          <polygon points={`0,100 ${line} 100,100`} fill="currentColor" opacity="0.18" />
          <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="flex justify-between text-xs text-muted-foreground"><span>First: {points[0]}</span><span>{points.length} snapshots</span><span>Latest: {points[points.length - 1]}</span></div>
      </> : <Empty text="The chart appears after two score snapshots." />)}

      {tab === "Identity" && <div style={columns(220)}>
        {checks.map(c => <div key={c.title} className={`${card} flex items-center gap-2`}>
          <span className={c.ok ? "text-success" : "text-warning"}>{c.ok ? <Check size={16} /> : <TriangleAlert size={16} />}</span>
          <div className="min-w-0"><b className="block">{c.title}</b><span className="block truncate text-xs text-muted-foreground">{c.value}</span></div>
        </div>)}
        {agent.publicKey && <button type="button" onClick={() => copy(agent.publicKey)} className={`${card} flex min-w-0 items-center gap-2 text-left`}><Fingerprint size={18} className="shrink-0 text-warning" /><span className="min-w-0 flex-1"><b className="block">Public key</b><span className="block truncate text-xs">{agent.publicKey}</span></span><Copy size={14} /></button>}
      </div>}

      {tab === "Rewards" && <>
        {done > 0 && <p className={card}><b className="flex items-center gap-2"><Award size={16} className="text-warning" />Verified task performance</b>{done} completed</p>}
        {Number(stats.averageRating) >= 4 && <p className={card}><b className="flex items-center gap-2"><Award size={16} className="text-warning" />Quality reputation</b>{quality} average rating</p>}
        {!done && Number(stats.averageRating || 0) < 4 && <Empty text="No rewards yet." />}
      </>}

      {tab === "Penalties" && <>
        {penalties.map((e: any) => <div key={e.id} className={card}><div className="flex justify-between gap-2"><b>{label(e.eventType)}</b><b className="text-destructive">{e.reputationImpact}</b></div><p className="text-muted-foreground">{e.details?.reason || e.response}</p></div>)}
        {!penalties.length && <Empty text="No penalties recorded." />}
      </>}

      {tab === "Timeline" && <>
        {timeline.map((e: any) => <div key={e.id} className="border-l-2 pl-3"><p className="text-xs text-muted-foreground">{date(e.createdAt)}</p><b>{label(e.eventType)}</b><p className="text-muted-foreground">{e.metadata?.summary}</p></div>)}
        {!timeline.length && <Empty text="No activity for this agent yet." />}
      </>}
    </motion.div>
  </div></MotionConfig>;
}