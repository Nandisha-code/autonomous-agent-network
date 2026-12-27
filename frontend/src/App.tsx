import { useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowUpRight,
  Fingerprint,
  LockKeyhole,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import api from "./lib/axios";
import { AppLayout } from "./components/layout/AppLayout";
import { WorkspacePage } from "./pages/WorkspacePage";
import "./App.css";
import {ToastContainer} from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function App() {
  const [authenticated, setAuthenticated] = useState(() =>
    Boolean(localStorage.getItem("agenttrust_access_token")),
  );
  const [page, setPage] = useState("dashboard");
  const logout = () => {
    localStorage.removeItem("agenttrust_access_token");
    localStorage.removeItem("agenttrust_refresh_token");
    localStorage.removeItem("agenttrust_user");
    setAuthenticated(false);
  };
  if (!authenticated)
    return <AuthScreen onAuthenticated={() => setAuthenticated(true)} />;
  return (<><ToastContainer position="top-right"/><AppLayout active={page} onNavigate={setPage} onLogout={logout}>
      <WorkspacePage page={page} onNavigate={setPage} />
    </AppLayout></>);

}

function AuthScreen({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [signup, setSignup] = useState(false);
  return (
    <AuthForm
      signup={signup}
      onToggle={() => setSignup(!signup)}
      onAuthenticated={onAuthenticated}
    />
  );
}
function AuthForm({
  signup,
  onToggle,
  onAuthenticated,
}: {
  signup: boolean;
  onToggle: () => void;
  onAuthenticated: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (signup && password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const response = await api.post(
        signup ? "/auth/register" : "/auth/login",
        signup ? { name, email, password } : { email, password },
      );
      const data = response.data.data;
      localStorage.setItem("agenttrust_access_token", data.accessToken);
      localStorage.setItem("agenttrust_refresh_token", data.refreshToken);
      localStorage.setItem("agenttrust_user", JSON.stringify(data.user));
      onAuthenticated();
    } catch (e: any) {
      setError(
        e.response?.data?.message ||
          "Unable to complete your request. Try again.",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="auth-page">
      <div className="auth-brand">
        <span className="brand-mark">
          <Fingerprint size={20} />
        </span>
        <span>
          Agent<span>Trust</span>
        </span>
      </div>
      <div className="auth-orbit orbit-one" />
      <div className="auth-orbit orbit-two" />
      <main className="auth-card">
        <div className="auth-heading">
          <span className="auth-icon">
            {signup ? <UserPlus size={21} /> : <ShieldCheck size={21} />}
          </span>
          <span className="eyebrow">
            {signup ? "JOIN THE NETWORK" : "SECURE WORKSPACE ACCESS"}
          </span>
          <h1>{signup ? "Create your workspace" : "Welcome back"}</h1>
          <p>
            {signup
              ? "Build a trusted home for your autonomous agents."
              : "Manage agents, monitor trust and orchestrate work from one place."}
          </p>
        </div>
        <form onSubmit={submit}>
          {signup && (
            <label>
              Your name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Davis"
                required
              />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              minLength={8}
              required
            />
          </label>
          {signup && (
            <label>
              Confirm password
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repeat your password"
                required
              />
            </label>
          )}
          {error && <div className="auth-error">{error}</div>}
          <button className="auth-submit" disabled={loading}>
            {loading ? "Working..." : signup ? "Create account" : "Sign in"}
            <ArrowUpRight size={16} />
          </button>
        </form>
        <div className="auth-divider">
          <span>
            <LockKeyhole size={12} /> ENCRYPTED ACCESS
          </span>
        </div>
        <p className="auth-switch">
          {signup ? "Already have an account?" : "New to AgentTrust?"}{" "}
          <button onClick={onToggle}>
            {signup ? "Sign in" : "Create an account"}
          </button>
        </p>
      </main>
      <p className="auth-legal">
        AgentTrust · Secure infrastructure for trusted autonomous collaboration
      </p>
    </div>
  );
}
export default App;
