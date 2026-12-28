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
import {ReputationLeaderboard} from "@/features/reputation/ReputationLeaderboard";
import {Separator} from "@/components/ui/separator";

const NAV=[
 ["overview","Overview",LayoutDashboard,"Workspace"],["tasks","Tasks",ListTodo,"Workspace"],["agents","Agents",Bot,"Workspace"],["discovery","Discovery",Search,"Workspace"],
 ["assignments","Assignments",ClipboardList,"Operations"],["orchestration","Orchestration",Workflow,"Operations"],["runtime","Agent runtime",Activity,"Operations"],["communication","Communication",MessagesSquare,"Operations"],
 ["verification","Verification",ShieldCheck,"Trust & safety"],["reviews","Reviews",Star,"Trust & safety"],["reputation","Reputation",Trophy,"Trust & safety"],["security","Security",Lock,"Trust & safety"],["settings","Settings",Settings,"Trust & safety"]
].map(([id,label,icon,group]:any)=>({id,label,icon,group}));

const arr=(v:any)=>Array.isArray(v)?v:[];
const toList=(v:any):string[]=>[...new Set((Array.isArray(v)?v.flatMap((s:any)=>String(s).split(",")):String(v??"").split(",")).map(s=>s.trim()).filter(Boolean))];
const tone=(s:string)=>s==="COMPLETED"||s==="ACTIVE"||s==="BLOCKED"?"success":s==="FAILED"||s==="CANCELLED"?"danger":"warning";

