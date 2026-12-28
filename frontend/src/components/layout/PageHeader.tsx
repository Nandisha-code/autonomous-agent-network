import { ChevronRight, LayoutDashboard } from "lucide-react";
import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  icon?: any;
  onNavigate: (path: string) => void;
  action?: ReactNode;
  description?: string;
  status?: string;
}

export function PageHeader({ title, icon: PageIcon, onNavigate, action, description, status }: PageHeaderProps) {
  return <div className="mb-6 flex min-h-20 items-center justify-between gap-4 px-5 sm:px-6">
    <div className="flex min-w-0 items-center gap-3">
      <button type="button" onClick={() => onNavigate("/")} className="flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground">
        <LayoutDashboard size={17} />
        <span className="text-base">Dashboard</span>
      </button>
      <ChevronRight size={17} className="shrink-0 text-muted-foreground/60" />
      <div className="flex min-w-0 items-center gap-2 font-semibold text-foreground">
        {PageIcon && <PageIcon size={18} className="shrink-0 text-success" />}
        <span className="truncate text-lg">{title}</span>
        {description && <span className="hidden truncate text-base font-normal text-muted-foreground lg:inline">({description})</span>}
      </div>
    </div>
    <div className="flex shrink-0 items-center gap-3">{status && <span className="hidden items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-success sm:flex"><span className="h-2 w-2 rounded-full bg-success" />{status}</span>}{action}</div>
  </div>;
}
