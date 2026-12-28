import { useState } from "react";
import { BarChart3, ChevronRight, CodeXml, Play, ShieldAlert, ShieldCheck, Star, VenetianMask, Zap } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Button } from "@/components/ui/button";
import { securityApi } from "@/api";
import type { PageProps } from "./types";
import { arr } from "./types";

const words = (s: string) => String(s || "").replace(/[_-]/g, " ").toLowerCase().replace(/^./, c => c.toUpperCase());

// Which simulations exist. All events, counts and names come from props.
const attacks = [
  { id: "impersonation", title: "Impersonation", text: "A forged signature claims another agent's identity.", icon: VenetianMask, match: /impersonat|signature/i },
  { id: "fake-reviews", title: "Fake reviews", text: "A non-participant tries to change reputation.", icon: Star, match: /review/i },
  { id: "bad-work", title: "Bad work", text: "Output that fails the acceptance criteria.", icon: CodeXml, match: /work|quality|output/i },
] as const;

const kindOf = (e: any) => attacks.find(a => a.match.test(`${e.attackType || ""} ${e.type || ""} ${e.eventType || ""}`));
const ranges = [["0", "All time"], ["1", "Last 24 hours"], ["7", "Last 7 days"], ["30", "Last 30 days"]];
const tone = (s: string) => s === "BLOCKED" || s === "RESOLVED" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive";
const level = (s: string) => /high|critical/i.test(s) ? "bg-destructive/10 text-destructive" : /medium/i.test(s) ? "bg-amber-100 text-amber-800" : "bg-muted text-muted-foreground";
const Pill = ({ className, value }: { className: string; value: string }) =>
  value ? <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}>{words(value)}</span> : <span>—</span>;
const when = (d: string) => d ? new Date(d).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—";

// Cards fade up one after another and lift on hover
const rise = (i: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0, transition: { delay: i * 0.07, duration: 0.35, ease: "easeOut" as const } },
  whileHover: { y: -4, transition: { duration: 0.18 } },
});

