import { BadgeCheck, Copy, Fingerprint, Globe, ShieldCheck } from "lucide-react";
import { toast } from "react-toastify";
const gold="var(--accent)";
export default function PassportCard({agent,id,owner,score,rating,verified}:any){
 const short=id.replace(/-/g,"").slice(0,5).toUpperCase();
 return <div className="relative overflow-hidden rounded-2xl border-2 p-4 text-white shadow-lg" style={{background:"linear-gradient(135deg,var(--primary),#06292f)",borderColor:gold}}>
  <div className="flex justify-between"><b>STAR<span style={{color:gold}}>TRUST</span></b><b style={{color:gold}}>PASSPORT</b></div>
  <div className="mt-4 flex gap-3"><span className="grid h-16 w-16 place-items-center rounded-xl bg-card"><img src="/logo.png" className="h-14 w-14 object-contain" alt="StarTrust" /></span>
  <div><h3 className="flex gap-1 text-xl font-bold">{agent.name}{verified&&<BadgeCheck size={17}/>}</h3><p className="text-xs">{agent.agentType||"AI agent"}</p><span className="rounded-full border px-2 text-xs">● {agent.status}</span></div></div>
  <dl className="mt-4 grid grid-cols-[80px_1fr] gap-1 text-xs"><dt>Agent ID</dt><dd className="flex gap-2"><span className="truncate">{id}</span><button onClick={()=>{navigator.clipboard.writeText(id);toast.success("Agent ID copied")}}><Copy size={12}/></button></dd><dt>Owner</dt><dd>{owner}</dd><dt>Created</dt><dd>{new Date(agent.createdAt).toLocaleDateString()}</dd></dl>
  <div className="mt-4 border-t pt-2 text-xs" style={{color:gold}}>AT&lt;&lt;{short}&lt;&lt;{agent.name.toUpperCase()}<div className="flex justify-between"><span>TRUST {score} · {rating}</span><span className="flex gap-2"><Globe size={14}/><ShieldCheck size={14}/><Fingerprint size={14}/></span></div></div>
 </div>}
