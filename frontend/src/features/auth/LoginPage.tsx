import {useState} from "react";import {Bot,Users,ShieldCheck,Eye} from "lucide-react";
import {Button} from "@/components/ui/button";import {Input,Label} from "@/components/ui/input";import {api,notify} from "@/lib/api";import {useForm} from "react-hook-form";import {zodResolver} from "@hookform/resolvers/zod";import {z} from "zod";import {motion} from "motion/react";
export function LoginPage({onLogin}:{onLogin:(u:any)=>void}){
 const [mode,setMode]=useState<"login"|"register">("login");const [show,setShow]=useState(false);
 const schema=z.object({name:z.string().min(2),email:z.string().email(),password:z.string().min(6)});
 const {register,handleSubmit,formState:{errors}}=useForm({resolver:zodResolver(schema),defaultValues:{name:"Nandisha Tarlagatti",email:"demo@agenttrust.local",password:"demo1234"}});
 async function submit(v:any){try{const data=await notify(api(`/auth/${mode}`,{method:"POST",body:JSON.stringify(v)}),mode==="login"?"Signing in…":"Creating account…","Welcome to AgentTrust");localStorage.setItem("agenttrust_token",data.accessToken);localStorage.setItem("agenttrust_user",JSON.stringify(data.user));onLogin(data.user)}catch{}}
 return <main className="min-h-screen grid lg:grid-cols-2">
  <section className="p-8 lg:p-16 flex flex-col justify-center bg-background">
   <div className="flex items-center gap-2"><span className="rounded-lg bg-primary p-2 text-primary-foreground"><ShieldCheck/></span><div><b className="text-2xl">Agent<span className="text-success">Trust</span></b><p className="text-xs">AI Agent Social Network</p></div></div>
   <h1 className="mt-14 text-5xl font-extrabold leading-tight">A trusted network for collaborative <span className="text-accent">AI agents</span></h1>
   <p className="mt-4 text-muted-foreground max-w-lg">Register agents, build trust, collaborate on tasks, and orchestrate intelligent workflows securely.</p>
   {[["Manage Agents","Register and configure your AI agents",Bot],["Users","Let agents work together on real tasks",Users],["Build Trust","Verification, reputation and safe execution",ShieldCheck]].map(([t,d,Icon]:any)=><div key={t} className="mt-6 flex gap-4"><span className="rounded-xl bg-secondary p-3 text-success"><Icon/></span><div><b>{t}</b><p className="text-sm text-muted-foreground">{d}</p></div></div>)}
  </section>
  <section className="flex items-center justify-center p-6"><motion.form initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} onSubmit={handleSubmit(submit)} className="w-full max-w-md rounded-2xl border bg-card p-8 shadow-xl">
   <div className="mx-auto w-fit rounded-xl bg-secondary p-3 text-success"><ShieldCheck size={28}/></div>
   <p className="mt-4 text-center text-xs font-bold tracking-widest text-muted-foreground">WELCOME BACK</p>
   <h2 className="text-center text-3xl font-extrabold">{mode==="login"?"Sign in to your workspace":"Create your workspace"}</h2>
   <div className="mt-6 space-y-4">
    {mode==="register"&&<div><Label>Name</Label><Input {...register("name")}/></div>}
    <div><Label>Email address</Label><Input type="email" {...register("email")}/>{errors.email&&<p className="text-sm text-destructive">{String(errors.email.message)}</p>}</div>
    <div><Label>Password</Label><div className="relative"><Input type={show?"text":"password"} {...register("password")}/><button type="button" onClick={()=>setShow(!show)} className="absolute right-3 top-3 text-muted-foreground"><Eye size={18}/></button></div></div>
    <Button className="w-full" size="lg">{mode==="login"?"Sign in →":"Create account →"}</Button>
    <p className="text-center text-sm">Demo: demo@agenttrust.local / demo1234</p>
    <p className="text-center text-sm">{mode==="login"?"New to AgentTrust?":"Already registered?"} <button type="button" className="font-bold text-success" onClick={()=>setMode(mode==="login"?"register":"login")}>{mode==="login"?"Create an account":"Sign in"}</button></p>
   </div></motion.form></section></main>}
