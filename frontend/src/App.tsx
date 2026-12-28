import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  ListTodo,
  Bot,
  Search,
  Workflow,
  Activity,
  MessagesSquare,
  Star,
  Trophy,
  Lock,
  Swords,
  Plus,
  Bell,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { notify } from '@/lib/api';
import {
  agentsApi,
  dashboardApi,
  discoveryApi,
  monitoringApi,
  reputationApi,
  securityApi,
  tasksApi,
  reviewsApi,
  notificationsApi,
} from '@/api';
import { Button } from '@/components/ui/button';
import { Input, Textarea, Label } from '@/components/ui/input';
import { Modal } from '@/components/ui/dialog';
import { Sidebar } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { LoginPage } from '@/features/auth/LoginPage';
import { useAuthStore } from '@/lib/store';
import { AppHeader } from '@/components/layout/AppHeader';
import { PageHeader } from '@/components/layout/PageHeader';
import { WorkspacePage } from '@/pages';

const NAV = [
  ['overview', 'Overview', LayoutDashboard, 'Workspace'],
  ['tasks', 'Tasks', ListTodo, 'Workspace'],
  ['agents', 'Agents', Bot, 'Workspace'],
  ['discovery', 'Discovery', Search, 'Workspace'],
  ['orchestration', 'Orchestration', Workflow, 'Audit Logs'],
  ['runtime', 'Agent runtime', Activity, 'Audit Logs'],
  ['communication', 'Communication', MessagesSquare, 'Audit Logs'],
  ['reviews', 'Reviews', Star, 'Trust & safety'],
  ['reputation', 'Trust Passport', Trophy, 'Trust & safety'],
  ['security', 'Security', Lock, 'Trust & safety'],
  ['notifications', 'Notifications', Bell, 'Trust & safety'],
].map(([id, label, icon, group]: any) => ({ id, label, icon, group }));
const initialData = {
  overview: {},
  runtimeOverview: {},
  agents: [],
  executions: [],
  tasks: [],
  discovery: [],
  reviews: [],
  reputation: [],
  events: [],
  audit: [],
  notifications: [],
};
const initialForm = {
  title: 'VOXORA - Chat Application Plan',
  description:
    'I want to develop a VOXORA messaging application. Prepare its features, technology stack, architecture and development roadmap.',
  name: 'QAAgent',
  capabilities: 'testing, quality analysis',
  attack: 'impersonation',
};
const asArray = (value: any) => (Array.isArray(value) ? value : []);

