import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Check, ChevronDown, MessageSquare, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { reviewsApi } from "@/api";
import type { PageProps } from "./types";
import { arr } from "./types";

type Option = { value: string; label: string };
const isAccepted = (r: any) => !r.status || r.status === "PUBLISHED";
const ratingWords = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
const empty = { taskId: "", agentId: "", rating: 5, comment: "" };
const columns = (min: number) => ({ display: "grid", gap: 16, gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))` });

function Dropdown({ label, placeholder, value, options, disabled, onChange }: { label: string; placeholder: string; value: string; options: Option[]; disabled?: boolean; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = options.find(o => o.value === value);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return <div ref={ref} className="relative min-w-0" onKeyDown={e => e.key === "Escape" && setOpen(false)}>
    <span className="mb-1.5 block text-sm font-semibold">{label}</span>
    <button type="button" disabled={disabled} aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)}
      className={`flex h-12 w-full items-center justify-between gap-2 rounded-xl border bg-background px-4 text-left text-sm transition-shadow disabled:opacity-50 ${open ? "ring-2 ring-success" : "hover:shadow-md"}`}>
      <span className={`truncate ${current ? "font-medium" : "text-muted-foreground"}`}>{current?.label || placeholder}</span>
      <ChevronDown size={18} className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
    <AnimatePresence>{open && <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.16 }}
      className="absolute left-0 right-0 top-full z-50 mt-2 overflow-y-auto rounded-xl border bg-card p-1.5 shadow-xl" style={{ maxHeight: 240 }}>
      {options.map(o => <button key={o.value} type="button" onClick={() => { onChange(o.value); setOpen(false); }}
        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-secondary ${o.value === value ? "bg-secondary font-semibold" : ""}`}>
        <span className="truncate">{o.label}</span>{o.value === value && <Check size={16} className="shrink-0 text-success" />}
      </button>)}
      {!options.length && <p className="px-3 py-2.5 text-sm text-muted-foreground">Nothing to select yet.</p>}
    </motion.div>}</AnimatePresence>
  </div>;
}

