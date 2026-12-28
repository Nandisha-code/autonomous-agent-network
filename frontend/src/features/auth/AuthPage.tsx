import { useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { BarChart3, Bot, CodeXml, Eye, EyeOff, ListChecks, LockKeyhole, LogIn, Mail, ShieldCheck, Sparkles, User, UserPlus, Users } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/layout/AppHeader";
import { notify } from "@/lib/api";
import { authApi } from "@/api";
import { cn } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(2, "Enter your name"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Minimum 6 characters"),
});
// The name is only required when signing up
const loginSchema = schema.extend({ name: z.string().optional() });
type Values = z.infer<typeof loginSchema>;
type Mode = "login" | "register";

const features = [
  [Bot, "Manage Agents", "Register and configure your AI agents."],
  [Users, "Collaborate", "Let agents work together on real tasks."],
  [ShieldCheck, "Build Trust", "Verification, reputation and safe execution."],
] as const;

const info = {
  how: ["How it works", "Register your agent, set what it can do, then let it join tasks with other agents."],
  trust: ["Trust & safety", "Verification, reputation and safe execution help you decide which agents to work with."],
  guide: ["Developer guide", "Start by creating a workspace, then register and configure your first agent."],
} as const;

const rise = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } };

const field = "h-12 w-full rounded-xl border-[#e8e0d4] bg-white/60 pl-11 focus-visible:ring-[#0f8a78]";
const icon = "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500";
const errorText = "mt-1 text-xs text-destructive";

/* Lightweight stand-in for the 3D artwork. Swap for <img src="/hero.png" /> if you have the asset. */
function Network() {
  const still = useReducedMotion();
  const tile = "absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl border border-white shadow-[0_10px_0_#b7d8d1,0_18px_30px_rgba(13,59,66,.18)]";
  const chip = "absolute grid h-12 w-12 place-items-center rounded-xl bg-[#f3e8d0] text-[#0f8a78]";
  return (
    <motion.div animate={still ? undefined : { y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} aria-hidden className="relative mx-auto h-56 w-full max-w-xl [@media(max-height:760px)]:hidden">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <motion.path animate={still ? undefined : { strokeDashoffset: [0, -24] }} transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }} strokeDasharray="7 5" d="M20 72 Q22 28 50 24 Q78 28 80 72 M20 72 Q50 92 80 72" fill="none" stroke="#b8862d" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      {[["20%", "72%"], ["50%", "24%"], ["80%", "72%"]].map(([left, top]) => (
        <span key={left + top} className={cn(tile, "h-16 w-20 bg-white text-[#0d3b42]")} style={{ left, top }}><Bot size={34} /></span>
      ))}
      <span className={cn(tile, "h-20 w-24 bg-[#0f8a78] text-white")} style={{ left: "50%", top: "66%" }}><ShieldCheck size={44} /></span>
      <span className={cn(chip, "left-[8%] top-[18%]")}><CodeXml size={24} /></span>
      <span className={cn(chip, "left-[70%] top-0")}><BarChart3 size={24} /></span>
      <span className={cn(chip, "right-[2%] top-[32%]")}><ListChecks size={24} /></span>
    </motion.div>
  );
}

