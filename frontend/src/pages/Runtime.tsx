import { useState, type ReactNode } from "react";
import { ArrowUpDown, Calendar, Check, ChevronDown, ClipboardList, Layers, ListFilter, RefreshCw, Search, ShieldAlert, SlidersHorizontal, Users, X, Activity } from "lucide-react";
import { Input } from "@/components/ui/input";
import type { PageProps } from "./types";
import { arr } from "./types";

const typeOf = (e: any) => String(e.eventType || e.type || "Event");
const titleOf = (type: string) => type.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase());

function statusOf(e: any) {
  const t = typeOf(e).toUpperCase();
  if (t.includes("FAILED") || t.includes("ERROR")) return "Failed";
  if (t.includes("VERIFIED") || t.includes("COMPLETED") || t.includes("SUCCESS")) return "Verified";
  if (t.includes("RUNNING") || t.includes("STARTED")) return "Running";
  if (t.includes("SELECTED")) return "Selected";
  return "Info";
}

const looks: Record<string, { icon: typeof Check; tone: string; dot: string }> = {
  Verified: { icon: Check, tone: "bg-success/10 text-success", dot: "bg-success" },
  Failed: { icon: ShieldAlert, tone: "bg-destructive/10 text-destructive", dot: "bg-destructive" },
  Running: { icon: RefreshCw, tone: "bg-accent/10 text-accent", dot: "bg-accent" },
  Selected: { icon: Users, tone: "bg-secondary text-success", dot: "bg-primary" },
  Info: { icon: Activity, tone: "bg-secondary text-secondary-foreground", dot: "bg-primary" },
};

const dayKey = (value: any) => value ? new Date(value).toDateString() : "Unknown date";
const daysAgo = (n: number) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - n); return d; };

// Percentage change, today compared with yesterday
function trend(events: any[]) {
  const count = (n: number) => events.filter(e => dayKey(e.createdAt) === daysAgo(n).toDateString()).length;
  const before = count(1);
  return before ? Math.round(((count(0) - before) / before) * 100) : null;
}

