import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, CheckCheck, CircleAlert, ListTodo, ShieldCheck, Sparkles } from "lucide-react";
import { io, type Socket } from "socket.io-client";
import { toast } from "react-toastify";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface AppNotification {
  id: string; title: string; message: string;
  type: "info" | "success" | "warning" | "security" | "task";
  href?: string; read: boolean; createdAt: string;
}

const icons = { info: Sparkles, success: CheckCheck, warning: CircleAlert, security: ShieldCheck, task: ListTodo };
const ago = (iso: string) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return mins < 1 ? "now" : mins < 60 ? `${mins}m ago` : mins < 1440 ? `${Math.round(mins / 60)}h ago` : `${Math.round(mins / 1440)}d ago`;
};

export function NotificationBell({ onNavigate }: { onNavigate: (href: string) => void }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [live, setLive] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const data = await api("/notifications");
      setItems(data.notifications || []); setUnread(data.unreadCount || 0);
    } catch (e: any) { toast.error(e.message, { toastId: "notifications-load" }); }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);
  useEffect(() => {
    const socket: Socket = io({ auth: { token: localStorage.getItem("agenttrust_token") }, transports: ["websocket", "polling"] });
    socket.on("connect", () => setLive(true));
    socket.on("disconnect", () => setLive(false));
    socket.on("notification:new", (n: AppNotification) => {
      // Only count genuinely new unread items: a re-delivered socket
      // event for an already-listed notification must not inflate the
      // badge beyond the unread items in the list.
      setItems((prev) => {
        if (prev.some((x) => x.id === n.id)) return prev.map((x) => (x.id === n.id ? n : x));
        if (!n.read) setUnread((c) => c + 1);
        return [n, ...prev];
      });
      toast.info(`${n.title} — ${n.message}`, { toastId: `notification-${n.id}` });
    });
    socket.on("notification:read", (n: AppNotification) =>
      setItems((prev) => {
        const was = prev.find((x) => x.id === n.id);
        if (was && !was.read && n.read) setUnread((c) => Math.max(0, c - 1));
        return prev.map((x) => (x.id === n.id ? n : x));
      }));
    socket.on("notification:read-all", () => { setItems((p) => p.map((x) => ({ ...x, read: true }))); setUnread(0); });
    return () => { socket.disconnect(); };
  }, []);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  async function openItem(n: AppNotification) {
    if (!n.read) {
      setItems((p) => p.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      setUnread((c) => Math.max(0, c - 1));
      api(`/notifications/${n.id}/read`, { method: "PATCH", body: "{}" }).catch((e) => toast.error(e.message));
    }
    setOpen(false);
    if (n.href) onNavigate(n.href);
  }
  async function readAll() {
    setItems((p) => p.map((x) => ({ ...x, read: true }))); setUnread(0);
    try { await api("/notifications/read-all", { method: "POST", body: "{}" }); toast.success("All notifications read"); }
    catch (e: any) { toast.error(e.message); load(); }
  }

  return (
    <div className="relative" ref={ref}>
      <Button variant="ghost" size="sm" className="relative h-11 w-11 rounded-full" aria-label="Notifications" onClick={() => { if (!open) load(); setOpen(!open); }}>
        <Bell size={20} />
        {unread > 0 && <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-foreground">{unread > 99 ? "99+" : unread}</span>}
        <span className={cn("absolute bottom-1 right-1 h-2 w-2 rounded-full", live ? "bg-success" : "bg-muted-foreground")} title={live ? "Live" : "Reconnecting"} />
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 8, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: .98 }}
            className="absolute right-0 top-14 z-50 w-[min(92vw,380px)] overflow-hidden rounded-2xl border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <div><b>Notifications</b><p className="text-xs text-muted-foreground">{live ? "Live via Socket.IO" : "Reconnecting…"}</p></div>
              <Button variant="ghost" size="sm" onClick={readAll}><CheckCheck size={16} />Mark all read</Button>
            </div>
            <div className="max-h-96 overflow-auto">
              {items.map((n) => {
                const Icon = icons[n.type] || Sparkles;
                return <button key={n.id} onClick={() => openItem(n)} className={cn("flex w-full gap-3 border-b px-4 py-3 text-left hover:bg-secondary", !n.read && "bg-secondary/60")}>
                  <span className="mt-0.5 rounded-full bg-secondary p-2 text-success"><Icon size={16} /></span>
                  <span className="min-w-0 flex-1"><span className="flex items-center gap-2"><b className="truncate text-sm">{n.title}</b>{!n.read && <Badge tone="warning">New</Badge>}</span>
                    <span className="block truncate text-sm text-muted-foreground">{n.message}</span>
                    <span className="text-xs text-muted-foreground">{ago(n.createdAt)}</span></span>
                </button>;
              })}
              {!items.length && <p className="p-6 text-center text-sm text-muted-foreground">No notifications yet.</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