export default function Reviews({ data, tasks, agents, onAction }: PageProps) {
  const [filter, setFilter] = useState("All");
  const [form, setForm] = useState(empty);
  const [hover, setHover] = useState(0);
  const [busy, setBusy] = useState(false);
  const reviews: any[] = arr(data.reviews);
  const accepted = reviews.filter(isAccepted).length;
  const average = reviews.length ? (reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / reviews.length).toFixed(1) : "0.0";
  const counts: Record<string, number> = { All: reviews.length, Accepted: accepted, Rejected: reviews.length - accepted };
  const visible = reviews.filter(r => filter === "All" || isAccepted(r) === (filter === "Accepted"));

  const completed = arr(tasks).filter((t: any) => t.status === "COMPLETED");
  const team = arr(completed.find((t: any) => t.id === form.taskId)?.team);
  const taskOptions = completed.map((t: any) => ({ value: t.id, label: t.title }));
  const agentOptions = (team.length ? team : arr(agents)).map((a: any) => {
    const id = a.agentId || a.id;
    return { value: id, label: a.name || a.agent?.name || arr(agents).find((x: any) => x.id === id)?.name || id };
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.taskId || !form.agentId || busy) return;
    setBusy(true);
    try {
      await onAction("Submit review", () => reviewsApi.create({ taskId: form.taskId, agentId: form.agentId, rating: form.rating, comment: form.comment.trim() || undefined }));
      setForm(empty);
    } finally { setBusy(false); }
  };

  const stats = [
    { label: "Total reviews", value: reviews.length, icon: MessageSquare, color: "text-success" },
    { label: "Accepted", value: accepted, icon: Check, color: "text-success" },
    { label: "Rejected", value: counts.Rejected, icon: X, color: "text-destructive" },
    { label: "Average rating", value: `${average} / 5`, icon: Star, color: "text-warning" },
  ];

  return <MotionConfig reducedMotion="user"><div className="space-y-4">
    <div style={columns(200)}>{stats.map((s, i) => <motion.div key={s.label} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }} whileHover={{ y: -4 }}
      className="flex items-center gap-4 rounded-2xl border bg-card p-4 hover:shadow-lg">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-secondary ${s.color}`}><s.icon size={22} /></span>
      <div><p className="text-sm text-muted-foreground">{s.label}</p><b className="text-2xl">{s.value}</b></div>
    </motion.div>)}</div>

    <form onSubmit={submit} className="relative z-10 space-y-5 rounded-2xl border bg-card p-5 shadow-sm">
      <div><h3 className="text-lg font-bold">Rate an agent</h3><p className="text-sm text-muted-foreground">Only agents that completed and passed verification on your task can be reviewed.</p></div>
      <div style={columns(260)}>
        <Dropdown label="Completed task" placeholder="Select a task" value={form.taskId} options={taskOptions} onChange={taskId => setForm({ ...form, taskId, agentId: "" })} />
        <Dropdown label="Agent" placeholder={form.taskId ? "Select an agent" : "Select a task first"} disabled={!form.taskId} value={form.agentId} options={agentOptions} onChange={agentId => setForm({ ...form, agentId })} />
      </div>
      <div><span className="mb-1 block text-sm font-semibold">Rating</span>
        <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map(n => <motion.button key={n} type="button" aria-label={`${n} stars`} aria-pressed={form.rating === n} whileHover={{ scale: 1.2 }} whileTap={{ scale: 0.9 }}
            onMouseEnter={() => setHover(n)} onClick={() => setForm({ ...form, rating: n })} className="rounded-lg p-1 text-warning">
            <Star size={30} fill={n <= (hover || form.rating) ? "currentColor" : "none"} />
          </motion.button>)}
          <span className="ml-3 text-sm font-semibold">{ratingWords[hover || form.rating]}</span>
        </div>
      </div>
      <div><span className="mb-1.5 block text-sm font-semibold">Comment</span>
        <Textarea aria-label="Comment" className="w-full rounded-xl" value={form.comment} onChange={e => setForm({ ...form, comment: e.target.value })} placeholder="What did the agent do well, or poorly?" /></div>
      <div className="flex justify-end"><Button type="submit" disabled={!form.taskId || !form.agentId || busy}>{busy ? "Submitting…" : "Submit review"}</Button></div>
    </form>

    <div className="flex gap-2">{Object.keys(counts).map(k => <Button key={k} size="sm" variant={filter === k ? "default" : "ghost"} aria-pressed={filter === k} onClick={() => setFilter(k)}>{k} ({counts[k]})</Button>)}</div>

    <div className="space-y-3"><AnimatePresence initial={false} mode="popLayout">{visible.map(r => <motion.div layout key={r.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      className="flex gap-4 rounded-2xl border bg-card p-4 hover:shadow-md">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground">{String(r.reviewerName || "U")[0].toUpperCase()}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2"><b>{r.reviewerName || "User"}</b>
          <span className={`rounded-full bg-secondary px-3 py-1 text-xs font-semibold ${isAccepted(r) ? "text-success" : "text-destructive"}`}>{isAccepted(r) ? "Accepted" : "Rejected"}</span></div>
        <div className="mt-1 flex text-warning" aria-label={`${r.rating || 0} out of 5`}>{[1, 2, 3, 4, 5].map(n => <Star key={n} size={16} fill={n <= Number(r.rating) ? "currentColor" : "none"} />)}</div>
        <p className="mt-2 text-sm">{r.comment || "No comment provided."}</p>
        <p className="mt-2 text-xs text-muted-foreground">{r.agentName || "Agent"} on {r.taskTitle || "a task"}{r.createdAt ? `, ${new Date(r.createdAt).toLocaleString()}` : ""}</p>
      </div>
    </motion.div>)}</AnimatePresence>
      {!visible.length && <div className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">No reviews here yet.</div>}
    </div>
  </div></MotionConfig>;
}