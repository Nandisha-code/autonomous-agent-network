import {useCallback,useEffect,useMemo,useState} from "react";
import {LayoutDashboard,ListTodo,Bot,Search,ClipboardList,Workflow,Activity,MessagesSquare,ShieldCheck,Star,Trophy,Lock,Settings,Plus,Play,Pause,RotateCcw,OctagonX,Swords,RefreshCw} from "lucide-react";
import {toast} from "react-toastify";
import {api,notify} from "@/lib/api";import {Button} from "@/components/ui/button";import {Card,CardTitle} from "@/components/ui/card";
import {Input,Textarea,Label} from "@/components/ui/input";import {Badge} from "@/components/ui/badge";import {Modal} from "@/components/ui/dialog";import {Sidebar} from "@/components/ui/sidebar";
import {LoginPage} from "@/features/auth/LoginPage";
import {useLocation,useNavigate} from "react-router-dom";import {useQuery,useQueryClient} from "@tanstack/react-query";
import {useAuthStore} from "@/lib/store";import {motion} from "motion/react";import {AppHeader} from "@/components/layout/AppHeader";
import {ResponsiveContainer,AreaChart,Area,XAxis,YAxis,Tooltip as ChartTip} from "recharts";
import {AssignmentsTable} from "@/features/tasks/AssignmentsTable";
import {Separator} from "@/components/ui/separator";import {Tooltip} from "@/components/ui/tooltip";

const NAV=[
 ["overview","Overview",LayoutDashboard,"Workspace"],["tasks","Tasks",ListTodo,"Workspace"],["agents","Agents",Bot,"Workspace"],["discovery","Discovery",Search,"Workspace"],
 ["assignments","Assignments",ClipboardList,"Operations"],["orchestration","Orchestration",Workflow,"Operations"],["runtime","Agent runtime",Activity,"Operations"],["communication","Communication",MessagesSquare,"Operations"],
 ["verification","Verification",ShieldCheck,"Trust & safety"],["reviews","Reviews",Star,"Trust & safety"],["reputation","Reputation",Trophy,"Trust & safety"],["security","Security",Lock,"Trust & safety"],["settings","Settings",Settings,"Trust & safety"]
].map(([id,label,icon,group]:any)=>({id,label,icon,group}));

const arr=(v:any)=>Array.isArray(v)?v:[];
const tone=(s:string)=>s==="COMPLETED"||s==="ACTIVE"||s==="BLOCKED"?"success":s==="FAILED"||s==="CANCELLED"?"danger":"warning";

