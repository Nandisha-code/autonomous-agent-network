import { useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { ArrowRight, FolderClosed, Play, Search, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { PageProps } from "./types";
import { arr, tone } from "./types";
import { tasksApi } from "@/api";

const is = {
  Running: (s: string) => /^(RUNNING|IN_PROGRESS)$/i.test(s),
  Completed: (s: string) => /^COMPLETED$/i.test(s),
  Draft: (s: string) => /^(DRAFT|PENDING|CREATED)$/i.test(s),
};
const ago = (value: string) => {
  const m = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.floor(m / 60)}h ago` : `${Math.floor(m / 1440)}d ago`;
};

export function TaskList({ tasks, onRun, onDelete, emptyText = "No tasks yet. Run VOXORA demo or create a task." }: { tasks: any[]; onRun: (task: any) => void; onDelete: (task: any) => void; emptyText?: string }) {
  return <MotionConfig reducedMotion="user"><div className="space-y-3">
    <AnimatePresence mode="popLayout">{tasks.map((task: any, i: number) => {
      const team = arr(task.team);
      const progress = Math.min(100, Math.max(0, Number(task.progress) || 0));
      const running = is.Running(task.status);
      return <motion.article layout key={task.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 6) * 0.06 } }} exit={{ opacity: 0, scale: 0.97 }} whileHover={{ y: -2 }}
        className="rounded-2xl border bg-card p-4 shadow-sm hover:shadow-md">
        <h3 className="flex items-center gap-2 text-lg font-bold"><FolderClosed size={18} className="shrink-0" />{task.title}</h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <Badge tone={tone(task.status)}>{task.status}</Badge>
          {task.currentStep && running && <span>{task.currentStep}</span>}
          {task.completedAt && is.Completed(task.status) && <span>Completed {ago(task.completedAt)}</span>}
        </div>
        <p className="mt-2 text-sm">{task.description}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <b>Agent workflow:</b>
          {team.map((member: any, n: number) => <span key={member.agentId || member.id || n} className="flex items-center gap-2">
            {n > 0 && <ArrowRight size={14} className="text-muted-foreground" />}
            <span className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${is.Running(member.status) ? "bg-secondary font-bold text-warning" : "bg-background"}`}><Users size={13} />{member.name || member.agent?.name || "Agent"}</span>
          </span>)}
          {!team.length && <span className="text-muted-foreground">Team not assigned yet</span>}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
          <div className="flex items-center gap-3 text-sm">
            <div role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-muted" style={{ width: 110 }}>
              <motion.div className={`h-full rounded-full ${running ? "bg-primary" : "bg-success"}`} initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.8 }} />
            </div>
            <b>{progress}%</b>
            <span className="border-l pl-3 text-muted-foreground">{team.length} {team.length === 1 ? "agent" : "agents"}{arr(task.milestones).length > 0 && `, ${arr(task.milestones).filter((x: any) => x.completed || x.status === "COMPLETED").length} of ${arr(task.milestones).length} milestones completed`}</span>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={running} onClick={() => onRun(task)}><Play size={14} className="mr-1" />{running ? "Running" : "Run"}</Button>
            <Button size="sm" variant="destructive" onClick={() => onDelete(task)}><Trash2 size={14} className="mr-1" />Delete</Button>
          </div>
        </div>
      </motion.article>;
    })}</AnimatePresence>
    {!tasks.length && <div className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">{emptyText}</div>}
  </div></MotionConfig>;
}

export default function Tasks({ tasks, onAction }: PageProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All tasks");
  const all: any[] = arr(tasks);
  const match = (task: any, tab: string) => tab === "All tasks" || is[tab as keyof typeof is](task.status);
  const q = query.trim().toLowerCase();
  const shown = all.filter(t => match(t, filter) && `${t.title} ${t.description || ""}`.toLowerCase().includes(q)).sort((a, b) => +new Date(b.createdAt || 0) - +new Date(a.createdAt || 0));
  const remove = (task: any) => window.confirm(`Delete ${task.title}?`) && onAction("Delete task", () => tasksApi.remove(task.id));

  return <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-end gap-3">
      <div className="relative" style={{ width: 220 }}>
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Search tasks" placeholder="Search" value={query} onChange={e => setQuery(e.target.value)} className="h-10 w-full rounded-xl bg-card pl-9" />
      </div>
      <div className="flex flex-wrap gap-1 rounded-xl border bg-secondary/50 p-1">
        {["All tasks", "Running", "Completed", "Draft"].map(tab => <button key={tab} type="button" aria-pressed={filter === tab} onClick={() => setFilter(tab)}
          className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${filter === tab ? "bg-card font-bold shadow-sm" : "text-muted-foreground hover:bg-card"}`}>{tab} ({all.filter(t => match(t, tab)).length})</button>)}
      </div>
    </div>
    <TaskList tasks={shown} emptyText={all.length ? "No tasks match your search or filter." : undefined} onRun={task => onAction("Run task", () => tasksApi.run(task.id))} onDelete={remove} />
  </div>;
}