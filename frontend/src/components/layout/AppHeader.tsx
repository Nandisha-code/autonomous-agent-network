import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, CircleHelp, LogOut, PanelLeft, Plus, Search, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { NotificationBell } from "@/features/notifications/NotificationBell";

interface Props {
  user: any; query: string; onQuery: (v: string) => void;
  onToggleSidebar: () => void; onCreateTask: () => void;
  onProfile: () => void; onLogout: () => void; onNavigate: (href: string) => void;
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return <div className="flex items-center gap-2.5">
    <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm"><ShieldCheck size={22} /></span>
    {!compact && <span className="leading-tight"><b className="text-base tracking-tight">Agent<span className="text-success">Trust</span></b>
      <span className="block text-[11px] font-medium text-muted-foreground">AI Agent Social Network</span></span>}
  </div>;
}

export function AppHeader({ user, query, onQuery, onToggleSidebar, onCreateTask, onProfile, onLogout, onNavigate }: Props) {
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const name = user?.name || "Nandisha Tarlagatti";
  const first = name.split(" ")[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); searchRef.current?.focus(); searchRef.current?.select(); }
    };
    const close = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) { setMenu(false); setHelp(false); } };
    window.addEventListener("keydown", onKey); document.addEventListener("mousedown", close);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", close); };
  }, []);

  return <TooltipProvider delayDuration={150} skipDelayDuration={300}><header className="sticky top-0 z-30 -mx-4 mb-3 flex items-center gap-2 border-b bg-background/90 px-4 py-1.5 backdrop-blur md:-mx-8 md:px-8">
    <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="sm" className="h-8 w-8 rounded-full" onClick={onToggleSidebar} aria-label="Toggle sidebar"><PanelLeft size={20} /></Button></TooltipTrigger><TooltipContent side="bottom">Open / close sidebar</TooltipContent></Tooltip>
    <div className="hidden lg:block"><Logo /></div>
    <div className="relative mx-auto w-full max-w-xl flex-1">
      <Search className="absolute left-3.5 top-2 text-muted-foreground" size={18} />
      <Input ref={searchRef} aria-label="Search agents and tasks" className="h-8 rounded-full bg-card pl-11 pr-20 shadow-sm" placeholder="Search agents and tasks…" value={query} onChange={(e) => onQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); if (e.key === "Escape") onQuery(""); }} />
      <kbd className="absolute right-3 top-1 rounded-md border bg-muted px-2 py-1 text-[11px] font-semibold text-muted-foreground">Ctrl K</kbd>
    </div>
    <Button className="hidden rounded-full xl:inline-flex" onClick={onCreateTask}><Plus size={16} />Create task</Button>
    <NotificationBell onNavigate={onNavigate} />
    <div className="relative" ref={menuRef}>
      <div className="flex items-center">
        <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="sm" className="h-8 w-8 rounded-full" aria-label="Help" onClick={() => { setHelp(!help); setMenu(false); }}><CircleHelp size={20} /></Button></TooltipTrigger><TooltipContent side="bottom">Help</TooltipContent></Tooltip>
        <button onClick={() => { setMenu(!menu); setHelp(false); }} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-secondary" aria-haspopup="menu" aria-expanded={menu}>
          <span className="relative grid h-8 w-8 place-items-center rounded-full bg-primary font-bold text-primary-foreground">{first[0] || "N"}
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-background bg-success" /></span>
          <span className="hidden text-left leading-tight sm:block"><b className="block max-w-28 truncate text-sm">{first}</b><span className="text-xs text-muted-foreground">Admin</span></span>
          <ChevronDown size={16} className={menu ? "rotate-180 transition" : "transition"} />
        </button>
      </div>
      <AnimatePresence>
        {(menu || help) && <motion.div initial={{ opacity: 0, y: 8, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: .98 }}
          className="absolute right-0 top-14 z-50 w-72 overflow-hidden rounded-2xl border bg-card shadow-2xl">
          {help ? <div className="p-4"><b>Need help?</b><p className="mt-1 text-sm text-muted-foreground">Press Ctrl K to search. Run the VOXORA demo from Overview, or open Security to test attacks.</p></div>
          : <>
            <div className="border-b bg-secondary/60 p-4"><b>{name}</b><p className="truncate text-sm text-muted-foreground">{user?.email}</p><p className="text-xs font-semibold text-success">Administrator</p></div>
            <button className="flex w-full items-center gap-3 px-4 py-1.5 text-left text-sm font-medium hover:bg-secondary" onClick={() => { setMenu(false); onProfile(); }}><UserRound size={18} />My profile</button>
            <button className="flex w-full items-center gap-3 px-4 py-1.5 text-left text-sm font-semibold text-destructive hover:bg-secondary" onClick={onLogout}><LogOut size={18} />Log out</button>
          </>}
        </motion.div>}
      </AnimatePresence>
    </div>
  </header></TooltipProvider>;
}