export default function Runtime({ data }: PageProps) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All Events");
  const [status, setStatus] = useState("All Status");
  const [range, setRange] = useState("All Dates");
  const [sort, setSort] = useState("Latest First");
  const [openId, setOpenId] = useState<string | null>(null);

  const source = data as any;
  const auditLogs: any[] = arr(source.audit);
  const executionLogs: any[] = arr(source.executions).map((execution: any) => ({
    ...execution,
    id: `execution-${execution.id}`,
    eventType: `EXECUTION_${execution.status}`,
    description: execution.error || `${execution.agentName || "Agent"} execution ${String(execution.status || "").toLowerCase()}`,
  }));
  const securityLogs: any[] = arr(source.events).map((event: any) => ({
    ...event,
    id: `security-${event.id}`,
    eventType: `SECURITY_${event.attackType || event.type || "EVENT"}`,
    description: event.response,
  }));
  const audit: any[] = [...auditLogs, ...executionLogs, ...securityLogs];
  const tasks: any[] = arr(source.tasks);
  const agents: any[] = arr(source.agents);
  const overview = source.runtimeOverview || {};

  const taskName = (e: any) => tasks.find(t => t.id === e.taskId)?.title || e.taskTitle || e.taskId;
  const agentNames = (e: any): string => {
    const ids: string[] = e.agentIds || (e.agentId ? [e.agentId] : []);
    return ids.map(id => agents.find(a => a.id === id)?.name || id).join(", ");
  };

  const ok = audit.filter(e => statusOf(e) === "Verified");
  const failed = audit.filter(e => statusOf(e) === "Failed");
  const since = range === "Today" ? daysAgo(0) : range === "Last 7 Days" ? daysAgo(6) : null;

  const filtered = audit
    .filter(e =>
      (type === "All Events" || typeOf(e) === type) &&
      (status === "All Status" || statusOf(e) === status) &&
      (!since || new Date(e.createdAt) >= since) &&
      `${JSON.stringify(e)} ${taskName(e)} ${agentNames(e)}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => (new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()) * (sort === "Latest First" ? 1 : -1));

  const groups = new Map<string, any[]>();
  filtered.forEach(e => groups.set(dayKey(e.createdAt), [...(groups.get(dayKey(e.createdAt)) || []), e]));
  const dayLabel = (key: string) => {
    if (key === "Unknown date") return key;
    const date = new Date(key).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    return key === daysAgo(0).toDateString() ? `Today, ${date}` : date;
  };
  const types = ["All Events", ...Array.from(new Set(audit.map(typeOf)))];

  return <div className="space-y-4">
    <div className="hidden">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-secondary text-success"><Activity /></span>
        <div><h2 className="text-2xl font-bold">Agent Runtime</h2><p className="text-sm text-muted-foreground">Monitor workflow executions, agent activity and verification results.</p></div>
      </div>
      <span className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-success"><span className="h-2 w-2 rounded-full bg-success" />System Operational</span>
    </div>

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={<Layers />} label="Total Events" value={audit.length} change={trend(audit)} tone="bg-secondary text-success" />
      <Metric icon={<Check />} label="Successful" value={ok.length} change={trend(ok)} tone="bg-success/10 text-success" />
      <Metric icon={<X />} label="Failed" value={failed.length} change={trend(failed)} tone="bg-destructive/10 text-destructive" inverse />
      <Metric icon={<RefreshCw />} label="Running" value={Number(overview.runningTasks ?? overview.executions ?? 0)} change={null} tone="bg-success/10 text-success" />
    </div>

    <div className="flex flex-wrap gap-3 rounded-2xl border bg-card p-3">
      <div className="relative min-w-[220px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={17} />
        <Input aria-label="Search events" value={query} onChange={e => setQuery(e.target.value)} className="h-10 w-full pl-10" placeholder="Search by task, agent or event ID..." />
      </div>
      <Filter label="Event type" icon={<ListFilter size={16} />} value={type} options={types} onChange={setType} />
      <Filter label="Status" icon={<SlidersHorizontal size={16} />} value={status} options={["All Status", ...Object.keys(looks)]} onChange={setStatus} />
      <Filter label="Date range" icon={<Calendar size={16} />} value={range} options={["All Dates", "Today", "Last 7 Days"]} onChange={setRange} />
      <Filter label="Sort order" icon={<ArrowUpDown size={16} />} value={sort} options={["Latest First", "Oldest First"]} onChange={setSort} />
    </div>

    {!filtered.length && <p className="rounded-2xl border bg-card p-6 text-center text-muted-foreground">No runtime events match your filters.</p>}

    {Array.from(groups, ([day, events]) => <section key={day}>
      <h3 className="mb-3 font-bold">{dayLabel(day)}</h3>
      <ol>
        {events.map((e, i) => {
          const s = statusOf(e), { icon: Icon, tone, dot } = looks[s];
          const id = String(e.id ?? `${day}-${i}`), open = openId === id;
          const task = taskName(e), names = agentNames(e);
          return <li key={id} className="relative flex gap-3 pb-3 sm:gap-5">
            {i < events.length - 1 && <span className="absolute left-3 top-8 h-full w-px bg-success/20" />}
            <span className={`relative mt-3 grid h-6 w-6 shrink-0 place-items-center rounded-full text-primary-foreground ${dot}`}><Icon size={13} /></span>
            <div className="min-w-0 flex-1 rounded-2xl border bg-card transition-shadow duration-200 hover:shadow-md">
              <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : id)} className="flex w-full items-start gap-3 p-3 text-left">
                <span className={`hidden h-10 w-10 shrink-0 place-items-center rounded-xl sm:grid ${tone}`}><Icon size={20} /></span>
                <span className="min-w-0 flex-1">
                  <b className="block">{titleOf(typeOf(e))}</b>
                  {(e.message || e.description) && <span className="block text-sm text-muted-foreground">{e.message || e.description}</span>}
                  <span className="mt-2 flex flex-wrap gap-2 text-xs">
                    {task && <Chip icon={<ClipboardList size={14} />} label="Task" text={task} />}
                    {names && <Chip icon={<Users size={14} />} label="Agents" text={names} />}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-2 md:flex-row md:items-center md:gap-6">
                  <time className="text-xs text-muted-foreground">{e.createdAt ? new Date(e.createdAt).toLocaleTimeString() : "-"}</time>
                  <span className={`w-24 rounded-lg py-1 text-center text-xs font-semibold ${tone}`}>{s}</span>
                </span>
                <ChevronDown size={18} className={`mt-1 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
              </button>
              <div className={`grid transition-all duration-300 ${open ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr]"}`}>
                <div className="overflow-hidden"><pre className="max-h-64 overflow-auto border-t p-3 text-xs">{JSON.stringify(e, null, 2)}</pre></div>
              </div>
            </div>
          </li>;
        })}
      </ol>
    </section>)}
  </div>;
}

function Metric({ icon, label, value, change, tone, inverse }: { icon: ReactNode; label: string; value: number; change: number | null; tone: string; inverse?: boolean }) {
  const good = inverse ? (change ?? 0) <= 0 : (change ?? 0) >= 0;
  return <div className="flex items-center gap-3 rounded-2xl border bg-card p-4">
    <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${tone}`}>{icon}</span>
    <div className="flex-1"><p className="text-sm font-semibold">{label}</p><b className="text-3xl">{value}</b></div>
    {change !== null && <span title="Today compared with yesterday" className={`self-end text-xs font-semibold ${good ? "text-success" : "text-destructive"}`}>{change > 0 ? "↑ +" : change < 0 ? "↓ " : "→ "}{change}%</span>}
  </div>;
}

function Chip({ icon, label, text }: { icon: ReactNode; label: string; text: string }) {
  return <span className="flex max-w-full items-center gap-1.5 rounded-lg bg-muted px-2 py-1">{icon}<b>{label}:</b><span className="truncate">{text}</span></span>;
}

function Filter({ label, icon, value, options, onChange }: { label: string; icon: ReactNode; value: string; options: string[]; onChange: (v: string) => void }) {
  return <label className="flex h-10 flex-1 items-center gap-2 rounded-lg border px-3 text-sm sm:flex-none">
    <span className="text-muted-foreground">{icon}</span>
    <select aria-label={label} className="w-full min-w-28 bg-transparent outline-none" value={value} onChange={e => onChange(e.target.value)}>
      {options.map(o => <option key={o} value={o}>{o.includes("_") ? titleOf(o) : o}</option>)}
    </select>
  </label>;
}
