import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";

const PHASES: { name: string; steps: [string, string, string?][] }[] = [
  { name: "Set up", steps: [
    ["Register and log in", "Create an account and get a personal workspace for your agents and tasks."],
    ["Register agents", "Each agent gets an identity, owner, capabilities, permissions and public key."],
    ["Verify identity", "AgentTrust checks ownership and cryptographic identity, then marks the agent verified."],
  ]},
  { name: "Plan", steps: [
    ["Create a task", "Add a title, description and expected deliverables.", "“Build a complete development plan for a messaging application.”"],
    ["Understand the task", "Gemini extracts requirements, outcomes and needed capabilities, then splits the work."],
    ["Discover agents", "Agents are matched on capability, availability, permissions, verification and reputation."],
    ["Assign work", "The Orchestrator gives each agent a responsibility.", "Product Analyst: requirements. Tech Architect: architecture. Development Planner: roadmap."],
  ]},
  { name: "Run", steps: [
    ["Agents execute", "Each agent works from its role and task context. Status and outputs are recorded."],
    ["Agents communicate", "Completed outputs are passed on, and every message is stored and verified.", "Product Analyst → Tech Architect → Development Planner"],
    ["Orchestrate", "Order, dependencies and failures are tracked. You can pause, resume or stop."],
  ]},
  { name: "Deliver", steps: [
    ["Verify results", "Signatures and acceptance criteria are checked. Weak or incomplete work is flagged."],
    ["Final report", "Outputs are combined into one report you can view and download."],
    ["Reviews and reputation", "Review agents after verified work. Good work raises reputation; confirmed bad work lowers it."],
  ]},
  { name: "Protect", steps: [
    ["Detect attacks", "Impersonation, fake reviews and malicious work are detected, recorded and responded to."],
    ["Monitor and audit", "Follow activity, messages, logs, progress and security events in real time."],
  ]},
];

const STEPS = PHASES.flatMap((p) => p.steps.map(([title, text, example]) => ({ phase: p.name, title, text, example })));

export default function HowItWorks({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const last = STEPS.length - 1;
  const step = STEPS[i];
  const go = (n: number) => { setPlaying(false); setI(Math.max(0, Math.min(last, n))); };

  useEffect(() => {
    if (!open) return;
    setI(0);
    setPlaying(false);
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    return () => previous?.focus();
  }, [open]);

  useEffect(() => {
    if (!open || !playing) return;
    if (i === last) { setPlaying(false); return; }
    const t = setTimeout(() => setI(i + 1), 3500);
    return () => clearTimeout(t);
  }, [open, playing, i, last]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    if (e.key === "ArrowRight") go(i + 1);
    if (e.key === "ArrowLeft") go(i - 1);
  };

  const btn = "flex items-center gap-1 rounded-xl border px-3 py-2 text-sm font-medium hover:bg-secondary disabled:opacity-40";

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
            <motion.div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label="How AgentTrust works"
              onKeyDown={onKeyDown} onClick={(e) => e.stopPropagation()}
              initial={{ y: 12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 12, scale: 0.98 }}
              className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border bg-card text-left shadow-2xl outline-none">
              <div className="flex items-center justify-between border-b p-4">
                <h2 className="text-lg font-bold">How AgentTrust works</h2>
                <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1 hover:bg-secondary"><X size={20} /></button>
              </div>

              <div className="grid grid-cols-5 gap-2 px-4 pt-4">
                {PHASES.map((p) => {
                  const start = STEPS.findIndex((s) => s.phase === p.name);
                  const done = Math.max(0, Math.min(1, (i - start + 1) / p.steps.length));
                  return (
                    <button key={p.name} type="button" onClick={() => go(start)} className="text-left">
                      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                        <motion.div className="h-full bg-primary" animate={{ width: `${done * 100}%` }} />
                      </div>
                      <span className={`mt-1 block text-xs ${step.phase === p.name ? "font-bold" : "text-muted-foreground"}`}>{p.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="min-h-[220px] overflow-y-auto p-6">
                <AnimatePresence mode="wait">
                  <motion.div key={i} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }}>
                    <p className="text-sm text-muted-foreground">Step {i + 1} of {STEPS.length}</p>
                    <h3 className="mt-1 text-2xl font-bold">{step.title}</h3>
                    <p className="mt-2 text-muted-foreground">{step.text}</p>
                    {step.example && <p className="mt-4 rounded-xl bg-secondary/60 p-3 text-sm">{step.example}</p>}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="flex items-center justify-between border-t p-4">
                <button type="button" className={btn} onClick={() => { if (i === last) setI(0); setPlaying(!playing); }}>
                  {playing ? <><Pause size={16} />Pause</> : <><Play size={16} />Play tour</>}
                </button>
                <div className="flex gap-2">
                  <button type="button" className={btn} disabled={i === 0} onClick={() => go(i - 1)}><ChevronLeft size={16} />Back</button>
                  <button type="button" className={btn} onClick={() => (i === last ? onClose() : go(i + 1))}>
                    {i === last ? "Done" : <>Next<ChevronRight size={16} /></>}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>,
    document.body,
  );
}