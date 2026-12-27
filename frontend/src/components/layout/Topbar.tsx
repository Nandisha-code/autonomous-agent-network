import { Bell, HelpCircle, LogOut, Search } from "lucide-react";
import { SidebarTrigger } from "../ui/sidebar";
export function Topbar({ onLogout }: { onLogout: () => void }) {
  return (
    <header className="topbar">
      <SidebarTrigger />
      <div className="topbar-search">
        <Search size={16} />
        <input placeholder="Search agents, tasks, activity..." />
        <kbd>⌘ K</kbd>
      </div>
      <div className="topbar-actions">
        <button className="icon-button">
          <HelpCircle size={18} />
        </button>
        <button className="icon-button notification-button">
          <Bell size={18} />
          <i />
        </button>
        <div className="topbar-avatar">JD</div>
        <button className="logout-menu" onClick={onLogout}>
          <LogOut size={15} /> Sign out
        </button>
      </div>
    </header>
  );
}