export default function App() {
  const { user, setUser } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const page = location.pathname.replace('/', '') || 'overview';
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [data, setData] = useState<any>(initialData);
  const [modal, setModal] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('agenttrust_sidebar') === 'collapsed'
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [form, setForm] = useState<any>(initialForm);
  const load = useCallback(async () => {
    if (!localStorage.getItem('agenttrust_token')) return;
    setLoading(true);
    const requests = {
      overview: dashboardApi.overview(),
      runtimeOverview: monitoringApi.overview(),
      executions: monitoringApi.executions(),
      agents: agentsApi.list(),
      tasks: tasksApi.list(),
      discovery: discoveryApi.search(),
      reviews: reviewsApi.list(),
      reputation: reputationApi.leaderboard(),
      events: securityApi.events(),
      audit: monitoringApi.auditLogs(),
      notifications: notificationsApi.list(),
    };
    const results = await Promise.allSettled(Object.values(requests));
    setData((current: any) => {
      const next = { ...current };
      Object.keys(requests).forEach((key, index) => {
        if (results[index].status === 'fulfilled')
          next[key] = (results[index] as PromiseFulfilledResult<any>).value;
      });
      return next;
    });
    setLoading(false);
    const failed = results.find((result) => result.status === 'rejected') as
      | PromiseRejectedResult
      | undefined;
    if (failed)
      toast.error(
        failed.reason?.message || 'Some workspace data could not be loaded.'
      );
  }, []);
  useEffect(() => {
    if (user) load();
  }, [user, load]);
  useQuery({
    queryKey: ['health'],
    queryFn: () => dashboardApi.health().catch(() => dashboardApi.overview()),
    enabled: !!user,
    retry: false,
  });
  useEffect(() => {
    if (!user || page !== 'runtime') return;
    const refresh = window.setInterval(load, 10000);
    return () => window.clearInterval(refresh);
  }, [user, page, load]);
  const agents = useMemo(
    () =>
      asArray(data.agents).filter((agent) =>
        JSON.stringify(agent).toLowerCase().includes(query.toLowerCase())
      ),
    [data.agents, query]
  );
  const tasks = useMemo(
    () =>
      asArray(data.tasks).filter((item) =>
        JSON.stringify(item).toLowerCase().includes(query.toLowerCase())
      ),
    [data.tasks, query]
  );
  if (!user)
    return (
      <LoginPage
        initialMode={location.pathname === '/signup' ? 'register' : 'login'}
        onLogin={(loggedInUser: any) => {
          setUser(loggedInUser);
          navigate('/');
        }}
      />
    );
  const action = async (label: string, fn: () => Promise<any>) => {
    try {
      const result = await notify(fn(), `${label}...`, `${label} completed`);
      await load();
      return result;
    } catch {
      await load();
    }
  };
  const runAttack = (type: string) =>
    action(`${type} attack`, () => securityApi.attack(type));
  const task = data.tasks?.[0];
  const control = (controlAction: string, targetTaskId?: string) => {
    const targetId = targetTaskId || task?.id;
    return targetId
      ? action(`Task ${controlAction}`, () =>
          tasksApi.control(targetId, controlAction)
        )
      : undefined;
  };
  const logout = () => {
    localStorage.clear();
    setUser(null);
    toast.success('Signed out');
  };
  const setPage = (id: string) => navigate(id === 'overview' ? '/' : `/${id}`);
  const currentNav = NAV.find((item) => item.id === page) || NAV[0];
  const descriptions: Record<string, string> = {
    overview: 'Monitor your trusted agent network.',
    tasks: 'Create and track collaborative agent tasks.',
    agents: 'Register, verify and manage your AI agents.',
    discovery: 'Find the best agents for each capability.',
    assignments: 'Manage agent-to-task assignments.',
    orchestration: 'Create, monitor and manage multi-agent workflows.',
    runtime: 'Monitor workflow executions and agent activity.',
    communication: 'Review signed messages and workflow handoffs.',
    verification: 'Verify identities, capabilities and task results.',
    reviews: 'Review completed task outcomes and feedback.',
    reputation:
      'Verified identity, performance and trust history for AI agents.',
    security: 'Monitor security events and attack simulations.',
    notifications: 'View live workspace activity notifications.',
    settings: 'Configure your workspace preferences.',
  };
  const pageAction =
    page === 'agents' ? (
      <Button onClick={() => setModal('agent')}>
        <Plus size={16} />
        Register Agent
      </Button>
    ) : page === 'tasks' ? (
      <Button onClick={() => setModal('task')}>
        <Plus size={16} />
        Create Task
      </Button>
    ) : page === 'security' ? (
      <Button onClick={() => setModal('attack')}>
        <Swords size={16} />
        Attack Simulation
      </Button>
    ) : undefined;
  const pageStatus =
    page === 'orchestration'
      ? 'Orchestrator Online'
      : page === 'runtime'
        ? 'System Operational'
        : undefined;
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar
        items={NAV}
        active={page}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onSelect={setPage}
        user={user}
        onLogout={logout}
      />
      <main className="min-w-0 flex-1 px-4 pb-4 pt-0 md:px-8 md:pb-8 md:pt-0">
        <AppHeader
          user={user}
          query={query}
          onQuery={setQuery}
          onToggleSidebar={() => {
            if (window.innerWidth < 768) setMobileOpen(true);
            else {
              const next = !collapsed;
              setCollapsed(next);
              localStorage.setItem(
                'agenttrust_sidebar',
                next ? 'collapsed' : 'open'
              );
            }
          }}
          onProfile={() => setModal('profile')}
          onLogout={logout}
          onNavigate={(href) => navigate(href)}
        />
        <PageHeader
          title={currentNav.label}
          icon={currentNav.icon}
          onNavigate={setPage}
          description={descriptions[page] || descriptions.overview}
          status={pageStatus}
          action={pageAction}
        />
        <WorkspacePage
          page={page}
          data={data}
          agents={agents}
          tasks={tasks}
          task={task}
          loading={loading}
          onLoad={load}
          onAction={action}
          onModal={setModal}
          onControl={control}
          onAttack={runAttack}
        />
      </main>
      <Modal
        open={modal === 'task'}
        onOpenChange={() => setModal(null)}
        title="Create Task"
      >
        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setModal(null);
            await action('Create task', async () => {
              const created = await tasksApi.create(form);
              return tasksApi.run(created.id);
            });
          }}
        >
          <div>
            <Label>Task title</Label>
            <Input
              value={form.title}
              onChange={(event) =>
                setForm({ ...form, title: event.target.value })
              }
              required
            />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              required
            />
          </div>
          <Button className="w-full">Create &amp; run task</Button>
        </form>
      </Modal>
      <Modal
        open={modal === 'agent'}
        onOpenChange={() => setModal(null)}
        title="Register Agent"
      >
        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setModal(null);
            await action('Register agent', () =>
              agentsApi.create({
                name: form.name,
                description: 'Verified AgentTrust agent',
                capabilities: form.capabilities
                  .split(',')
                  .map((item: string) => item.trim()),
                permissions: ['read-tasks', 'collaborate', 'write-results'],
              })
            );
          }}
        >
          <div>
            <Label>Agent name</Label>
            <Input
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              required
            />
          </div>
          <div>
            <Label>Capabilities (comma separated)</Label>
            <Input
              value={form.capabilities}
              onChange={(event) =>
                setForm({ ...form, capabilities: event.target.value })
              }
              required
            />
          </div>
          <Button className="w-full">Register</Button>
        </form>
      </Modal>
      <Modal
        open={modal?.startsWith('stop:')}
        onOpenChange={() => setModal(null)}
        title="Stop Execution?"
      >
        <p>
          This will stop the current task execution. Backend will enforce it.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setModal(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={async () => {
              const selectedTaskId = modal?.split(':')[1];
              setModal(null);
              await control('stop', selectedTaskId);
            }}
          >
            Stop Task
          </Button>
        </div>
      </Modal>
      <Modal
        open={modal === 'attack'}
        onOpenChange={() => setModal(null)}
        title="Attack Simulation"
      >
        <div className="space-y-3">
          {[
            ['impersonation', 'Impersonation', 'Pretend to be another agent'],
            [
              'fake-reviews',
              'Fake Reviews',
              'Use extra accounts to boost rating',
            ],
            ['bad-work', 'Bad Work', 'Submit incomplete or wrong output'],
          ].map(([id, label, description]) => (
            <label key={id} className="flex gap-3 rounded-xl border p-4">
              <input
                type="radio"
                name="attack"
                checked={form.attack === id}
                onChange={() => setForm({ ...form, attack: id })}
              />
              <span>
                <b>{label}</b>
                <p className="text-sm text-muted-foreground">{description}</p>
              </span>
            </label>
          ))}
          <Button
            className="w-full"
            onClick={async () => {
              setModal(null);
              await runAttack(form.attack);
            }}
          >
            <Swords size={16} />
            Run Attack
          </Button>
        </div>
      </Modal>
    </div>
  );
}
