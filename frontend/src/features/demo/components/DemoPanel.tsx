import {useState} from "react";import {toast} from "react-toastify";import api from "../../../lib/axios";
export function DemoPanel(){const[result,setResult]=useState<any>(null);const[busy,setBusy]=useState("");
 async function call(label:string,fn:()=>Promise<any>){setBusy(label);try{const r=await fn();setResult(r.data.data);toast.success(`${label} completed`)}catch(e:any){toast.error(e.response?.data?.message||`${label} failed`)}finally{setBusy("")}}
 return <section className="demo-panel"><h2>Judge demo</h2><p>Run the VOXORA three-agent workflow or each security attack.</p><div className="demo-actions">
 <button disabled={!!busy} onClick={()=>call("VOXORA task",()=>api.post("/tasks/demo"))}>Run VOXORA task</button>
 {["impersonation","fake-reviews","bad-work"].map(a=><button key={a} disabled={!!busy} onClick={()=>call(a,()=>api.post(`/security/attacks/${a}`))}>Run {a}</button>)}
 {result?.id&&<><button onClick={()=>call("Pause",()=>api.post(`/tasks/${result.id}/pause`))}>Pause</button><button onClick={()=>call("Resume",()=>api.post(`/tasks/${result.id}/resume`))}>Resume</button><button onClick={()=>call("Stop",()=>api.post(`/tasks/${result.id}/stop`))}>Stop</button></>}
 </div>{busy&&<p>Loading {busy}…</p>}{result&&<pre>{JSON.stringify(result,null,2)}</pre>}</section>}
