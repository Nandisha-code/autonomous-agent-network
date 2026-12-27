import {
  Activity,
  Bot,
  ClipboardCheck,
  FileClock,
  Fingerprint,
  Gauge,
  GitBranch,
  ListChecks,
  MessageSquare,
  Network,
  Search,
  ShieldCheck,
  Star,
  UserRound,
  Workflow,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "./ui/sidebar";

const navigationGroups = [
  {
    label: "Workspace",
    items: [
      ["dashboard", "Overview", Gauge],
      ["tasks", "Tasks", ListChecks],
      ["agents", "Agents", Bot],
      ["discovery", "Discovery", Search],
    ],
  },
  {
    label: "Operations",
    items: [
      ["assignments", "Assignments", ClipboardCheck],
      ["orchestration", "Orchestration", Workflow],
      ["runtime", "Agent runtime", Activity],
      ["communication", "Communication", MessageSquare],
    ],
  },
  {
    label: "Trust & safety",
    items: [
      ["verification", "Verification", ShieldCheck],
      ["reviews", "Reviews", Star],
      ["reputation", "Reputation", Network],
      ["security", "Security", Fingerprint],
      ["monitoring", "Monitoring", GitBranch],
      ["audit-logs", "Audit logs", FileClock],
    ],
  },
  { label: "Account", items: [["users", "Profile", UserRound]] },
] as const;

export function AppSidebar({
  active,
  onNavigate,
}: {
  active: string;
  onNavigate: (id: string) => void;
}) {
  return (
    <Sidebar>
      <SidebarHeader>
        <div className="sidebar-brand">
          <span className="brand-mark-small">
            <Fingerprint size={17} />
          </span>
          <span>
            Agent<span>Trust</span>
          </span>
        </div>
        <div className="workspace-switcher">
          <span className="workspace-avatar">JD</span>
          <span>
            <strong>Jordan&apos;s workspace</strong>
            <small>Personal network</small>
          </span>
          <span className="chevron">⌄</span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {navigationGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map(([id, label, Icon]) => (
                  <SidebarMenuItem key={id}>
                    <SidebarMenuButton
                      isActive={active === id}
                      onClick={() => onNavigate(id)}
                    >
                      <Icon size={16} />
                      <span>{label}</span>
                      {id === "security" && <i className="nav-alert" />}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <div className="trust-mini">
          <ShieldCheck size={16} />
          <span>
            <strong>Network health</strong>
            <small>All systems trusted</small>
          </span>
          <b>98%</b>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
