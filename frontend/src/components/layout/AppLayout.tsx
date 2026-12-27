import type { ReactNode } from "react";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Topbar } from "./Topbar";

export default function Layout({
  children,
  active,
  onNavigate,
  onLogout,
}: {
  children: ReactNode;
  active: string;
  onNavigate: (id: string) => void;
  onLogout: () => void;
}) {
  return (
    <SidebarProvider>
      <AppSidebar active={active} onNavigate={onNavigate} />
      <SidebarInset className="sidebar-inset">
        <div className="layout-topbar">
          <SidebarTrigger />
          <Topbar onLogout={onLogout} />
        </div>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}

export const AppLayout = Layout;
