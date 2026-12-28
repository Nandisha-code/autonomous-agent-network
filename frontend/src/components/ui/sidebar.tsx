import { motion } from "motion/react";
import { LogOut, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/layout/AppHeader";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export interface NavItem { id: string; label: string; icon: any; group: string }
interface Props {
  items: NavItem[]; active: string; collapsed: boolean; mobileOpen: boolean;
  onSelect: (id: string) => void; onCloseMobile: () => void; user: any; onLogout: () => void;
}

/**
 * shadcn-style sidebar: collapses to an icon rail on desktop, drawer on mobile.
 * When collapsed, each icon is wrapped in a Radix Tooltip (side="right") so the
 * item name shows on hover/focus. TooltipContent renders in a Portal with
 * z-[100], so the rail's overflow-x-hidden cannot clip it.
 */
export function Sidebar({ items, active, collapsed, mobileOpen, onSelect, onCloseMobile, user, onLogout }: Props) {
  const groups = [...new Set(items.map((i) => i.group))];

  // Only wrap in a tooltip when collapsed (label hidden); expanded rows already
  // show their text, so no tooltip and no native `title` double-tooltip.
  const withTooltip = (label: string, node: React.ReactNode) =>
    collapsed ? (
      <Tooltip key={label}>
        <TooltipTrigger asChild>{node}</TooltipTrigger>
        <TooltipContent side="right" sideOffset={12}>{label}</TooltipContent>
      </Tooltip>
    ) : (
      node
    );

  return (
    <TooltipProvider delayDuration={150} skipDelayDuration={300}>
      {mobileOpen && <button aria-label="Close sidebar" className="fixed inset-0 z-40 bg-primary/50 md:hidden" onClick={onCloseMobile} />}
      <motion.aside animate={{ width: collapsed ? 80 : 264 }} transition={{ type: "spring", stiffness: 320, damping: 32 }}
        className={cn("fixed inset-y-0 left-0 z-50 flex shrink-0 flex-col overflow-x-hidden overflow-y-auto border-r bg-sidebar p-3 text-sidebar-foreground md:sticky md:top-0 md:h-screen",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0")}>
        <div className={cn("flex items-center px-1 py-2", collapsed ? "justify-center" : "justify-between")}>
          {collapsed
            ? withTooltip("AgentTrust",
                <span className="grid h-10 w-10 cursor-default place-items-center rounded-xl bg-primary text-primary-foreground" aria-label="AgentTrust">
                  <ShieldCheck size={22} />
                </span>)
            : <Logo />}
          <button className="rounded-full p-2 hover:bg-sidebar-accent md:hidden" onClick={onCloseMobile} aria-label="Close"><X size={18} /></button>
        </div>
        {!collapsed && <div className="hidden">
          <b className="block truncate">{user?.name || "Nandisha Tarlagatti"}</b>
          <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          <p className="mt-1 text-xs font-semibold text-success">● Network healthy · 98%</p>
        </div>}
        <nav className="flex-1">
          {groups.map((g) => <div key={g} className="mt-4">
            {!collapsed && <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{g}</p>}
            {items.filter((i) => i.group === g).map((i) =>
              withTooltip(i.label,
                <button key={i.id} aria-label={i.label} aria-current={active === i.id ? "page" : undefined}
                  onClick={() => { onSelect(i.id); onCloseMobile(); }}
                  className={cn("mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition hover:bg-sidebar-accent",
                    collapsed && "justify-center px-0", active === i.id && "bg-sidebar-accent font-bold text-success shadow-sm")}>
                  <i.icon size={19} className="shrink-0" />{!collapsed && <span className="truncate">{i.label}</span>}
                </button>))}
          </div>)}
        </nav>
        {withTooltip("Sign out",
          <button onClick={onLogout} aria-label="Sign out"
            className={cn("mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-destructive hover:bg-sidebar-accent", collapsed && "justify-center px-0")}>
            <LogOut size={18} />{!collapsed && "Sign out"}
          </button>)}
      </motion.aside>
    </TooltipProvider>
  );
}
