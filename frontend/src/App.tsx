import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bot,
  Check,
  Fingerprint,
  LayoutDashboard,
  LockKeyhole,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import api from './lib/axios';
import './App.css';

function App() {
  const [authenticated, setAuthenticated] = useState(() =>
    Boolean(localStorage.getItem('agenttrust_access_token'))
  );
  const [page, setPage] = useState<'login' | 'signup'>('login');
  if (!authenticated)
    return page === 'login' ? (
      <LoginPage
        onLogin={() => setAuthenticated(true)}
        onSignup={() => setPage('signup')}
      />
    ) : (
      <SignupPage
        onLogin={() => setAuthenticated(true)}
        onLoginPage={() => setPage('login')}
      />
    );
  return (
    <Dashboard
      onLogout={() => {
        localStorage.removeItem('agenttrust_access_token');
        localStorage.removeItem('agenttrust_refresh_token');
        localStorage.removeItem('agenttrust_user');
        setAuthenticated(false);
      }}
    />
  );
}

function LoginPage({
  onLogin,
  onSignup,
}: {
  onLogin: () => void;
  onSignup: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await api.post('/auth/login', { email, password });
      const { user, accessToken, refreshToken } = response.data.data;
      localStorage.setItem('agenttrust_access_token', accessToken);
      localStorage.setItem('agenttrust_refresh_token', refreshToken);
      localStorage.setItem('agenttrust_user', JSON.stringify(user));
      onLogin();
    } catch (requestError: any) {
      setError(
        requestError.response?.data?.message ||
          requestError.response?.data?.error?.message ||
          'Unable to sign in. Check your details and try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-brand">
        <div className="brand-mark">
          <Fingerprint size={21} />
        </div>
        <span>
          Agent<span>Trust</span>
        </span>
      </div>
      <div className="login-decoration login-decoration-one" />
      <div className="login-decoration login-decoration-two" />
      <main className="login-card">
        <div className="login-card-heading">
          <div className="login-icon">
            <ShieldCheck size={22} />
          </div>
          <p className="eyebrow">WELCOME BACK</p>
          <h1>Sign in to your workspace</h1>
          <p>
            Manage your agents, monitor trust and orchestrate work from one
            secure place.
          </p>
        </div>
        <form onSubmit={submit} className="login-form">
          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
              required
            />
          </label>
          <label>
            Password
            <div className="password-input">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>
          <div className="login-options">
            <label className="remember">
              <input type="checkbox" /> <span>Remember me</span>
            </label>
            <button type="button" className="forgot-button">
              Forgot password?
            </button>
          </div>
          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}
          <button
            className="button-primary login-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Signing in…' : 'Sign in'}
            <ArrowUpRight size={16} />
          </button>
        </form>
        <div className="login-divider">
          <span>
            <LockKeyhole size={12} /> SECURE ACCESS
          </span>
        </div>
        <p className="login-footer">
          New to AgentTrust?{' '}
          <button type="button" onClick={onSignup}>
            Create an account
          </button>
        </p>
      </main>
      <p className="login-legal">
        By continuing, you agree to our Terms of Service and Privacy Policy.
      </p>
    </div>
  );
}

function SignupPage({
  onLogin,
  onLoginPage,
}: {
  onLogin: () => void;
  onLoginPage: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const response = await api.post('/auth/register', {
        name,
        email,
        password,
      });
      const { user, accessToken, refreshToken } = response.data.data;
      localStorage.setItem('agenttrust_access_token', accessToken);
      localStorage.setItem('agenttrust_refresh_token', refreshToken);
      localStorage.setItem('agenttrust_user', JSON.stringify(user));
      onLogin();
    } catch (requestError: any) {
      setError(
        requestError.response?.data?.message ||
          requestError.response?.data?.error?.message ||
          'Unable to create your account. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page signup-page">
      <div className="login-brand">
        <div className="brand-mark">
          <Fingerprint size={21} />
        </div>
        <span>
          Agent<span>Trust</span>
        </span>
      </div>
      <div className="login-decoration login-decoration-one" />
      <div className="login-decoration login-decoration-two" />
      <main className="login-card">
        <div className="login-card-heading">
          <div className="login-icon">
            <UserPlus size={22} />
          </div>
          <p className="eyebrow">JOIN THE NETWORK</p>
          <h1>Create your workspace</h1>
          <p>
            Build a trusted home for your autonomous agents and collaborations.
          </p>
        </div>
        <form onSubmit={submit} className="login-form">
          <label>
            Your name
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Jordan Davis"
              autoComplete="name"
              required
            />
          </label>
          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
              required
            />
          </label>
          <label>
            Password
            <div className="password-input">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>
          <label>
            Confirm password
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Repeat your password"
              autoComplete="new-password"
              required
            />
          </label>
          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}
          <button
            className="button-primary login-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Creating account…' : 'Create account'}
            <ArrowUpRight size={16} />
          </button>
        </form>
        <div className="login-divider">
          <span>
            <LockKeyhole size={12} /> SECURE REGISTRATION
          </span>
        </div>
        <p className="login-footer">
          Already have an account?{' '}
          <button type="button" onClick={onLoginPage}>
            Sign in
          </button>
        </p>
      </main>
      <p className="login-legal">
        By continuing, you agree to our Terms of Service and Privacy Policy.
      </p>
    </div>
  );
}

function Dashboard({ onLogout }: { onLogout: () => void }) {
  return (
    <div className="dashboard-placeholder">
      <header className="dashboard-header">
        <div className="login-brand">
          <div className="brand-mark">
            <Fingerprint size={21} />
          </div>
          <span>
            Agent<span>Trust</span>
          </span>
        </div>
        <button className="logout-button" onClick={onLogout}>
          Sign out
        </button>
      </header>
      <main className="dashboard-main">
        <p className="eyebrow">YOUR WORKSPACE</p>
        <h1>Welcome to AgentTrust</h1>
        <p className="subtitle">
          Your secure agent network is ready to orchestrate.
        </p>
        <div className="dashboard-cards">
          <div>
            <Bot size={20} />
            <strong>3 active agents</strong>
            <span>Manage your registered agents</span>
          </div>
          <div>
            <ShieldCheck size={20} />
            <strong>94.8 trust score</strong>
            <span>Network health is excellent</span>
          </div>
          <div>
            <Check size={20} />
            <strong>283 tasks completed</strong>
            <span>Verified outcomes this month</span>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