export default function Security({ data, agents, onAttack, onAction }: PageProps) {
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("ALL");
  const [severity, setSeverity] = useState("ALL");
  const [days, setDays] = useState("0");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const name = (id: string) => arr(agents).find((a: any) => a.id === id)?.name || id || "Unknown";
  const events: any[] = [...arr(data.events)]
    .filter((e: any) => days === "0" || Date.now() - new Date(e.createdAt).getTime() <= Number(days) * 864e5)
    .sort((a: any, b: any) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const shown = events.filter(e => (type === "all" || kindOf(e)?.id === type) && (status === "ALL" || e.status === status) && (severity === "ALL" || e.severity === severity));
  const selected = shown.find(e => e.id === selectedId) || shown[0];
  const severities = [...new Set<string>(events.map(e => e.severity).filter(Boolean))];
  const impact = events.reduce((sum, e) => sum + (Number(e.reputationImpact) || 0), 0);

  const stats = [
    { label: "Total events", value: events.length, icon: Zap, status: "ALL", color: "text-success" },
    { label: "Open", value: events.filter(e => e.status === "OPEN").length, icon: ShieldAlert, status: "OPEN", color: "text-destructive" },
    { label: "Blocked", value: events.filter(e => e.status === "BLOCKED").length, icon: ShieldCheck, status: "BLOCKED", color: "text-success" },
    { label: "Reputation impact", value: impact, icon: BarChart3, color: impact < 0 ? "text-destructive" : "text-success" },
  ];
  const select = "h-10 rounded-xl border bg-card px-3 text-sm";

  return <MotionConfig reducedMotion="user"><div className="space-y-4">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map((s, i) => <motion.button {...rise(i)} whileTap={{ scale: 0.98 }} key={s.label} type="button" disabled={!s.status} onClick={() => setStatus(s.status!)}
      className={`flex items-center gap-4 rounded-2xl border bg-card p-4 text-left transition-shadow hover:shadow-lg ${s.status === status ? "ring-2 ring-success" : ""}`}>
      <span className={`grid h-12 w-12 place-items-center rounded-xl bg-muted ${s.color}`}><s.icon size={22} /></span>
      <span><span className="block text-sm">{s.label}</span><b className={`text-2xl ${s.label === "Reputation impact" ? s.color : ""}`}>{s.value}</b></span>
    </motion.button>)}</div>

    <div className="grid gap-3 rounded-2xl border bg-card p-4 md:grid-cols-3">{attacks.map((a, i) => <motion.div {...rise(i + 4)} key={a.id} className="flex gap-3 rounded-xl border p-3 transition-shadow hover:shadow-lg">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-success/10 text-success"><a.icon size={20} /></span>
      <div><b className="text-sm">{a.title} attack</b><p className="text-xs text-muted-foreground">{a.text}</p>
        <Button size="sm" variant="outline" className="mt-2 rounded-full" onClick={() => onAttack(a.id)}><Play size={13} className="mr-1" />Run test</Button></div>
    </motion.div>)}</div>

    <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-3">
      {[{ id: "all", title: "All events" }, ...attacks].map(t => <Button key={t.id} size="sm" variant={type === t.id ? "default" : "ghost"} aria-pressed={type === t.id} onClick={() => setType(t.id)}>
        {t.title} ({t.id === "all" ? events.length : events.filter(e => kindOf(e)?.id === t.id).length})</Button>)}
      <div className="ml-auto flex gap-2">
        <select aria-label="Severity" className={select} value={severity} onChange={e => setSeverity(e.target.value)}><option value="ALL">All severities</option>{severities.map(s => <option key={s} value={s}>{words(s)}</option>)}</select>
        <select aria-label="Time range" className={select} value={days} onChange={e => setDays(e.target.value)}>{ranges.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </div>
    </div>

    {!selected ? <div className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">{arr(data.events).length ? "No events match these filters." : "No security events yet. Run a test to see the protections."}</div>
    : <div className="flex flex-wrap items-start gap-4">
      <div className="min-w-0 space-y-1 overflow-y-auto overflow-x-hidden rounded-2xl border bg-card p-2" style={{ flex: "3 1 520px", maxHeight: 560 }}><AnimatePresence initial={false} mode="popLayout">{shown.map(e => { const Icon = kindOf(e)?.icon || ShieldAlert; return <motion.button layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} whileTap={{ scale: 0.99 }} key={e.id} type="button" aria-pressed={selected.id === e.id} onClick={() => setSelectedId(e.id)}
        className={`flex w-full items-center gap-3 rounded-xl p-3 text-left text-sm transition-colors ${selected.id === e.id ? "bg-success/10" : "hover:bg-secondary"}`}>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${tone(e.status)}`}><Icon size={18} /></span>
        <span className="min-w-0 flex-1"><b className="block truncate">{words(e.eventType)}</b><span className="block truncate text-xs text-muted-foreground">{e.details?.reason || e.response}</span></span>
        <span className="hidden shrink-0 truncate md:block" style={{ width: 140 }}>{name(e.agentId)}</span>
        <span className="hidden shrink-0 md:block" style={{ width: 76 }}><Pill className={level(e.severity)} value={e.severity} /></span>
        <span className="hidden shrink-0 text-xs md:block" style={{ width: 110 }}>{when(e.createdAt)}</span>
        <span className="flex shrink-0 justify-end" style={{ width: 80 }}><Pill className={tone(e.status)} value={e.status} /></span>
        <ChevronRight size={16} className="hidden shrink-0 md:block" />
      </motion.button>; })}</AnimatePresence></div>

      <motion.div key={selected.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="min-w-0 space-y-4 rounded-2xl border bg-card p-5 text-sm" style={{ flex: "2 1 340px" }}>
        <div className="flex items-start justify-between gap-3"><h3 className="text-lg font-bold">{words(selected.eventType)}</h3><Pill className={tone(selected.status)} value={selected.status} /></div>
        <p className="text-muted-foreground">{selected.details?.reason || selected.response}</p>
        <dl className="grid items-center gap-x-6 gap-y-2" style={{ gridTemplateColumns: "max-content minmax(0, 1fr)" }}>
          <dt className="text-muted-foreground">Agent</dt><dd>{name(selected.agentId)}</dd>
          <dt className="text-muted-foreground">Severity</dt><dd><Pill className={level(selected.severity)} value={selected.severity} /></dd>
          <dt className="text-muted-foreground">Time</dt><dd>{when(selected.createdAt)}</dd>
          <dt className="text-muted-foreground">Reputation impact</dt><dd>{selected.reputationImpact ?? 0}</dd>
          <dt className="text-muted-foreground">Event ID</dt><dd className="break-all">{selected.id}</dd>
        </dl>
        {selected.details?.reason && selected.response && <p><b className="block">Response</b>{selected.response}</p>}
        {arr(selected.details?.missing).length > 0 && <div className="flex flex-wrap gap-2">{arr(selected.details?.missing).map((m: string) => <span key={m} className="rounded-lg bg-muted px-2 py-1 text-xs">Missing: {m}</span>)}</div>}
        {arr(selected.details?.timeline).length > 0 && <div><b>Event timeline</b><ol className="mt-2 space-y-2 border-l pl-4">{arr(selected.details.timeline).map((t: any, i: number) => <li key={i} className="flex justify-between gap-3"><span>{t.label || t.message}</span><span className="text-xs text-muted-foreground">{t.at && new Date(t.at).toLocaleTimeString()}</span></li>)}</ol></div>}
        <div className="flex flex-wrap gap-2">
          {selected.status === "OPEN" && <Button size="sm" variant="outline" onClick={() => onAction("Resolve security event", () => securityApi.resolve(selected.id))}>Resolve</Button>}
          {selected.agentId && <><Button size="sm" variant="secondary" onClick={() => onAction("Suspend agent", () => securityApi.suspendAgent(selected.agentId))}>Suspend agent</Button>
            <Button size="sm" variant="outline" onClick={() => onAction("Restore agent", () => securityApi.restoreAgent(selected.agentId))}>Restore agent</Button></>}
        </div>
      </motion.div>
    </div>}
  </div></MotionConfig>;
}