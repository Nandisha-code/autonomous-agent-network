import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";
import type { PageProps } from "./types";
import { arr } from "./types";

export default function Overview({ data, agents, tasks }: PageProps) {
  const o: any = data.overview || {};
  const list: any[] = arr(tasks);
  const stats = [["Active agents", o.activeAgents], ["Running tasks", o.runningTasks], ["Completed tasks", o.completedTasks], ["Trust score", o.trustScore], ["Security incidents", o.securityIncidents]];
  // Tasks created per day, from real data
  const days = new Map<string, number>();
  [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).forEach(t => { const d = new Date(t.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }); days.set(d, (days.get(d) || 0) + 1); });
  const top = [...arr(agents)].sort((a: any, b: any) => (b.trust ?? 0) - (a.trust ?? 0)).slice(0, 5);

  return <div className="space-y-4">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{stats.map(([label, value]) => <div key={label} className="rounded-2xl border bg-card p-4"><p className="text-sm text-muted-foreground">{label}</p><b className="text-3xl">{value ?? "-"}</b></div>)}</div>
    <div className="rounded-2xl border bg-card p-4"><b>Tasks created per day</b><div className="mt-3 h-56"><ResponsiveContainer><BarChart data={Array.from(days, ([day, count]) => ({ day, count }))}><XAxis dataKey="day" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="var(--success)" radius={[6, 6, 0, 0]} maxBarSize={48} /></BarChart></ResponsiveContainer></div></div>
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border bg-card p-4"><b>Recent tasks</b>{list.slice(0, 5).map(t => <div key={t.id} className="flex items-center justify-between gap-3 border-b py-3 text-sm last:border-0"><span className="min-w-0 truncate">{t.title}</span><span className="shrink-0 font-semibold text-success">{t.status}</span></div>)}{!list.length && <p className="mt-3 text-sm text-muted-foreground">No tasks yet.</p>}</div>
      <div className="rounded-2xl border bg-card p-4"><b>Top agents by trust</b>{top.map((a: any) => <div key={a.id} className="border-b py-3 text-sm last:border-0"><div className="flex justify-between"><span>{a.name}</span><b>{a.trust ?? 0}</b></div><div className="mt-1 h-1.5 rounded bg-muted"><div className="h-full rounded bg-success" style={{ width: `${a.trust ?? 0}%` }} /></div></div>)}</div>
    </div>
  </div>;
}