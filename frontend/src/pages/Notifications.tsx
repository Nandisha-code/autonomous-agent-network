import { useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { BellOff, CheckCheck, CircleAlert, ListTodo, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { notificationsApi } from "@/api";
import type { PageProps } from "./types";
import { arr } from "./types";

// Icon, colour and name for each notification type
const kinds: Record<string, { icon: any; color: string; label: string }> = {
  info: { icon: Sparkles, color: "text-success", label: "Update" },
  success: { icon: CheckCheck, color: "text-success", label: "Success" },
  warning: { icon: CircleAlert, color: "text-warning", label: "Warning" },
  security: { icon: ShieldCheck, color: "text-destructive", label: "Security" },
  task: { icon: ListTodo, color: "text-primary", label: "Task" },
};
const kindOf = (type: string) => kinds[String(type || "").toLowerCase()] || kinds.info;

const ago = (value: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000));
  return m < 1 ? "Just now" : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.floor(m / 60)}h ago` : `${Math.floor(m / 1440)}d ago`;
};
const dayOf = (value: string) => {
  const d = new Date(value).toDateString();
  if (d === new Date().toDateString()) return "Today";
  if (d === new Date(Date.now() - 864e5).toDateString()) return "Yesterday";
  return "Earlier";
};

export default function Notifications({ data, onLoad }: PageProps) {
  const [filter, setFilter] = useState("All");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const all: any[] = [...arr(data.notifications?.notifications || data.notifications)]
    .sort((a: any, b: any) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const unread = all.filter(n => !n.read).length;
  const counts: Record<string, number> = { All: all.length, Unread: unread, Read: all.length - unread };
  const visible = all.filter(n => filter === "All" || (filter === "Unread" ? !n.read : n.read));

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true); setError("");
    try { await action(); await onLoad(); }
    catch { setError("Could not update notifications. Please try again."); }
    finally { setBusy(false); }
  };

  return <MotionConfig reducedMotion="user"><div className="w-full space-y-4">
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-2xl border bg-card shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
      <div className="flex gap-1">
        {Object.keys(counts).map(key => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}
          className={`relative rounded-full px-4 py-2 text-sm font-semibold ${filter === key ? "text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}`}>
          {filter === key && <motion.span layoutId="notification-tab" className="absolute inset-0 rounded-full bg-primary" />}
          <span className="relative">{key} ({counts[key]})</span>
        </button>)}
      </div>
      <Button size="sm" variant="outline" disabled={!unread || busy} onClick={() => run(() => notificationsApi.markAllRead())}><CheckCheck size={16} className="mr-2" />Mark all read</Button>
    </div>

    {error && <p role="alert" className="px-4 py-2 text-sm text-destructive">{error}</p>}

    {["Today", "Yesterday", "Earlier"].map(day => {
      const items = visible.filter(n => dayOf(n.createdAt) === day);
      return items.length > 0 && <section key={day}>
        <h3 className="border-b bg-secondary/40 px-4 py-2 text-xs font-bold text-muted-foreground">{day}</h3>
        <AnimatePresence mode="popLayout">{items.map((n, i) => {
          const { icon: Icon, color, label } = kindOf(n.type);
          return <motion.button layout key={n.id} type="button" disabled={busy && !n.read}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 6) * 0.05 } }} exit={{ opacity: 0, x: 30 }}
            onClick={() => !n.read && run(() => notificationsApi.markRead(n.id))}
            className={`flex w-full items-center gap-3 border-b px-4 py-3 text-left transition-colors hover:bg-secondary ${n.read ? "" : "bg-secondary/50"}`}>
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-secondary ${color}`}><Icon size={20} /></span>
            <span className="min-w-0 flex-1">
              <span className={`block text-sm ${n.read ? "font-semibold" : "font-bold"}`}>{n.title}</span>
              <span className="block text-sm text-muted-foreground">{n.message}</span>
            </span>
            <span className={`hidden shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold sm:block ${color}`}>{label}</span>
            <span className="shrink-0 text-right text-xs text-muted-foreground" style={{ width: 64 }}>{ago(n.createdAt)}</span>
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${n.read ? "" : "bg-success"}`} aria-label={n.read ? undefined : "Unread"} />
          </motion.button>;
        })}</AnimatePresence>
      </section>;
    })}

    {!visible.length && <div className="p-10 text-center text-muted-foreground">
      <BellOff className="mx-auto mb-3" size={32} />
      <p className="text-sm">{filter === "Unread" ? "No unread notifications." : "No notifications here yet."}</p>
    </div>}
    </motion.div>
  </div></MotionConfig>;
}