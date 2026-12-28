import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { BadgeCheck, Bot, CheckCircle2, Crown, Dna, Layers, RefreshCw, Rocket, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { reputationApi } from "@/api";
import TrustPassport from "./TrustPassport";
import type { PageProps } from "./types";
import { arr } from "./types";

const medals = ["#c9972f", "#8d959c", "#b8763e"]; // gold, silver, bronze
const count = (v: any) => Array.isArray(v) ? v.length : v ?? "—";

// Reads only what the API returns; missing values show as "—"
const normalise = (a: any) => ({
  id: a.id || a.agentId,
  name: a.name || a.agent?.name || "Agent",
  role: a.agentType || a.description || "",
  score: Number(a.score ?? a.trust ?? a.reputationScore ?? 0),
  skills: arr(a.capabilities || a.skills).map((s: any) => typeof s === "string" ? s : s.name),
  verified: count(a.verifiedTasks ?? a.completedTasks),
  rewards: count(a.rewards),
  penalties: count(a.penalties),
  change: a.trustChange ?? a.change,
  isVerified: a.identityStatus === "VERIFIED",
  about: a.description || a.agentType || "",
  tasks: count(a.totalTasks ?? a.tasks),
  completed: count(a.completedTasks ?? a.verifiedTasks),
  success: a.successRate,
});

const Change = ({ value }: { value?: number }) => value == null ? null :
  <span className={`text-xs font-semibold ${value < 0 ? "text-destructive" : "text-success"}`}>{value < 0 ? "↓" : "↑"} {value > 0 ? "+" : ""}{value}</span>;
const Skills = ({ list }: { list: string[] }) => <>{list.slice(0, 4).map(s => <span key={s} className="rounded-lg bg-secondary px-2 py-0.5 text-xs">{s}</span>)}{list.length > 4 && <span className="text-xs text-muted-foreground">+{list.length - 4}</span>}</>;

function Ring({ score, max }: { score: number; max: number }) {
  return <div className="relative mx-auto" style={{ width: 84, height: 84 }}>
    <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90 text-success" fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="18" cy="18" r="16" opacity="0.18" />
      <motion.circle cx="18" cy="18" r="16" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: Math.max(0, score / max) }} transition={{ duration: 1 }} />
    </svg>
    <div className="absolute inset-0 flex flex-col items-center justify-center"><b className="text-2xl leading-none">{score}</b><span className="text-xs text-muted-foreground">Trust</span></div>
  </div>;
}