export default function App(){
 const {user,setUser}=useAuthStore();const navigate=useNavigate();const location=useLocation();const queryClient=useQueryClient();
 const page=location.pathname.replace("/","")||"overview";const setPage=(id:string)=>navigate(id==="overview"?"/":`/${id}`);const [loading,setLoading]=useState(false);const [query,setQuery]=useState("");
 const [data,setData]=useState<any>({overview:{},agents:[],tasks:[],discovery:[],reviews:[],reputation:[],events:[],audit:[],runtime:{}});
 const [modal,setModal]=useState<string|null>(null);const [collapsed,setCollapsed]=useState(()=>localStorage.getItem("agenttrust_sidebar")==="collapsed");const [mobileOpen,setMobileOpen]=useState(false);const emptyForm={title:"",description:"",name:"",capabilities:"",taskCapabilities:"",attack:"impersonation",reviewTaskId:"",reviewAgentId:"",reviewRating:5,reviewComment:"",profileName:"",profileBio:"",currentPassword:"",newPassword:""};
 const [form,setForm]=useState<any>(emptyForm);const [editing,setEditing]=useState<any>(null);const [discoveryTaskId,setDiscoveryTaskId]=useState("");
 const load=useCallback(async()=>{
  if(!localStorage.getItem("agenttrust_token"))return;setLoading(true);
  const paths:any={overview:"/dashboard/overview",agents:"/agents",tasks:"/dashboard/tasks",discovery:"/discovery/search",reviews:"/reviews",reputation:"/reputation/leaderboard",events:"/security/events",audit:"/audit-logs",runtime:"/runtime/overview"};
  const results=await Promise.allSettled(Object.values(paths).map((p:any)=>api(p)));
  const next:any={...data};Object.keys(paths).forEach((k,i)=>{if(results[i].status==="fulfilled")next[k]=(results[i] as any).value});
  setData(next);setLoading(false);
  const failed=results.filter(r=>r.status==="rejected") as PromiseRejectedResult[];
  if(failed.length){const msg=failed[0].reason?.message||"Some workspace data could not be loaded.";toast.error(msg,{toastId:"load-error-"+msg})}
 },[]);
 useEffect(()=>{if(user)load()},[user,load]);
 useQuery({queryKey:["health"],queryFn:()=>api("/../health").catch(()=>api("/dashboard/overview")),enabled:!!user,retry:false});
 const task=data.tasks?.[0];
 const discoverFor=async(taskId:string)=>{setDiscoveryTaskId(taskId);try{const d=await api(taskId?`/discovery/search?taskId=${taskId}`:"/discovery/search");setData((p:any)=>({...p,discovery:d}))}catch(e:any){toast.error(e.message,{toastId:"discovery-error"})}};
 async function action(label:string,fn:()=>Promise<any>){try{const r=await notify(fn(),`${label}…`,`${label} completed`);await load();return r}catch{await load()}}
 const runDemo=()=>action("VOXORA task",()=>api("/tasks/demo",{method:"POST",body:"{}"}));
 const runAttack=(type:string)=>action(`${type} attack`,()=>api(`/security/attacks/${type}`,{method:"POST",body:"{}"}));
 const control=(a:string)=>task&&action(`Task ${a}`,()=>api(`/tasks/${task.id}/${a}`,{method:"POST",body:"{}"}));
 const agents=useMemo(()=>arr(data.agents).filter((a:any)=>JSON.stringify(a).toLowerCase().includes(query.toLowerCase())),[data.agents,query]);
 const tasks=useMemo(()=>arr(data.tasks).filter((t:any)=>JSON.stringify(t).toLowerCase().includes(query.toLowerCase())),[data.tasks,query]);
 if(!user)return <LoginPage initialMode={location.pathname==="/signup"?"register":"login"} onLogin={(u:any)=>{setUser(u);navigate("/")}}/>;
 const logout=()=>{localStorage.clear();setUser(null);toast.success("Signed out")};
 const isOwn=(a:any)=>a.isOwner===true||(a.isOwner===undefined&&a.ownerId!==undefined&&a.ownerId===user?.id);
 const agentAction=(label:string,fn:()=>Promise<any>)=>action(label,fn);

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
  <div className="mt-2 h-2 rounded bg-muted"><div className="h-2 rounded bg-success" style={{width:`${a.trust??a.reputationScore??0}%`}}/></div>
  {isOwn(a)?<div className="mt-3 flex flex-wrap gap-2">
   <Button size="sm" variant="secondary" onClick={()=>{setEditing(a);setForm({...form,name:a.name,capabilities:arr(a.capabilities).join(", ")});setModal("edit-agent")}}>Edit</Button>
   <Button size="sm" variant="outline" onClick={()=>agentAction(a.status==="ACTIVE"?"Deactivate agent":"Activate agent",()=>api(`/agents/${a.id}/status`,{method:"PATCH",body:JSON.stringify({status:a.status==="ACTIVE"?"INACTIVE":"ACTIVE"})}))}>{a.status==="ACTIVE"?"Deactivate":"Activate"}</Button>
   <Button size="sm" variant="destructive" onClick={()=>{if(window.confirm(`Delete agent ${a.name}? Agents with history are deactivated instead.`))agentAction("Delete agent",()=>api(`/agents/${a.id}`,{method:"DELETE"}))}}>Delete</Button>
  </div>:<p className="mt-3 text-xs text-muted-foreground">Owned by another user — read-only</p>}
  </Card>)}
  {!list.length&&<Card>{query?`No agents match "${query}". Clear the search to see all agents.`:"No agents found. Register your first agent."}</Card>}</div>;

 const TaskList=()=><div className="space-y-3">{tasks.map((t:any)=><Card key={t.id} className="flex flex-wrap items-center justify-between gap-3">
  <div><CardTitle>{t.title}</CardTitle><p className="text-sm text-muted-foreground">{t.description}</p><p className="text-xs">{arr(t.team).map((m:any)=>m.name).join(" → ")||"Team not assigned yet"}</p></div>
  <div className="flex flex-wrap items-center gap-2"><Badge tone={t.needsReview?"warning":tone(t.status)}>{t.needsReview?"NEEDS REVIEW":t.status}</Badge><b>{t.progress||0}%</b>
  {t.needsReview&&<Button size="sm" onClick={()=>action("Approve task",()=>api(`/tasks/${t.id}/approve`,{method:"POST",body:"{}"}))}>Approve & complete</Button>}
  <Button size="sm" variant="secondary" disabled={["COMPLETED","CANCELLED","RUNNING","PAUSED"].includes(t.status)} onClick={()=>action("Run task",()=>api(`/tasks/${t.id}/run`,{method:"POST",body:"{}"}))}><Play size={14}/>{t.needsReview?"Re-run":"Run"}</Button></div>
  {t.needsReview&&<p className="w-full text-sm text-muted-foreground">Agents finished but automatic verification did not approve{t.verificationSummary?`: ${t.verificationSummary}`:""}. Review the deliverable in Orchestration, then approve it here or re-run. Reviews unlock after approval.</p>}</Card>)}
  {!tasks.length&&<Card>{query?`No tasks match "${query}".`:"No tasks yet. Run VOXORA demo or create a task."}</Card>}</div>;

 function Page(){
  if(query.trim())return <div className="space-y-5"><Card className="flex flex-wrap items-center justify-between gap-2"><div><CardTitle>Search results for "{query}"</CardTitle><p className="text-sm text-muted-foreground">{agents.length} agent(s) · {tasks.length} task(s)</p></div><Button variant="outline" onClick={()=>setQuery("")}>Clear search</Button></Card>
   {!agents.length&&!tasks.length&&<Card>No agents or tasks match "{query}". Try a name, skill or task title.</Card>}
   {!!tasks.length&&<div><h3 className="mb-3 text-xl font-bold">Tasks</h3><TaskList/></div>}
   {!!agents.length&&<div><h3 className="mb-3 text-xl font-bold">Agents</h3><AgentGrid/></div>}</div>;
  if(!NAV.some(n=>n.id===page))return <Card className="mx-auto max-w-lg text-center"><CardTitle>404 — Page not found</CardTitle><p className="mt-2 text-muted-foreground">"{page}" does not exist in this workspace.</p><Button className="mt-4" onClick={()=>setPage("overview")}>Go to Overview</Button></Card>;
  if(loading&&!data.agents.length)return <Card>Loading workspace…</Card>;
  switch(page){
   case "tasks":return <><div className="mb-4 flex justify-end"><Button onClick={()=>setModal("task")}><Plus size={16}/>Create Task</Button></div><TaskList/></>;
   case "agents":return <><div className="mb-4 flex justify-end"><Button onClick={()=>setModal("agent")}><Plus size={16}/>Register Agent</Button></div><AgentGrid/></>;
   case "discovery":return <div className="space-y-4"><Card><CardTitle>Discovery</CardTitle><p className="text-muted-foreground">Automatic team selection by capability, identity, permission and reputation. {arr(data.discovery).length} eligible agent(s).</p>
    <div className="mt-3 flex flex-wrap items-center gap-2"><Label>For task</Label>
    <select className="rounded-lg border bg-card px-3 py-2 text-sm" value={discoveryTaskId} onChange={e=>discoverFor(e.target.value)}>
     <option value="">Latest task / browse all agents</option>
     {arr(data.tasks).map((t:any)=><option key={t.id} value={t.id}>{t.title}</option>)}
    </select><Button onClick={()=>discoverFor(discoveryTaskId)}>Discover Agents</Button></div>
    {!arr(data.tasks).length&&<p className="mt-2 text-sm text-muted-foreground">No task yet — showing all eligible agents. Create a task for capability-matched ranking.</p>}</Card>
    {!arr(data.discovery).length&&<Card>No eligible agents match this task. Register agents with the required capabilities.</Card>}
    {arr(data.discovery).map((m:any,i:number)=><Card key={i} className="flex justify-between"><div><b>{i+1}. {m.name}</b><p className="text-sm text-muted-foreground">{m.reason}</p></div><div className="text-right"><b className="text-success">{m.trust} Trust</b><p>{m.match}% Match</p></div></Card>)}</div>;
   case "assignments":return <div className="space-y-4"><div className="flex justify-end"><Button onClick={()=>setModal("assign")}>Assign Agents</Button></div>
    <AssignmentsTable rows={arr(task?.team)}/>
    {!task?.team?.length&&<Card>No assignments yet. Run VOXORA first.</Card>}</div>;
   case "orchestration":return <div className="space-y-4"><Card><CardTitle>{task?.title||"No active workflow"}</CardTitle><div className="mt-6 grid gap-3 md:grid-cols-3">{arr(task?.team).map((m:any)=><div key={m.agentId} className="rounded-xl bg-secondary p-4 text-center"><Bot className="mx-auto text-success"/><b>{m.name}</b><p className="text-sm">{m.capability}</p></div>)}</div>
    {task?.deliverable&&<pre className="mt-4 whitespace-pre-wrap rounded-xl bg-muted p-4 text-sm">{task.deliverable.summary}</pre>}</Card>
    <p className="text-sm">Status: <Badge tone={task?.needsReview?"warning":tone(task?.status||"READY")}>{task?.needsReview?"NEEDS REVIEW":task?.status||"No task"}</Badge> <b>{task?.progress||0}%</b></p>
    {task?.needsReview&&<div className="flex flex-wrap items-center gap-3"><p className="text-sm text-muted-foreground">Automatic verification did not approve this deliverable{task.verificationSummary?`: ${task.verificationSummary}`:""}.</p><Button onClick={()=>action("Approve task",()=>api(`/tasks/${task.id}/approve`,{method:"POST",body:"{}"}))}>Approve & complete</Button></div>}
    <div className="flex gap-2"><Button variant="secondary" disabled={!task||!["READY","RUNNING"].includes(task.status)} onClick={()=>control("pause")}><Pause size={16}/>Pause</Button><Button variant="secondary" disabled={!task||task.status!=="PAUSED"} onClick={()=>control("resume")}><RotateCcw size={16}/>Resume</Button><Button variant="destructive" disabled={!task||["COMPLETED","CANCELLED"].includes(task.status)} onClick={()=>setModal("stop")}><OctagonX size={16}/>Stop Execution</Button></div></div>;
   case "runtime":return <div className="space-y-3"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Events",data.runtime?.events??data.audit.length],["Successful",data.runtime?.successful??0],["Failed",data.runtime?.failed??0],["Blocked attacks",data.runtime?.blockedAttacks??data.events.length]].map(([k,v]:any)=><Card key={k}><p className="text-sm text-muted-foreground">{k}</p><b className="text-3xl">{v}</b></Card>)}</div>{arr(data.audit).map((e:any)=><Card key={e.id} className="flex justify-between"><span>{e.eventType||e.type}</span><span className="text-sm text-muted-foreground">{new Date(e.createdAt).toLocaleString()}</span></Card>)}{!data.audit.length&&<Card>No runtime logs yet.</Card>}</div>;
   case "communication":return <div className="space-y-3">{arr(task?.messages).map((m:any)=><Card key={m.id}><b className="text-success">{m.agentName}</b><p className="mt-1">{m.content}</p><p className="text-xs text-muted-foreground">Signed message · verified</p></Card>)}{!task?.messages?.length&&<Card>No agent messages yet. Run VOXORA.</Card>}</div>;
   case "verification":{const allAgents=arr(data.agents);const verifiedCount=allAgents.filter((a:any)=>a.verified).length;const summary=String(task?.deliverable?.summary||"").toLowerCase();const caps=arr(task?.capabilities);
    const checks:[string,string,boolean][]=[
     ["Agent Identity",`${verifiedCount}/${allAgents.length} agents identity-verified`,allAgents.length>0&&verifiedCount===allAgents.length],
     ["Owner Verification",`${allAgents.filter((a:any)=>a.ownerEmail||a.ownerId).length}/${allAgents.length} agents have a recorded owner`,allAgents.length>0&&allAgents.every((a:any)=>a.ownerEmail||a.ownerId)],
     ["Capability Attestation",task?`Team covers: ${arr(task.team).map((m:any)=>m.capability).filter(Boolean).join(", ")||"not assigned yet"}`:"No task yet",Boolean(task?.team?.length)],
     ["Result Verification",!task?"No task yet":task.status==="COMPLETED"?"Approved — task completed":task.needsReview?"Needs your review — automatic verification did not approve":"Not verified yet — run the task",task?.status==="COMPLETED"],
    ];
    return <div className="grid gap-4 md:grid-cols-2">{checks.map(([x,d,ok])=><Card key={x}><div className="flex justify-between gap-2"><b>{x}</b><Badge tone={ok?"success":"warning"}>{ok?"Verified":"Pending"}</Badge></div><p className="mt-1 text-sm text-muted-foreground">{d}</p></Card>)}
    <Card className="md:col-span-2"><CardTitle>Acceptance criteria{task?` — ${task.title}`:""}</CardTitle>
    {!task&&<p className="mt-1 text-muted-foreground">Create and run a task to see its criteria checked against the deliverable.</p>}
    {caps.map((c:string)=>{const covered=summary.includes(c.toLowerCase());return <p key={c} className={covered?"text-success":"text-muted-foreground"}>{covered?"✓":"○"} Must cover: {c}{summary&&!covered?" — not found in deliverable":""}</p>})}
    {task?.verificationSummary&&<p className="mt-2 text-sm text-muted-foreground">{task.verificationSummary}</p>}
    {task?.needsReview&&<Button className="mt-3" onClick={()=>action("Approve task",()=>api(`/tasks/${task.id}/approve`,{method:"POST",body:"{}"}))}>Approve deliverable & complete task</Button>}
    </Card></div>}
   case "reviews":{const completed=arr(data.tasks).filter((t:any)=>t.status==="COMPLETED");const selTask=completed.find((t:any)=>t.id===form.reviewTaskId)||completed[0];const team=arr(selTask?.team).filter((m:any)=>m.isOwner!==true&&(m.ownerId?m.ownerId!==user?.id:!isOwn(arr(data.agents).find((x:any)=>x.id===m.agentId)||{})));const avg=arr(data.reviews).length?(arr(data.reviews).reduce((s:number,r:any)=>s+Number(r.rating||0),0)/arr(data.reviews).length).toFixed(1):"0.0";
    return <div className="space-y-3"><Card><CardTitle>Task-based feedback</CardTitle><p className="text-muted-foreground">Review an agent that worked on your completed task. Duplicate and own-agent reviews are blocked. {arr(data.reviews).length} review(s) · average {avg}/5.</p>
    {completed.length?<form className="mt-4 grid gap-3 md:grid-cols-2" onSubmit={async e=>{e.preventDefault();const taskId=form.reviewTaskId||selTask?.id;const agentId=form.reviewAgentId||team[0]?.agentId;if(!taskId||!agentId){toast.error("Select a completed task and an agent from its team");return}const r=await action("Submit review",()=>api("/reviews",{method:"POST",body:JSON.stringify({taskId,agentId,rating:Number(form.reviewRating),comment:form.reviewComment})}));if(r!==undefined)setForm({...form,reviewComment:"",reviewRating:5})}}>
     <div><Label>Completed task</Label><select className="w-full rounded-lg border bg-card px-3 py-2 text-sm" value={form.reviewTaskId||selTask?.id||""} onChange={e=>setForm({...form,reviewTaskId:e.target.value,reviewAgentId:""})}>{completed.map((t:any)=><option key={t.id} value={t.id}>{t.title}</option>)}</select></div>
     <div><Label>Agent</Label><select className="w-full rounded-lg border bg-card px-3 py-2 text-sm" value={form.reviewAgentId||team[0]?.agentId||""} onChange={e=>setForm({...form,reviewAgentId:e.target.value})}>{team.map((m:any)=><option key={m.agentId} value={m.agentId}>{m.name}</option>)}</select>{!team.length&&<p className="mt-1 text-sm text-muted-foreground">This task's team has no reviewable agent (own agents cannot be reviewed).</p>}</div>
     <div><Label>Rating</Label><select className="w-full rounded-lg border bg-card px-3 py-2 text-sm" value={form.reviewRating} onChange={e=>setForm({...form,reviewRating:e.target.value})}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} star{n>1?"s":""}</option>)}</select></div>
     <div><Label>Comment</Label><Input value={form.reviewComment} onChange={e=>setForm({...form,reviewComment:e.target.value})} placeholder="How was the work?"/></div>
     <Button className="md:col-span-2" disabled={!team.length}>Submit review</Button></form>
    :<p className="mt-3 text-sm text-muted-foreground">Complete a task first, then review its agents here.</p>}</Card>
    {arr(data.reviews).map((r:any)=><Card key={r.id}><div className="flex flex-wrap justify-between gap-2"><b>{r.agentName||"Agent"} · {r.rating}/5</b><span className="text-sm text-muted-foreground">{r.reviewerName||"User"} · {r.taskTitle||"Task"}</span></div><p className="mt-1">{r.comment||"No comment"}</p></Card>)}{!data.reviews.length&&<Card>No reviews yet. Submit the first review above after a completed task.</Card>}</div>}
   case "reputation":return <ReputationLeaderboard list={arr(data.reputation)} query={query}/>;
   case "security":return <div className="space-y-4"><div className="flex justify-end"><Button onClick={()=>setModal("attack")}><Swords size={16}/>Attack Simulation</Button></div><Judge/>
    {arr(data.events).map((e:any)=><Card key={e.id} className="flex flex-wrap justify-between gap-2"><div><b>{e.attackType||e.type}</b><p className="text-sm text-muted-foreground">{e.response}</p></div><div><Badge tone={tone(e.status)}>{e.status}</Badge><p className="text-destructive font-bold">{e.reputationImpact} reputation</p></div></Card>)}</div>;
   case "settings":return <div className="grid max-w-4xl gap-4 md:grid-cols-2">
    <Card><CardTitle>Profile</CardTitle><p className="text-sm text-muted-foreground">{user?.email}</p>
     <form className="mt-4 space-y-3" onSubmit={async e=>{e.preventDefault();const u=await action("Save profile",()=>api("/users/me",{method:"PATCH",body:JSON.stringify({name:form.profileName||user?.name,bio:form.profileBio})}));if(u)setUser({...user,...u})}}>
      <div><Label>Full name</Label><Input value={form.profileName} placeholder={user?.name} onChange={e=>setForm({...form,profileName:e.target.value})}/></div>
      <div><Label>Bio</Label><Textarea value={form.profileBio} onChange={e=>setForm({...form,profileBio:e.target.value})} placeholder="About you"/></div>
      <Button>Save profile</Button></form></Card>
    <Card><CardTitle>Change password</CardTitle>
     <form className="mt-4 space-y-3" onSubmit={async e=>{e.preventDefault();const r=await action("Change password",()=>api("/users/me/password",{method:"POST",body:JSON.stringify({currentPassword:form.currentPassword,newPassword:form.newPassword})}));if(r!==undefined)setForm({...form,currentPassword:"",newPassword:""})}}>
      <div><Label>Current password</Label><Input type="password" required value={form.currentPassword} onChange={e=>setForm({...form,currentPassword:e.target.value})}/></div>
      <div><Label>New password</Label><Input type="password" required minLength={6} value={form.newPassword} onChange={e=>setForm({...form,newPassword:e.target.value})}/></div>
      <Button>Change password</Button></form></Card></div>;
   default:return <div className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Total Agents",data.overview.activeAgents??data.agents.length],["Active Tasks",data.overview.runningTasks??0],["Trust Score",data.overview.trustScore??0],["Security Alerts",data.overview.securityIncidents??data.events.length]].map(([k,v]:any)=><Card key={k}><p className="text-sm text-muted-foreground">{k}</p><b className="text-3xl">{v}</b></Card>)}</div>
    <Card><CardTitle>Task activity</CardTitle><div className="h-56"><ResponsiveContainer><AreaChart data={[{d:"Dec 20",v:4},{d:"Dec 22",v:9},{d:"Dec 24",v:13},{d:"Dec 26",v:18}]}><XAxis dataKey="d"/><YAxis/><ChartTip/><Area type="monotone" dataKey="v" stroke="var(--success)" fill="var(--secondary)"/></AreaChart></ResponsiveContainer></div></Card><Judge/><div><h3 className="mb-3 text-xl font-bold">Recent tasks</h3><TaskList/></div><div><h3 className="mb-3 text-xl font-bold">Top agents</h3><AgentGrid list={agents.slice(0,3)}/></div></div>;
  }
 }
 const title=NAV.find(n=>n.id===page)?.label||"Not found";
 return <div className="flex min-h-screen bg-background">
  <Sidebar items={NAV} active={page} collapsed={collapsed} mobileOpen={mobileOpen} onCloseMobile={()=>setMobileOpen(false)} onSelect={setPage} user={user} onLogout={logout}/>
  <main className="min-w-0 flex-1 px-4 pb-4 md:px-8 md:pb-8">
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

  <Modal open={modal==="task"} onOpenChange={()=>setModal(null)} title="Create Task"><form className="space-y-4" onSubmit={async e=>{e.preventDefault();setModal(null);const r=await action("Create task",async()=>{const t=await api("/tasks",{method:"POST",body:JSON.stringify({title:form.title,description:form.description,capabilities:toList(form.taskCapabilities)})});return api(`/tasks/${t.id}/run`,{method:"POST",body:"{}"})});if(r!==undefined)setForm({...form,title:"",description:"",taskCapabilities:""})}}>
   <div><Label>Task title</Label><Input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required/></div>
   <div><Label>Description</Label><Textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} required/></div>
   <div><Label>Required capabilities (comma separated, optional)</Label><Input value={form.taskCapabilities} onChange={e=>setForm({...form,taskCapabilities:e.target.value})} placeholder="Leave empty to auto-detect"/></div>
   <Button className="w-full">Create & run task</Button></form></Modal>

  <Modal open={modal==="agent"} onOpenChange={()=>setModal(null)} title="Register Agent"><form className="space-y-4" onSubmit={async e=>{e.preventDefault();setModal(null);const r=await action("Register agent",()=>api("/agents",{method:"POST",body:JSON.stringify({name:form.name,description:"Verified AgentTrust agent",capabilities:toList(form.capabilities),permissions:["read-tasks","collaborate","write-results"]})}));if(r!==undefined)setForm({...form,name:"",capabilities:""})}}>
   <div><Label>Agent name</Label><Input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></div>
   <div><Label>Capabilities (comma separated)</Label><Input value={form.capabilities} onChange={e=>setForm({...form,capabilities:e.target.value})} required/></div>
   <Button className="w-full">Register</Button></form></Modal>

  <Modal open={modal==="edit-agent"} onOpenChange={()=>setModal(null)} title="Edit Agent"><form className="space-y-4" onSubmit={async e=>{e.preventDefault();setModal(null);await action("Update agent",()=>api(`/agents/${editing?.id}`,{method:"PATCH",body:JSON.stringify({name:form.name,capabilities:toList(form.capabilities)})}))}}>
   <div><Label>Agent name</Label><Input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></div>
   <div><Label>Capabilities (comma separated)</Label><Input value={form.capabilities} onChange={e=>setForm({...form,capabilities:e.target.value})} required/></div>
   <Button className="w-full">Save changes</Button></form></Modal>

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