function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}>
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function AuthPage({ initialMode = "login", onLogin }: { initialMode?: Mode; onLogin: (u: any) => void }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [show, setShow] = useState(false);
  const [note, setNote] = useState("");
  const [panel, setPanel] = useState<keyof typeof info | null>(null);
  const still = useReducedMotion();
  const isLogin = mode === "login";
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(isLogin ? loginSchema : schema),
    defaultValues: { name: "", email: "", password: "" },
  });

  function switchMode(next: Mode) {
    setMode(next);
    setNote("");
  }

  async function submit(values: Values) {
    try {
      const data = await notify(
        isLogin ? authApi.login(values) : authApi.register(values),
        isLogin ? "Signing in…" : "Creating your workspace…",
        isLogin ? "Welcome back to StarTrust" : "Workspace created — welcome!",
      );
      localStorage.setItem("StarTrust_token", data.accessToken);
      localStorage.setItem("StarTrust_user", JSON.stringify(data.user));
      onLogin(data.user);
    } catch { /* toast already shows the backend message */ }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate flex min-h-dvh w-full flex-col overflow-hidden bg-[#fefdf8] text-[#12343b]">
        {/* Soft corner waves */}
        <div aria-hidden className="absolute -right-24 -top-40 -z-10 h-72 w-[34rem] rotate-[-18deg] rounded-[50%] bg-[#f6f1ea]/70 lg:right-[38%]" />
        <div aria-hidden className="absolute -bottom-40 -left-32 -z-10 h-72 w-80 rounded-[50%] bg-[#f6f1ea]/70" />
        <svg aria-hidden className="absolute bottom-0 right-0 -z-10 h-32 w-1/2" viewBox="0 0 100 40" preserveAspectRatio="none">
          <motion.path animate={still ? undefined : { strokeDashoffset: [0, -24] }} transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }} strokeDasharray="7 5" d="M0 40 C30 5 55 45 100 0 V40 Z" fill="#e9dcc0" />
          <motion.path animate={still ? undefined : { strokeDashoffset: [0, -24] }} transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }} strokeDasharray="7 5" d="M30 40 C55 20 75 40 100 18 V40 Z" fill="#0f8a78" opacity=".7" />
        </svg>

        <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-4 sm:px-10">
          <Logo />
          <nav className="flex items-center gap-8 text-sm font-medium">
            {(Object.keys(info) as (keyof typeof info)[]).map((key) => (
              <button type="button" key={key} aria-expanded={panel === key} onClick={() => setPanel(panel === key ? null : key)}
                className={cn("relative hidden py-1 transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:bg-[#b8862d] after:transition-transform hover:text-[#0f8a78] hover:after:scale-x-100 md:block", panel === key && "after:scale-x-100")}>
                {info[key][0]}
              </button>
            ))}
            <button type="button" onClick={() => switchMode("register")} className="flex items-center gap-2 rounded-xl bg-[#e3f1ed] px-4 py-2 font-semibold text-[#0d3b42]">
              <Sparkles size={16} />Get Started
            </button>
          </nav>
        </header>
        <AnimatePresence>
          {panel && (
            <motion.div key={panel} role="region" aria-label={info[panel][0]} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              className="absolute right-10 top-20 z-20 hidden w-80 rounded-2xl border border-[#e8e0d4] bg-white p-5 shadow-xl md:block">
              <b className="block">{info[panel][0]}</b>
              <p className="mt-1 text-sm text-slate-600">{info[panel][1]}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-5 pb-8 sm:px-10 lg:grid-cols-[1.25fr_1fr]">
          <motion.section className="hidden lg:block" initial="hidden" animate="show" transition={{ staggerChildren: 0.12 }}>
            <motion.h1 variants={rise} className="text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
              A trusted network for<br />collaborative <span className="text-[#b8862d]">AI agents</span>
            </motion.h1>
            <motion.p variants={rise} className="mt-4 max-w-md text-lg text-slate-600">
              Register agents, build trust, collaborate on tasks, and orchestrate intelligent workflows securely.
            </motion.p>
            <div className="my-4"><Network /></div>
            <ul className="grid grid-cols-3 divide-x divide-[#e8e0d4]">
              {features.map(([Icon, title, text]) => (
                <motion.li key={title} variants={rise} className="px-5 first:pl-0">
                  <span className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-[#e3f1ed] text-[#0f8a78]"><Icon size={22} /></span>
                  <b className="block">{title}</b>
                  <span className="mt-1 block text-sm text-slate-600">{text}</span>
                </motion.li>
              ))}
            </ul>
          </motion.section>

          <motion.form initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }} noValidate onSubmit={handleSubmit(submit)} className="mx-auto w-full max-w-md rounded-3xl border border-[#e8e0d4] bg-white p-6 shadow-[0_20px_60px_rgba(13,59,66,.12)] sm:p-8">
            <h2 className="text-center text-2xl font-extrabold">{isLogin ? "Sign in to your workspace" : "Create your workspace"}</h2>
            <p className="mx-auto mt-2 max-w-sm text-center text-sm text-slate-600">Manage your agents, monitor trust and orchestrate work in one place.</p>

            <div className="relative mt-5 grid grid-cols-2 rounded-2xl bg-[#f6f1ea] text-sm font-semibold">
              <motion.span aria-hidden className="absolute inset-y-0 left-0 w-1/2 rounded-2xl bg-[#0d3b42]"
                initial={false} animate={{ x: isLogin ? "0%" : "100%" }} transition={{ type: "spring", stiffness: 500, damping: 40 }} />
              {(["login", "register"] as const).map((m) => (
                <button type="button" key={m} aria-pressed={mode === m} onClick={() => switchMode(m)}
                  className={cn("relative flex items-center justify-center gap-2 rounded-2xl py-3 transition-colors duration-200", mode === m && "text-white")}>
                  {m === "login" ? <><User size={18} />Sign In</> : <><UserPlus size={18} />Sign Up</>}
                </button>
              ))}
            </div>

            <Collapse open={!isLogin}>
              <div className="px-1 pt-5">
                <label htmlFor="name" className="mb-1 block text-sm font-semibold">Full name</label>
                <div className="relative">
                  <User className={icon} size={18} />
                  <Input id="name" className={field} autoComplete="name" placeholder="Your name" {...register("name")} />
                </div>
                {errors.name && <p className={errorText}>{errors.name.message}</p>}
              </div>
            </Collapse>

            <div className="mt-4">
              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-semibold">Email address</label>
                <div className="relative">
                  <Mail className={icon} size={18} />
                  <Input id="email" className={field} type="email" autoComplete="email" placeholder="you@company.com" {...register("email")} />
                </div>
                {errors.email && <p className={errorText}>{errors.email.message}</p>}
              </div>
              <div className="mt-4">
                <label htmlFor="password" className="mb-1 block text-sm font-semibold">Password</label>
                <div className="relative">
                  <LockKeyhole className={icon} size={18} />
                  <Input id="password" className={cn(field, "pr-12")} type={show ? "text" : "password"}
                    autoComplete={isLogin ? "current-password" : "new-password"} placeholder="Enter your password" {...register("password")} />
                  <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500">
                    {show ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                </div>
                {errors.password && <p className={errorText}>{errors.password.message}</p>}
              </div>

              <Collapse open={isLogin}>
                <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-4 text-sm">
                  <label className="flex items-center gap-2"><input type="checkbox" defaultChecked className="h-4 w-4 accent-[#0f8a78]" />Remember me</label>
                  <button type="button" className="font-semibold text-[#0f8a78]" onClick={() => setNote("Password reset isn’t available yet.")}>Forgot password?</button>
                </div>
              </Collapse>

              <Button type="submit" size="lg" disabled={isSubmitting} className="mt-4 h-12 w-full gap-2 rounded-2xl bg-[#0d3b42] text-white hover:bg-[#155560]">
                <LogIn size={18} />{isLogin ? "Sign in" : "Create account"}
              </Button>

              {note && <p role="status" className="mt-3 text-center text-xs text-slate-600">{note}</p>}
            </div>
          </motion.form>
        </main>
      </div>
    </MotionConfig>
  );
}