export default function Reputation(props: PageProps) {
  const { data, onAction } = props;
  const [openId, setOpenId] = useState<string | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  // Close on Escape and stop the page behind from scrolling
  useEffect(() => {
    if (!openId) return;
    const previous = document.body.style.overflow;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenId(null);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    dialog.current?.focus();
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKey); };
  }, [openId]);
  const agents = arr(data.reputation).map(normalise).sort((a, b) => b.score - a.score);
  const max = Math.max(100, agents[0]?.score || 0);
  // Podium order on screen: 2nd, 1st, 3rd
  const podium = [1, 0, 2].filter(i => agents[i]);
  const recalculate = (id: string) => onAction("Recalculate reputation", () => reputationApi.recalculate(id));

  if (!agents.length) return <div className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">No reputation data yet. Register an agent and complete a task.</div>;

  return <MotionConfig reducedMotion="user"><div className="space-y-4">
    <div className="flex flex-wrap items-center justify-center gap-4 pt-4">{podium.map(i => {
      const a = agents[i], first = i === 0, PlaceIcon = [Crown, Dna, Target][i];
      const rate = a.success ?? (Number(a.tasks) > 0 && a.completed !== "—" ? Math.round(Number(a.completed) / Number(a.tasks) * 100) : null);
      const stats = [[Layers, a.tasks, "Tasks"], [CheckCircle2, a.completed, "Completed"], [Rocket, rate == null ? "—" : `${rate}%`, "Success"]] as const;
      return <motion.div key={a.id} role="button" tabIndex={0} aria-label={`Open ${a.name} passport`} onClick={() => setOpenId(a.id)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpenId(a.id); } }} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12 }} whileHover={{ y: -6 }}
        className="relative min-w-0 cursor-pointer rounded-2xl border-2 p-4 hover:shadow-lg" style={{ flex: first ? "1.15 1 300px" : "1 1 280px", borderColor: medals[i], background: `${medals[i]}0f`, paddingTop: first ? 32 : 28, paddingBottom: first ? 24 : 16 }}>
        <span className="absolute -top-4 flex items-center gap-1.5 rounded-full px-4 py-1 text-sm font-bold text-white" style={{ background: medals[i], left: first ? "50%" : 12, transform: first ? "translateX(-50%)" : undefined }}><PlaceIcon size={16} />#{i + 1}</span>
        <div className="flex items-center gap-3">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-success/10 text-success"><Bot size={32} /></span>
          <div className="min-w-0 flex-1"><b className="flex items-center gap-1 text-lg"><span className="truncate">{a.name}</span>{a.isVerified && <BadgeCheck size={17} className="shrink-0 text-success" />}</b><p className="text-sm text-muted-foreground">{a.about}</p></div>
          <Ring score={a.score} max={max} />
        </div>
        <div className="mt-3 flex justify-around border-t pt-3">{stats.map(([Icon, value, label]) => <div key={label} className="text-center">
          <b className="flex items-center justify-center gap-1.5 text-lg"><Icon size={18} className="text-success" />{value}</b><p className="text-xs text-muted-foreground">{label}</p></div>)}</div>
        {a.skills.length > 0 && <div className="mt-3 flex flex-wrap justify-center gap-2 border-t pt-3"><Skills list={a.skills} /></div>}
      </motion.div>;
    })}</div>

    <div className="overflow-x-auto rounded-2xl border bg-card"><table className="w-full text-sm" style={{ minWidth: 860 }}>
      <thead><tr className="border-b text-left text-xs text-muted-foreground">{["Rank", "Agent", "Skills", "Verified", "Rewards", "Penalties", "Trust", ""].map(h => <th key={h} className="px-3 py-3">{h}</th>)}</tr></thead>
      <tbody>{agents.map((a, i) => <motion.tr key={a.id} onClick={() => setOpenId(a.id)} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 10) * 0.05 }} className="cursor-pointer border-b last:border-0 hover:bg-secondary/50">
        <td className="px-3 py-3"><span className="grid h-8 w-8 place-items-center rounded-full font-bold" style={i < 3 ? { background: medals[i], color: "#fff" } : undefined}>{i + 1}</span></td>
        <td className="px-3"><div className="flex items-center gap-2"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-secondary text-success"><Bot size={18} /></span><div><button type="button" className="flex items-center gap-1 font-bold hover:underline">{a.name}{a.isVerified && <BadgeCheck size={14} className="text-success" />}</button><p className="text-xs text-muted-foreground">{a.role}</p></div></div></td>
        <td className="px-3"><div className="flex flex-wrap gap-1">{a.skills.length ? <Skills list={a.skills} /> : "—"}</div></td>
        <td className="px-3 font-bold">{a.verified}</td>
        <td className="px-3">{a.rewards}</td>
        <td className="px-3">{a.penalties}</td>
        <td className="px-3"><div className="flex items-center gap-2"><div className="h-2 overflow-hidden rounded-full bg-muted" style={{ width: 110 }}><motion.div className="h-full rounded-full bg-success" initial={{ width: 0 }} animate={{ width: `${Math.max(0, a.score / max) * 100}%` }} transition={{ duration: 0.8 }} /></div><b>{a.score}</b><Change value={a.change} /></div></td>
        <td className="px-3"><Button size="sm" variant="outline" aria-label={`Recalculate ${a.name}`} title="Recalculate" onClick={e => { e.stopPropagation(); recalculate(a.id); }}><RefreshCw size={14} /></Button></td>
      </motion.tr>)}</tbody>
    </table></div>
    {createPortal(<AnimatePresence>{openId && <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpenId(null)}>
      <motion.div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Trust Passport" onClick={e => e.stopPropagation()}
        initial={{ y: 30, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 30, scale: 0.97 }}
        className="w-full overflow-y-auto rounded-2xl border bg-background p-4 shadow-2xl outline-none" style={{ maxWidth: 700, maxHeight: "90vh" }}>
        <TrustPassport {...props} agentId={openId} onClose={() => setOpenId(null)} />
      </motion.div>
    </motion.div>}</AnimatePresence>, document.body)}
  </div></MotionConfig>;
}