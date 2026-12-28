import { useState } from "react";
import { motion } from "motion/react";
import { Bot, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles, Users } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Logo } from "@/components/layout/AppHeader";
import { api, notify } from "@/lib/api";
import { cn } from "@/lib/utils";

const schema = z.object({
  name: z.string().optional(),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Minimum 6 characters"),
});
type Values = z.infer<typeof schema>;
const features = [
  [Bot, "Manage Agents", "Register and configure your AI agents"],
  [Users, "Collaborate", "Let agents work together on real tasks"],
  [ShieldCheck, "Build Trust", "Verification, reputation and safe execution"],
] as const;

export function AuthPage({ initialMode = "login", onLogin }: { initialMode?: "login" | "register"; onLogin: (u: any) => void }) {
  const [mode, setMode] = useState(initialMode);
  const [show, setShow] = useState(false);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "" },
  });

  async function submit(values: Values) {
    if (mode === "register" && (!values.name || values.name.trim().length < 2)) {
      setError("name", { message: "Enter your name" });
      return;
    }
    try {
      const data = await notify(
        api(`/auth/${mode}`, { method: "POST", body: JSON.stringify(values) }),
        mode === "login" ? "Signing in…" : "Creating your workspace…",
        mode === "login" ? "Welcome back to AgentTrust" : "Workspace created — welcome!",
      );
      localStorage.setItem("agenttrust_token", data.accessToken);
      localStorage.setItem("agenttrust_user", JSON.stringify(data.user));
      onLogin(data.user);
    } catch { /* toast already shows the backend message */ }
  }

  return <main className="auth-shell min-h-screen p-3 sm:p-6">
    <div className="grid h-full w-full lg:grid-cols-2">
      <section className="auth-hero relative flex flex-col justify-center overflow-hidden p-8 sm:p-12 lg:p-16">
        <div className="absolute left-8 top-8"><Logo /></div>
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5 }} className="relative mt-20 lg:mt-10">
          <h1 className="max-w-lg text-4xl font-extrabold leading-tight sm:text-5xl">
            A trusted network for collaborative <span className="text-accent">AI agents</span>
          </h1>
          <p className="mt-4 max-w-md text-muted-foreground">Register agents, build trust, collaborate on tasks, and orchestrate intelligent workflows securely.</p>
          <div className="mt-6 space-y-3">
            {features.map(([Icon, title, text], i) =>
              <motion.div key={title} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .15 + i * .12 }} className="flex gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-secondary text-success shadow-sm"><Icon size={20} /></span>
                <span><b>{title}</b><span className="block text-sm text-muted-foreground">{text}</span></span>
              </motion.div>)}
          </div>
          <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 4 }} className="auth-orb mx-auto mt-6 hidden h-24 w-44 place-items-center rounded-[2rem] lg:grid">
            <span className="grid h-20 w-20 place-items-center rounded-3xl bg-card text-success shadow-xl"><ShieldCheck size={42} /></span>
          </motion.div>
        </motion.div>
      </section>

      <section className="flex items-center justify-center bg-background p-4">
        <motion.form key={mode} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} onSubmit={handleSubmit(submit)}
          className="w-full max-w-md rounded-2xl border bg-card p-5 shadow-xl">
          <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-secondary text-success"><ShieldCheck size={28} /></div>
          <p className="mt-3 text-center text-[11px] font-bold tracking-[.25em] text-muted-foreground">{mode === "login" ? "WELCOME BACK" : "GET STARTED"}</p>
          <h2 className="mt-1 text-center text-2xl font-extrabold">{mode === "login" ? "Sign in to your workspace" : "Create your workspace"}</h2>
          <p className="mt-2 text-center text-sm text-muted-foreground">Manage your agents, monitor trust and orchestrate work from one secure place.</p>

          <div className="mt-4 grid grid-cols-2 rounded-full bg-muted p-1 text-sm font-semibold">
            {(["login", "register"] as const).map((m) =>
              <button type="button" key={m} onClick={() => { setMode(m); reset({ name: "", email: "", password: "" }); }} className={cn("rounded-full py-2 transition", mode === m && "bg-primary text-primary-foreground shadow")}>
                {m === "login" ? "Sign in" : "Sign up"}</button>)}
          </div>

          <div className="mt-4 space-y-3">
            {mode === "register" && <div><Label>Full name</Label><Input placeholder="Your name" {...register("name")} />
              {errors.name && <p className="mt-1 text-sm text-destructive">{errors.name.message}</p>}</div>}
            <div><Label>Email address</Label>
              <div className="relative"><Mail className="absolute left-3 top-3.5 text-muted-foreground" size={17} />
                <Input className="pl-10" type="email" placeholder="you@company.com" {...register("email")} /></div>
              {errors.email && <p className="mt-1 text-sm text-destructive">{errors.email.message}</p>}</div>
            <div><Label>Password</Label>
              <div className="relative"><LockKeyhole className="absolute left-3 top-3.5 text-muted-foreground" size={17} />
                <Input className="pl-10 pr-11" type={show ? "text" : "password"} placeholder="Enter your password" {...register("password")} />
                <button type="button" aria-label="Show password" onClick={() => setShow(!show)} className="absolute right-3 top-3 text-muted-foreground">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
              {errors.password && <p className="mt-1 text-sm text-destructive">{errors.password.message}</p>}</div>

            {mode === "login" && <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" defaultChecked className="h-4 w-4 accent-success" />Remember me</label>
              <button type="button" className="font-semibold text-success" onClick={() => setMode("register")}>Forgot password?</button></div>}

            <Button type="submit" className="w-full rounded-xl" size="lg" disabled={isSubmitting}>
              <Sparkles size={17} />{mode === "login" ? "Sign in →" : "Create account →"}</Button>
            <p className="text-center text-xs font-semibold tracking-widest text-muted-foreground">🛡 SECURE ACCESS</p>
            <p className="text-center text-sm text-muted-foreground">Demo account is available from the project README</p>
            <p className="text-center text-sm">{mode === "login" ? "New to AgentTrust?" : "Already registered?"}{" "}
              <button type="button" className="font-bold text-success" onClick={() => setMode(mode === "login" ? "register" : "login")}>
                {mode === "login" ? "Create an account" : "Sign in"}</button></p>
          </div>
        </motion.form>
      </section>
    </div>
  </main>;
}
