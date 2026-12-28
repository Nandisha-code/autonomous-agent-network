import { useState } from "react";
import { Check, ChevronDown, CircleStop, Layers, Pause, Play, Plus, RefreshCw, Search, Workflow, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PageProps } from "./types";
import { arr } from "./types";

const ACTIVE = ["RUNNING", "READY", "PAUSED"];
const checksFailed = (t: any) => arr(t.result?.outputChecks).some((c: any) => !c.passed);
// A task still "RUNNING" with failed output checks needs attention
const stateOf = (t: any) => t.status === "COMPLETED" ? "Completed" : ["FAILED", "CANCELLED"].includes(t.status) ? "Failed" : checksFailed(t) ? "Needs review" : t.status === "PAUSED" ? "Paused" : "Running";
const tones: Record<string, string> = { Completed: "bg-success/10 text-success", Failed: "bg-destructive/10 text-destructive", "Needs review": "bg-accent/10 text-accent", Paused: "bg-muted text-muted-foreground", Running: "bg-accent/10 text-accent" };
const ago = (d?: string) => { if (!d) return "Not started"; const m = Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 60000)); return "Started " + (m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`); };

export default function Orchestration({ tasks, task, onControl, onModal }: PageProps) {
  const [tab, setTab] = useState("Active");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const all: any[] = arr(tasks);
  const groups: Record<string, any[]> = {
    Active: all.filter(t => ACTIVE.includes(t.status)),
    Completed: all.filter(t => t.status === "COMPLETED"),
    Failed: all.filter(t => ["FAILED", "CANCELLED"].includes(t.status)),
    All: all,
  };
  const list = groups[tab].filter(t => `${t.title} ${t.description}`.toLowerCase().includes(query.toLowerCase()));
  const current: any = groups[tab][0] || task;
  const stats = [["Total workflows", all.length, Layers, "text-success"], ["Completed", groups.Completed.length, Check, "text-success"], ["Active", groups.Active.length, RefreshCw, "text-accent"], ["Failed or cancelled", groups.Failed.length, X, "text-destructive"]] as const;

  return <div className="space-y-4">
    <div className="hidden">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-secondary text-success"><Workflow /></span>
        <div><h2 className="text-2xl font-bold">Workflow Orchestration</h2><p className="text-sm text-muted-foreground">Create, monitor and manage multi-agent workflows.</p></div>
      </div>
      <Button onClick={() => onModal("task")}><Plus size={16} />Create workflow</Button>
    </div>

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map(([label, value, Icon, color]) => <div key={label} className="flex items-center gap-3 rounded-2xl border bg-card p-4">
        <span className={`grid h-12 w-12 place-items-center rounded-full bg-secondary ${color}`}><Icon size={22} /></span>
        <div><p className="text-sm font-semibold">{label}</p><b className="text-3xl">{value}</b></div>
      </div>)}
    </div>

    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap gap-2">{Object.keys(groups).map(k => <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${tab === k ? "bg-secondary text-success" : "hover:bg-muted"}`}>{k} ({groups[k].length})</button>)}</div>
      <label className="flex h-10 w-full items-center gap-2 rounded-xl border bg-card px-3 sm:w-72"><Search size={16} /><input aria-label="Search workflows" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search workflows..." className="w-full bg-transparent text-sm outline-none" /></label>
    </div>

    {list.map(t => {
      const team: any[] = arr(t.team), checks: any[] = arr(t.result?.outputChecks), outputs: any[] = arr(t.result?.outputs);
      const stages = ["Planning", "Architecture", "Development plan"].map((name, i) => ({ name, done: team[i]?.status === "COMPLETED" && checks[i]?.passed !== false, bad: checks[i]?.passed === false }));
      stages.push({ name: "Verification", done: t.status === "COMPLETED", bad: checksFailed(t) });
      const state = stateOf(t), expanded = open === t.id;
      return <div key={t.id} className="rounded-2xl border bg-card transition-shadow hover:shadow-md">
        <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : t.id)} className="grid w-full items-center gap-4 p-4 text-left lg:grid-cols-[1fr_1.4fr_auto]">
          <span className="min-w-0"><b className="block truncate">{t.title}</b><span className="text-sm text-muted-foreground">{team.length} agents • {ago(t.startedAt)} • {t.priority}</span></span>
          <span className="grid grid-cols-4">{stages.map((s, i) => <span key={s.name} className="relative text-center text-xs text-muted-foreground">
            {i > 0 && <span className={`absolute right-1/2 top-3 h-0.5 w-full ${s.done ? "bg-success" : "bg-muted"}`} />}
            <span className={`relative z-10 mx-auto mb-1 grid h-6 w-6 place-items-center rounded-full ${s.bad ? "bg-destructive text-white" : s.done ? "bg-success text-white" : "border-2 bg-card"}`}>{s.bad ? <X size={14} /> : s.done && <Check size={14} />}</span>{s.name}
          </span>)}</span>
          <span className="flex items-center justify-between gap-3"><span className={`w-28 rounded-lg py-1.5 text-center text-sm font-semibold ${tones[state]}`}>{state}</span><ChevronDown size={18} className={`transition-transform ${expanded ? "rotate-180" : ""}`} /></span>
        </button>
        {expanded && <div className="space-y-4 border-t p-4 text-sm">
          <p className="text-muted-foreground">{t.description}</p>
          <div className="grid gap-3 md:grid-cols-3">{team.map((m, i) => {
            const source = outputs.find(o => o.agentId === m.agentId)?.output?.source;
            return <div key={m.agentId} className="rounded-xl bg-muted p-3"><b>{m.name}</b><p className="capitalize text-muted-foreground">{m.capability}</p>
              {checks[i] && <p className={checks[i].passed ? "text-success" : "text-destructive"}>{checks[i].reason}</p>}
              {source === "deterministic-fallback" && <p className="font-semibold text-accent">Fallback output, not generated by the AI model</p>}</div>;
          })}</div>
          <div><b>Acceptance criteria</b><ul className="list-disc pl-5">{arr(t.acceptanceCriteria).map((c: string) => <li key={c}>{c}</li>)}</ul></div>
          {t.result?.evaluation && <div><b>Evaluation (quality {t.result.evaluation.qualityScore}/100)</b><p className="text-muted-foreground">{t.result.evaluation.summary}</p></div>}
        </div>}
      </div>;
    })}
    {!list.length && <p className="rounded-2xl border bg-card p-6 text-center text-muted-foreground">No workflows here.</p>}

    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" disabled={!current} onClick={() => onControl("pause", current?.id)}><Pause size={16} />Pause</Button>
      <Button variant="secondary" disabled={!current} onClick={() => onControl("resume", current?.id)}><Play size={16} />Resume</Button>
      <Button variant="outline" disabled={!current} onClick={() => onModal(`stop:${current?.id}`)}><CircleStop size={16} />Stop execution</Button>
      {current && <span className="self-center text-sm text-muted-foreground">Selected: {current.title}</span>}
    </div>
  </div>;
}
