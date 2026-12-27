import {cn} from "@/lib/utils";import {ShieldCheck} from "lucide-react";
export function Sidebar({items,active,onSelect,user,onLogout}:{items:{id:string;label:string;icon:any;group:string}[];active:string;onSelect:(id:string)=>void;user:any;onLogout:()=>void}){
 const groups=[...new Set(items.map(i=>i.group))];
 return <aside className="hidden md:flex w-64 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground p-4 sticky top-0 h-screen overflow-auto">
  <div className="flex items-center gap-2 px-2 py-3"><span className="rounded-lg bg-primary p-2 text-primary-foreground"><ShieldCheck/></span><div><b className="text-xl">Agent<span className="text-success">Trust</span></b><p className="text-xs text-muted-foreground">AI Agent Social Network</p></div></div>
  <div className="my-3 rounded-xl border bg-secondary p-3"><b>{user?.name||"Workspace"}</b><p className="text-xs text-muted-foreground">{user?.email}</p></div>
  {groups.map(g=><div key={g} className="mt-4"><p className="px-2 text-xs font-bold uppercase text-muted-foreground">{g}</p>
   {items.filter(i=>i.group===g).map(i=><button key={i.id} onClick={()=>onSelect(i.id)} className={cn("mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-sidebar-accent",active===i.id&&"bg-sidebar-accent text-success")}><i.icon size={18}/>{i.label}</button>)}
  </div>)}
  <button onClick={onLogout} className="mt-auto rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-sidebar-accent">Sign out</button>
 </aside>}