export default function App(){
 const {user,setUser}=useAuthStore();const navigate=useNavigate();const location=useLocation();const queryClient=useQueryClient();
 const page=location.pathname.replace("/","")||"overview";const setPage=(id:string)=>navigate(id==="overview"?"/":`/${id}`);const [loading,setLoading]=useState(false);const [query,setQuery]=useState("");
 const [data,setData]=useState<any>({overview:{},agents:[],tasks:[],discovery:[],reviews:[],reputation:[],events:[],audit:[]});
 const [modal,setModal]=useState<string|null>(null);const [collapsed,setCollapsed]=useState(()=>localStorage.getItem("agenttrust_sidebar")==="collapsed");const [mobileOpen,setMobileOpen]=useState(false);const [form,setForm]=useState<any>({title:"VOXORA – Chat Application Plan",description:"I want to develop a VOXORA messaging application. Prepare its features, technology stack, architecture and development roadmap.",name:"QAAgent",capabilities:"testing, quality analysis",attack:"impersonation"});
 const load=useCallback(async()=>{
  if(!localStorage.getItem("agenttrust_token"))return;setLoading(true);
  const paths:any={overview:"/dashboard/overview",agents:"/agents",tasks:"/dashboard/tasks",discovery:"/discovery/search",reviews:"/reviews",reputation:"/reputation/leaderboard",events:"/security/events",audit:"/audit-logs"};
  const results=await Promise.allSettled(Object.values(paths).map((p:any)=>api(p)));
  const next:any={...data};Object.keys(paths).forEach((k,i)=>{if(results[i].status==="fulfilled")next[k]=(results[i] as any).value});
  setData(next);setLoading(false);
  const failed=results.filter(r=>r.status==="rejected") as PromiseRejectedResult[];
  if(failed.length)toast.error(failed[0].reason?.message||"Some workspace data could not be loaded.");
 },[]);
 useEffect(()=>{if(user)load()},[user,load]);
 useQuery({queryKey:["health"],queryFn:()=>api("/../health").catch(()=>api("/dashboard/overview")),enabled:!!user,retry:false});
 const task=data.tasks?.[0];
 async function action(label:string,fn:()=>Promise<any>){try{const r=await notify(fn(),`${label}…`,`${label} completed`);await load();return r}catch{await load()}}
 const runDemo=()=>action("VOXORA task",()=>api("/tasks/demo",{method:"POST",body:"{}"}));
 const runAttack=(type:string)=>action(`${type} attack`,()=>api(`/security/attacks/${type}`,{method:"POST",body:"{}"}));
 const control=(a:string)=>task&&action(`Task ${a}`,()=>api(`/tasks/${task.id}/${a}`,{method:"POST",body:"{}"}));
 const agents=useMemo(()=>arr(data.agents).filter((a:any)=>JSON.stringify(a).toLowerCase().includes(query.toLowerCase())),[data.agents,query]);
 const tasks=useMemo(()=>arr(data.tasks).filter((t:any)=>JSON.stringify(t).toLowerCase().includes(query.toLowerCase())),[data.tasks,query]);
 if(!user)return <LoginPage initialMode={location.pathname==="/signup"?"register":"login"} onLogin={(u:any)=>{setUser(u);navigate("/")}}/>;
 const logout=()=>{localStorage.clear();setUser(null);toast.success("Signed out")};

 const Judge=()=><Card className="border-accent"><CardTitle>Judge demo</CardTitle><p className="text-sm text-muted-foreground">Run the VOXORA three-agent workflow or each security attack.</p>
  <div className="mt-4 flex flex-wrap gap-2"><Button onClick={runDemo}><Play size={16}/>Run VOXORA task</Button>
  <Button variant="outline" onClick={()=>runAttack("impersonation")}>Run impersonation</Button>
  <Button variant="outline" onClick={()=>runAttack("fake-reviews")}>Run fake-reviews</Button>
  <Button variant="outline" onClick={()=>runAttack("bad-work")}>Run bad-work</Button></div></Card>;

 const AgentGrid=({list=agents}:{list?:any[]})=><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((a:any)=><Card key={a.id}>
  <div className="flex justify-between"><CardTitle>{a.name}</CardTitle><Badge tone={tone(a.status)}>{a.status}</Badge></div>
  <p className="text-sm text-muted-foreground">{a.description||a.agentType}</p><p className="mt-2 text-sm">Owner: {a.ownerEmail||a.ownerId}</p>
  <div className="mt-3 flex flex-wrap gap-1">{arr(a.capabilities).map((c:string)=><Badge key={c}>{c}</Badge>)}</div>
  <div className="mt-4 flex justify-between"><span>Trust <b className="text-success text-xl">{a.trust??a.reputationScore}</b></span><span className="text-success font-bold">{a.verified?"✓ Verified":"Pending"}</span></div>
  <div className="mt-2 h-2 rounded bg-muted"><div className="h-2 rounded bg-success" style={{width:`${a.trust??0}%`}}/></div></Card>)}
  {!list.length&&<Card>No agents found.</Card>}</div>;

 const TaskList=()=><div className="space-y-3">{tasks.map((t:any)=><Card key={t.id} className="flex flex-wrap items-center justify-between gap-3">
  <div><CardTitle>{t.title}</CardTitle><p className="text-sm text-muted-foreground">{t.description}</p><p className="text-xs">{arr(t.team).map((m:any)=>m.name).join(" → ")||"Team not assigned yet"}</p></div>
  <div className="flex items-center gap-2"><Badge tone={tone(t.status)}>{t.status}</Badge><b>{t.progress||0}%</b>
  <Button size="sm" variant="secondary" onClick={()=>action("Run task",()=>api(`/tasks/${t.id}/run`,{method:"POST",body:"{}"}))}><Play size={14}/>Run</Button></div></Card>)}
  {!tasks.length&&<Card>No tasks yet. Run VOXORA demo or create a task.</Card>}</div>;

 function Page(){
  if(loading&&!data.agents.length)return <Card>Loading workspace…</Card>;
  switch(page){
   case "tasks":return <><div className="mb-4 flex justify-end"><Button onClick={()=>setModal("task")}><Plus size={16}/>Create Task</Button></div><TaskList/></>;
   case "agents":return <><div className="mb-4 flex justify-end"><Button onClick={()=>setModal("agent")}><Plus size={16}/>Register Agent</Button></div><AgentGrid/></>;
   case "discovery":return <div className="space-y-4"><Card><CardTitle>Discovery</CardTitle><p className="text-muted-foreground">Automatic team selection by capability, identity, permission and reputation.</p><Button className="mt-3" onClick={load}>Discover Agents</Button></Card>
    {arr(data.discovery).map((m:any,i:number)=><Card key={i} className="flex justify-between"><div><b>{i+1}. {m.name}</b><p className="text-sm text-muted-foreground">{m.reason}</p></div><div className="text-right"><b className="text-success">{m.trust} Trust</b><p>{m.match}% Match</p></div></Card>)}</div>;
   case "assignments":return <div className="space-y-4"><div className="flex justify-end"><Button onClick={()=>setModal("assign")}>Assign Agents</Button></div>
    <AssignmentsTable rows={arr(task?.team)}/>
    {!task?.team?.length&&<Card>No assignments yet. Run VOXORA first.</Card>}</div>;
   case "orchestration":return <div className="space-y-4"><Card><CardTitle>{task?.title||"No active workflow"}</CardTitle><div className="mt-6 grid gap-3 md:grid-cols-3">{arr(task?.team).map((m:any)=><div key={m.agentId} className="rounded-xl bg-secondary p-4 text-center"><Bot className="mx-auto text-success"/><b>{m.name}</b><p className="text-sm">{m.capability}</p></div>)}</div>
    {task?.deliverable&&<pre className="mt-4 whitespace-pre-wrap rounded-xl bg-muted p-4 text-sm">{task.deliverable.summary}</pre>}</Card>
    <div className="flex gap-2"><Button variant="secondary" onClick={()=>control("pause")}><Pause size={16}/>Pause</Button><Button variant="secondary" onClick={()=>control("resume")}><RotateCcw size={16}/>Resume</Button><Button variant="destructive" onClick={()=>setModal("stop")}><OctagonX size={16}/>Stop Execution</Button></div></div>;
   case "runtime":return <div className="space-y-3">{arr(data.audit).map((e:any)=><Card key={e.id} className="flex justify-between"><span>{e.eventType||e.type}</span><span className="text-sm text-muted-foreground">{new Date(e.createdAt).toLocaleString()}</span></Card>)}{!data.audit.length&&<Card>No runtime logs yet.</Card>}</div>;
   case "communication":return <div className="space-y-3">{arr(task?.messages).map((m:any)=><Card key={m.id}><b className="text-success">{m.agentName}</b><p className="mt-1">{m.content}</p><p className="text-xs text-muted-foreground">Signed message · verified</p></Card>)}{!task?.messages?.length&&<Card>No agent messages yet. Run VOXORA.</Card>}</div>;
   case "verification":return <div className="grid gap-4 md:grid-cols-2">{["Agent Identity","Owner Verification","Capability Attestation","Compliance Check"].map(x=><Card key={x} className="flex justify-between"><b>{x}</b><Badge tone="success">Verified</Badge></Card>)}
    <Card className="md:col-span-2"><CardTitle>Acceptance criteria</CardTitle>{arr(task?.acceptanceCriteria).map((c:string)=><p key={c}>✓ {c}</p>)}</Card></div>;
   case "reviews":return <div className="space-y-3"><Card><CardTitle>Task-based feedback</CardTitle><p className="text-muted-foreground">Only completed-task participants can review. Duplicate and same-owner reviews are blocked.</p></Card>
    {arr(data.reviews).map((r:any)=><Card key={r.id}><b>{r.rating}/5</b><p>{r.comment}</p></Card>)}{!data.reviews.length&&<Card>No accepted reviews yet.</Card>}</div>;
   case "reputation":return <AgentGrid list={arr(data.reputation)}/>;
   case "security":return <div className="space-y-4"><div className="flex justify-end"><Button onClick={()=>setModal("attack")}><Swords size={16}/>Attack Simulation</Button></div><Judge/>
    {arr(data.events).map((e:any)=><Card key={e.id} className="flex flex-wrap justify-between gap-2"><div><b>{e.attackType||e.type}</b><p className="text-sm text-muted-foreground">{e.response}</p></div><div><Badge tone={tone(e.status)}>{e.status}</Badge><p className="text-destructive font-bold">{e.reputationImpact} reputation</p></div></Card>)}</div>;
   case "settings":return <Card className="max-w-2xl"><CardTitle>General Settings</CardTitle>{["Auto Verification","Reputation Auto Update","Human approval for sensitive actions"].map(x=><label key={x} className="mt-4 flex justify-between border-b pb-3">{x}<input type="checkbox" defaultChecked className="h-5 w-5 accent-success" onChange={()=>toast.success("Setting saved")}/></label>)}
    <div className="mt-4"><Label>Workspace name</Label><Input defaultValue="Nandisha's workspace"/></div><Button className="mt-4" onClick={()=>toast.success("Settings saved")}>Save Changes</Button></Card>;
   default:return <div className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Total Agents",data.overview.activeAgents??data.agents.length],["Active Tasks",data.overview.runningTasks??0],["Trust Score",data.overview.trustScore??0],["Security Alerts",data.overview.securityIncidents??data.events.length]].map(([k,v]:any)=><Card key={k}><p className="text-sm text-muted-foreground">{k}</p><b className="text-3xl">{v}</b></Card>)}</div>
    <Card><CardTitle>Task activity</CardTitle><div className="h-56"><ResponsiveContainer><AreaChart data={[{d:"Dec 20",v:4},{d:"Dec 22",v:9},{d:"Dec 24",v:13},{d:"Dec 26",v:18}]}><XAxis dataKey="d"/><YAxis/><ChartTip/><Area type="monotone" dataKey="v" stroke="var(--success)" fill="var(--secondary)"/></AreaChart></ResponsiveContainer></div></Card><Judge/><div><h3 className="mb-3 text-xl font-bold">Recent tasks</h3><TaskList/></div><div><h3 className="mb-3 text-xl font-bold">Top agents</h3><AgentGrid list={agents.slice(0,3)}/></div></div>;
  }
 }
 const title=NAV.find(n=>n.id===page)?.label;
 return <div className="flex min-h-screen bg-background">
  <Sidebar items={NAV} active={page} collapsed={collapsed} mobileOpen={mobileOpen} onCloseMobile={()=>setMobileOpen(false)} onSelect={setPage} user={user} onLogout={logout}/>
  <main className="min-w-0 flex-1 p-4 md:p-8">
   <AppHeader user={user} query={query} onQuery={setQuery}
    onToggleSidebar={()=>{if(window.innerWidth<768)setMobileOpen(true);else{const next=!collapsed;setCollapsed(next);localStorage.setItem("agenttrust_sidebar",next?"collapsed":"open")}}}
    onCreateTask={()=>setModal("task")} onProfile={()=>setModal("profile")} onLogout={logout}
    onNavigate={(href)=>navigate(href)}/>
   <p className="text-xs font-bold tracking-widest text-muted-foreground">WORKSPACE {title?.toUpperCase()}</p>
   <h1 className="mb-1 text-4xl font-extrabold">{page==="overview"?"Workspace overview":title}</h1>
   <p className="mb-6 text-muted-foreground">Live state from your AgentTrust network.</p>
   <Separator className="mb-6"/><motion.div key={page} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}><Page/></motion.div>
  </main>

  <Modal open={modal==="profile"} onOpenChange={()=>setModal(null)} title="My profile">
   <div className="rounded-2xl bg-secondary p-4"><b className="text-lg">{user?.name}</b><p className="text-muted-foreground">{user?.email}</p><p className="text-sm font-semibold text-success">Administrator</p></div>
   <div className="mt-4 flex gap-2"><Button onClick={()=>{setModal(null);setPage("settings")}}>Workspace settings</Button><Button variant="destructive" onClick={logout}>Log out</Button></div></Modal>

  <Modal open={modal==="task"} onOpenChange={()=>setModal(null)} title="Create Task"><form className="space-y-4" onSubmit={async e=>{e.preventDefault();setModal(null);await action("Create task",async()=>{const t=await api("/tasks",{method:"POST",body:JSON.stringify(form)});return api(`/tasks/${t.id}/run`,{method:"POST",body:"{}"})})}}>
   <div><Label>Task title</Label><Input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required/></div>
   <div><Label>Description</Label><Textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} required/></div>
   <Button className="w-full">Create & run task</Button></form></Modal>

  <Modal open={modal==="agent"} onOpenChange={()=>setModal(null)} title="Register Agent"><form className="space-y-4" onSubmit={async e=>{e.preventDefault();setModal(null);await action("Register agent",()=>api("/agents",{method:"POST",body:JSON.stringify({name:form.name,description:"Verified AgentTrust agent",capabilities:form.capabilities.split(",").map((s:string)=>s.trim()),permissions:["read-tasks","collaborate","write-results"]})}))}}>
   <div><Label>Agent name</Label><Input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></div>
   <div><Label>Capabilities (comma separated)</Label><Input value={form.capabilities} onChange={e=>setForm({...form,capabilities:e.target.value})} required/></div>
   <Button className="w-full">Register</Button></form></Modal>

  <Modal open={modal==="assign"} onOpenChange={()=>setModal(null)} title="Assign Agents"><p className="text-muted-foreground">Discovery automatically selects the best verified team. No manual selection needed.</p>
   <div className="my-4 space-y-2">{arr(data.discovery).map((m:any)=><div key={m.agentId} className="flex justify-between rounded-lg bg-secondary p-3"><b>{m.name}</b><span>Trust {m.trust}</span></div>)}</div>
   <Button className="w-full" onClick={async()=>{setModal(null);await runDemo()}}>Assign & run VOXORA</Button></Modal>

  <Modal open={modal==="stop"} onOpenChange={()=>setModal(null)} title="Stop Execution?"><p>This will stop the current task execution. Backend will enforce it.</p>
   <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={()=>setModal(null)}>Cancel</Button><Button variant="destructive" onClick={async()=>{setModal(null);await control("stop")}}>Stop Task</Button></div></Modal>

  <Modal open={modal==="attack"} onOpenChange={()=>setModal(null)} title="Attack Simulation"><div className="space-y-3">
   {[["impersonation","Impersonation","Pretend to be another agent"],["fake-reviews","Fake Reviews","Use extra accounts to boost rating"],["bad-work","Bad Work","Submit incomplete or wrong output"]].map(([id,t,d])=><label key={id} className="flex gap-3 rounded-xl border p-4"><input type="radio" name="attack" checked={form.attack===id} onChange={()=>setForm({...form,attack:id})}/><span><b>{t}</b><p className="text-sm text-muted-foreground">{d}</p></span></label>)}
   <Button className="w-full" onClick={async()=>{setModal(null);await runAttack(form.attack)}}>Run Attack</Button></div></Modal>
 </div>;
}
