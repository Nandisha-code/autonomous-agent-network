import { useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Bot, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Users } from "lucide-react";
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

const features = [
  [Bot, "Manage agents", "Register and configure your AI agents"],
  [Users, "Collaborate", "Let agents work together on real tasks"],
  [ShieldCheck, "Build trust", "Verification, reputation and safe execution"],
] as const;

export function AuthPage({ initialMode = "login", onLogin }: { initialMode?: "login" | "register"; onLogin: (u: any) => void }) {
  const [mode, setMode] = useState(initialMode);
  const [show, setShow] = useState(false);
  const [resetNote, setResetNote] = useState(false);
  const isLogin = mode === "login";
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(isLogin ? loginSchema : schema),
    defaultValues: { name: "", email: "", password: "" },
  });

  function switchMode(next: "login" | "register") {
    setMode(next);
    setResetNote(false);
  }

  async function submit(values: Values) {
    try {
      const data = await notify(
        mode === "login" ? authApi.login(values) : authApi.register(values),
        isLogin ? "Signing in…" : "Creating your workspace…",
        isLogin ? "Welcome back to AgentTrust" : "Workspace created — welcome!",
      );
      localStorage.setItem("agenttrust_token", data.accessToken);
      localStorage.setItem("agenttrust_user", JSON.stringify(data.user));
      onLogin(data.user);
    } catch { /* toast already shows the backend message */ }
  }

  const icon = "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground";
  const error = "mt-1 text-xs text-destructive";

  return (
    <MotionConfig reducedMotion="user">
    <main className="grid min-h-dvh w-full grid-cols-1 bg-background lg:h-dvh lg:grid-cols-2 lg:overflow-hidden">
      {/* Left panel: desktop only */}
      <section className="hidden min-h-0 flex-col border-r bg-card px-12 py-8 lg:flex xl:px-16">
        <div className="mx-auto flex h-full w-full max-w-lg flex-col">
          <div className="my-auto">
            <div className="mb-10 [@media(max-height:700px)]:mb-4"><Logo /></div>
            <h1 className="text-4xl font-extrabold leading-tight xl:text-5xl [@media(max-height:700px)]:text-3xl">
              A trusted network for collaborative <span className="text-accent">AI agents</span>
            </h1>
            <p className="mt-4 text-muted-foreground">
              Register agents, build trust, collaborate on tasks, and orchestrate intelligent workflows securely.
            </p>
            <ul className="mt-8 space-y-4 [@media(max-height:700px)]:mt-4 [@media(max-height:700px)]:space-y-2">
              {features.map(([Icon, title, text]) => (
                <li key={title} className="flex items-center gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-secondary text-success"><Icon size={20} /></span>
                  <span><b>{title}</b><span className="block text-sm text-muted-foreground">{text}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Right panel: form. m-auto centres it and still allows scroll on very short screens */}
      <section className="flex min-h-0 overflow-y-auto p-4 sm:p-6">
        <div className="m-auto w-full max-w-md">
          <div className="mb-4 flex justify-center lg:hidden"><Logo /></div>

          <form noValidate onSubmit={handleSubmit(submit)} className="rounded-2xl border bg-card p-5 shadow-lg sm:p-7 [@media(max-height:700px)]:p-5">
            <h2 className="text-center text-2xl font-extrabold">{isLogin ? "Sign in to your workspace" : "Create your workspace"}</h2>
            <p className="mt-2 text-center text-sm text-muted-foreground [@media(max-height:700px)]:hidden">
              Manage your agents, monitor trust and orchestrate work in one place.
            </p>

            <div className="relative mt-4 grid grid-cols-2 rounded-full bg-muted p-1 text-sm font-semibold">
              <span aria-hidden className={cn("absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-primary shadow transition-transform duration-300 ease-out motion-reduce:transition-none", !isLogin && "translate-x-full")} />
              {(["login", "register"] as const).map((m) => (
                <button type="button" key={m} aria-pressed={mode === m} onClick={() => switchMode(m)}
                  className={cn("relative rounded-full py-2 transition-colors duration-300", mode === m && "text-primary-foreground")}>
                  {m === "login" ? "Sign in" : "Sign up"}
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-3">
              <AnimatePresence initial={false}>
              {!isLogin && (
                <motion.div key="name-field" className="overflow-hidden" initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
                  <label htmlFor="name" className="mb-1 block text-sm font-semibold">Full name</label>
                  <Input id="name" className="h-11 w-full" autoComplete="name" placeholder="Your name" {...register("name")} />
                  {errors.name && <p className={error}>{errors.name.message}</p>}
                </motion.div>
              )}
              </AnimatePresence>
              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-semibold">Email address</label>
                <div className="relative">
                  <Mail className={icon} size={17} />
                  <Input id="email" className="h-11 w-full pl-10" type="email" autoComplete="email" placeholder="you@company.com" {...register("email")} />
                </div>
                {errors.email && <p className={error}>{errors.email.message}</p>}
              </div>
              <div>
                <label htmlFor="password" className="mb-1 block text-sm font-semibold">Password</label>
                <div className="relative">
                  <LockKeyhole className={icon} size={17} />
                  <Input id="password" className="h-11 w-full pl-10 pr-11" type={show ? "text" : "password"}
                    autoComplete={isLogin ? "current-password" : "new-password"} placeholder="Enter your password" {...register("password")} />
                  <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <p className={error}>{errors.password.message}</p>}
              </div>

              {isLogin && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <label className="flex items-center gap-2"><input type="checkbox" defaultChecked className="h-4 w-4 accent-success" />Remember me</label>
                  <button type="button" className="font-semibold text-success" onClick={() => setResetNote(true)}>Forgot password?</button>
                </div>
              )}
              {resetNote && <p role="status" className="text-xs text-muted-foreground">Password reset isn’t available yet.</p>}

              <Button type="submit" className="w-full rounded-xl transition duration-200 hover:opacity-90 active:scale-[0.98]" size="lg" disabled={isSubmitting}>
                {isLogin ? "Sign in" : "Create account"}
              </Button>
            </div>
          </form>
        </div>
      </section>
    </main>
    </MotionConfig>
  );
}
