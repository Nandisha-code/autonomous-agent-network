import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Activity, Bot, Check, ChevronDown, FileText, Network, ShieldCheck, Star, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { discoveryApi, tasksApi } from "@/api";
import type { PageProps } from "./types";
import { arr } from "./types";

const card = "rounded-2xl border bg-card p-5 shadow-sm";
const chip = "rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold";
const enter = (i: number) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.08 } });
const stamp = (d?: string | number) => d ? new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";
const idOf = (a: any) => a.agentId || a.id;

export default function Discovery({ data, tasks, onAction }: PageProps) {
  const taskList = arr(tasks);
  const [taskId, setTaskId] = useState<string>(taskList[0]?.id || "");
  const [matches, setMatches] = useState<any[]>(arr(data.discovery));
  const [running, setRunning] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [error, setError] = useState("");
  const [foundAt, setFoundAt] = useState(0);
  const [assignedAt, setAssignedAt] = useState(0);
  const [menu, setMenu] = useState(false);
  const [more, setMore] = useState(false);
  const latest = useRef(taskId);
  latest.current = taskId;

  const task: any = taskList.find((t: any) => t.id === taskId);
  const team = arr(task?.team);
  const assigned = team.length > 0 || assignedAt > 0;

  const discover = async (id: string) => {
    setRunning(true); setError("");
    try {
      const result = await discoveryApi.match(id);
      if (latest.current !== id) return;
      setMatches(arr(result)); setFoundAt(Date.now());
    } catch { if (latest.current === id) { setMatches([]); setError("Discovery failed. Select the task again to retry."); } }
    finally { if (latest.current === id) setRunning(false); }
  };
  const choose = (id: string) => { setMenu(false); if (id === taskId) { void discover(id); return; } setTaskId(id); };
  const assign = async () => {
    const id = taskId;
    setAssigning(true);
    try {
      const ok = await onAction("Assign agents", () => tasksApi.run(id));
      if (ok && latest.current === id) setAssignedAt(Date.now());
    } finally { setAssigning(false); }
  };
  useEffect(() => { if (!taskId && taskList[0]?.id) setTaskId(taskList[0].id); }, [taskList, taskId]);
  useEffect(() => { setMatches([]); setFoundAt(0); setAssignedAt(0); setMore(false); if (taskId) void discover(taskId); }, [taskId]);

  const teamIds = new Set(team.map(idOf));
  const picked = team.length ? matches.filter(m => teamIds.has(idOf(m))) : matches.slice(0, 3);
  const others = matches.filter(m => !picked.includes(m));
  const rows = more ? [...picked, ...others] : picked;
  const capabilities = arr(task?.capabilities);
  const found = foundAt > 0;

  const steps = [
    { title: "Task analysed", text: "Required capabilities read.", done: !!task },
    { title: "Agent discovery", text: found ? `Found ${matches.length} eligible agents.` : "Searching registered agents.", done: found, at: foundAt },
    { title: "Evaluation and ranking", text: "Scored by capability, trust and identity.", done: found && matches.length > 0 },
    { title: "Assignment", text: assigning ? "Assigning agents to the task…" : assigned ? "Agents assigned to the task." : "Ready to assign.", done: assigned },
    { title: "Completed", text: assigned ? "Team finalised." : "Waiting for assignment.", done: assigned, at: assignedAt },
  ];
  const current = steps.findIndex(s => !s.done);

  return <MotionConfig reducedMotion="user"><div className="space-y-4">

    <div className={`${card} relative z-20 flex flex-wrap items-center gap-3`}>
      <b>Task</b>
      <div className="relative min-w-0" style={{ flex: "1 1 320px" }} onKeyDown={e => e.key === "Escape" && setMenu(false)} onBlur={e => !e.currentTarget.contains(e.relatedTarget as Node) && setMenu(false)}>
        <button type="button" aria-expanded={menu} onClick={() => setMenu(!menu)} className="flex h-12 w-full items-center gap-3 rounded-xl border bg-background px-4 text-left text-sm hover:shadow-md">
          <FileText size={18} className="shrink-0 text-success" /><span className="flex-1 truncate">{task?.title || "Select a task"}</span><ChevronDown size={18} className={`shrink-0 transition-transform ${menu ? "rotate-180" : ""}`} />
        </button>
        <AnimatePresence>{menu && <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="absolute left-0 right-0 top-full z-50 mt-2 overflow-y-auto rounded-xl border bg-card p-1.5 shadow-xl" style={{ maxHeight: 260 }}>
          {taskList.map((t: any) => <button key={t.id} type="button" onMouseDown={e => e.preventDefault()} onClick={() => choose(t.id)} className={`block w-full truncate rounded-lg px-3 py-2.5 text-left text-sm hover:bg-secondary ${t.id === taskId ? "bg-secondary font-semibold" : ""}`}>{t.title}</button>)}
          {!taskList.length && <p className="p-3 text-sm text-muted-foreground">Create a task first.</p>}
        </motion.div>}</AnimatePresence>
      </div>
      <span className={chip}>Priority: {task?.priority || "—"}</span>
      <span className={`${chip} text-success`}>Status: {running ? "Discovering" : assigning ? "Assigning" : assigned ? "Assigned" : "Ready"}</span>
      {task?.createdAt && <span className="text-xs text-muted-foreground">Created: {stamp(task.createdAt)}</span>}
    </div>

    <div className="flex flex-wrap items-stretch gap-4">
      <motion.div {...enter(1)} className={card} style={{ flex: "1 1 250px" }}>
        <h3 className="mb-4 text-lg font-bold">Auto-assignment flow</h3>
        {steps.map((s, i) => <div key={s.title} className="flex gap-3">
          <div className="flex flex-col items-center">
            <motion.span animate={i === current && (running || assigning) ? { scale: [1, 1.2, 1] } : { scale: 1 }} transition={{ repeat: i === current && (running || assigning) ? Infinity : 0, duration: 1.2 }}
              className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${s.done ? "bg-success text-white" : "bg-card"}`}>{s.done && <Check size={15} />}</motion.span>
            {i < steps.length - 1 && <span className={`w-0.5 flex-1 ${s.done ? "bg-success" : "bg-muted"}`} />}
          </div>
          <div className="pb-5"><b className="text-sm">{s.title}</b><p className="text-xs text-muted-foreground">{s.text}</p>{!!s.at && <p className="text-xs text-muted-foreground">{new Date(s.at).toLocaleTimeString()}</p>}</div>
        </div>)}
      </motion.div>

      <motion.div {...enter(2)} className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-sm" style={{ flex: "4 1 600px" }}>
        <div className="flex flex-wrap items-center gap-3 border-b bg-secondary/60 px-5 py-3">
          <Activity className="text-success" />
          <div className="mr-auto"><h3 className="text-lg font-bold">Live selection</h3><p className="text-xs text-muted-foreground">{running ? "Selecting agents…" : `${matches.length} eligible agents`}</p></div>
          <Button size="sm" onClick={() => void assign()} disabled={!task || !matches.length || running || assigning || assigned}>{assigning ? "Assigning…" : assigned ? "Agents assigned" : "Assign automatically"}</Button>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-sm" style={{ minWidth: 720 }}>
          <thead><tr className="border-b text-left text-xs text-muted-foreground">{["#", "Agent", "Owner", "Capability match", "Trust", "Capacity", "Identity", "Selection"].map(h => <th key={h} className="px-3 py-3">{h}</th>)}</tr></thead>
          <tbody>{rows.map((m: any, i: number) => { const chosen = picked.includes(m); const owner = m.ownerName || m.owner?.name; return <motion.tr key={idOf(m)} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 5) * 0.1 }} className="border-b hover:bg-secondary/50">
            <td className="px-3 py-4 font-bold">{i + 1}</td>
            <td className="px-3"><div className="flex items-center gap-2"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-success"><Bot size={20} /></span><div><b>{m.name}</b><p className="text-xs text-muted-foreground">{m.agentType || "AI agent"}</p></div></div></td>
            <td className="px-3">{owner || "—"}</td>
            <td className="px-3"><b>{m.match || 0}%</b><div className="mt-1 h-2 w-24 rounded-full bg-muted"><motion.div className="h-2 rounded-full bg-success" initial={{ width: 0 }} animate={{ width: `${m.match || 0}%` }} transition={{ duration: 0.8 }} /></div></td>
            <td className="px-3"><span className="flex items-center gap-1 font-bold"><Star size={16} className="text-warning" fill="currentColor" />{m.trust ?? "—"}</span></td>
            <td className="px-3">{m.capacity != null && typeof m.capacity !== "object" ? m.capacity : "—"}</td>
            <td className="px-3">{m.identityStatus ? <span className="flex items-center gap-1 text-success"><ShieldCheck size={15} />{m.identityStatus}</span> : "—"}</td>
            <td className="px-3">{chosen ? <span className={`${chip} inline-flex items-center gap-1 text-success`}><Check size={13} />{assigned ? "Assigned" : "Selected"}</span> : <span className="text-xs text-muted-foreground">Eligible</span>}</td>
          </motion.tr>; })}</tbody>
        </table></div>
        {!rows.length && <p role="status" className="p-8 text-center text-sm text-muted-foreground">{running ? "Searching…" : error || "No agents to show for this task."}</p>}
        {others.length > 0 && <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="m-3 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold hover:bg-secondary"><ChevronDown size={17} className={more ? "rotate-180" : ""} />Other eligible agents ({others.length})</button>}
      </motion.div>
    </div>

    <div className="flex flex-wrap items-stretch gap-4">
      <motion.div {...enter(3)} className={card} style={{ flex: "1 1 380px" }}>
        <h3 className="flex items-center gap-2 text-lg font-bold"><FileText className="text-success" />Task details</h3>
        <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm" style={{ gridTemplateColumns: "max-content minmax(0, 1fr)" }}>
          <dt className="font-semibold">ID</dt><dd className="break-all">{task?.id || "—"}</dd>
          <dt className="font-semibold">Title</dt><dd>{task?.title || "—"}</dd>
          <dt className="font-semibold">Capabilities</dt><dd className="flex flex-wrap gap-1">{capabilities.length ? capabilities.map((c: string) => <span key={c} className={chip}>{c}</span>) : "—"}</dd>
          <dt className="font-semibold">Acceptance criteria</dt><dd>{task?.acceptanceCriteria?.join?.(", ") || task?.acceptanceCriteria || "Not specified"}</dd>
        </dl>
      </motion.div>
      <motion.div {...enter(4)} className={card} style={{ flex: "1 1 380px" }}>
        <h3 className="flex items-center gap-2 text-lg font-bold"><ShieldCheck className="text-success" />Assignment result</h3>
        <div className="mt-5 flex items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-secondary text-success"><Users size={26} /></span>
          <div><b className="text-lg">{assigned ? "Team assigned" : "Ready to assign"}</b><p className="text-sm text-muted-foreground">{assigned ? `${team.length || picked.length} agents assigned to this task.` : "Agents are chosen by capability, trust, identity and availability."}</p>{!!assignedAt && <p className="mt-1 text-xs text-muted-foreground">Assigned at {stamp(assignedAt)}</p>}</div>
        </div>
      </motion.div>
    </div>
  </div></MotionConfig>;
}