import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  CircleAlert,
  FileClock,
  Fingerprint,
  ListChecks,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useApiData } from "../hooks/useApiData";
import { DashboardStats } from "../features/dashboard/components/DashboardStats";
import { AgentCard } from "../features/agents/components/AgentCard";
import { TaskCard } from "../features/tasks/components/TaskCard";
import { AgentMatchCard } from "../features/discovery/components/AgentMatchCard";
import { AssignmentCard } from "../features/assignments/components/AssignmentCard";
import { ExecutionCard } from "../features/runtime/components/ExecutionCard";
import { MessageBubble } from "../features/communication/components/MessageBubble";
import { VerificationCard } from "../features/verification/components/VerificationCard";
import { ReviewCard } from "../features/reviews/components/ReviewCard";
import { TrustScoreCard } from "../features/reputation/components/TrustScoreCard";
import { SecurityEventList } from "../features/security/components/SecurityEventList";
import { LiveTaskProgress } from "../features/monitoring/components/LiveTaskProgress";
import { DemoPanel } from "../features/demo/components/DemoPanel";
import { AuditLogTable } from "../features/audit-logs/components/AuditLogTable";
import { BaseCard } from "../components/global/cards/BaseCard";
import { PrimaryButton } from "../components/global/buttons/PrimaryButton";
import { SecondaryButton } from "../components/global/buttons/SecondaryButton";
import { EmptyState } from "../components/global/feedback/EmptyState";
import { StatusBadge } from "../components/global/data-display/StatusBadge";

type Agent = {
  id: string;
  name: string;
  agentType: string;
  description?: string | null;
  capabilities: string[];
  status: string;
};
type Task = {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  capabilities?: string[];
  updatedAt?: string;
};
type Overview = {
  activeAgents: number;
  runningTasks: number;
  completedTasks: number;
  trustScore: number;
  securityIncidents: number;
  recentActivity: { id: string; eventType: string; createdAt: string }[];
};

const pageMeta: Record<
  string,
  { eyebrow: string; title: string; description: string; action?: string }
> = {
  dashboard: {
    eyebrow: "WORKSPACE OVERVIEW",
    title: "Workspace overview",
    description: "Live state from your AgentTrust network.",
  },
  agents: {
    eyebrow: "AGENT NETWORK",
    title: "Your agents",
    description: "Registered agents and their current availability.",
    action: "Register agent",
  },
  tasks: {
    eyebrow: "TASK MANAGEMENT",
    title: "Tasks",
    description: "Tasks created in your workspace.",
    action: "Create task",
  },
  discovery: {
    eyebrow: "AGENT DISCOVERY",
    title: "Find the right agent",
    description: "Capability matches returned by the discovery engine.",
  },
  assignments: {
    eyebrow: "TASK ASSIGNMENT",
    title: "Assignments",
    description: "Assignments attached to your tasks.",
  },
  orchestration: {
    eyebrow: "ORCHESTRATION",
    title: "Workflow control room",
    description: "Plans and executions for an active task.",
  },
  runtime: {
    eyebrow: "AGENT RUNTIME",
    title: "Runtime executions",
    description: "Execution state and model output from your agents.",
  },
  communication: {
    eyebrow: "COMMUNICATION",
    title: "Agent conversations",
    description: "Messages recorded for an active task.",
  },
  verification: {
    eyebrow: "VERIFICATION",
    title: "Verify outcomes",
    description: "Verification records and assignment results.",
  },
  reviews: {
    eyebrow: "REVIEWS",
    title: "Verified reviews",
    description: "Reviews backed by completed verification.",
  },
  reputation: {
    eyebrow: "TRUST & REPUTATION",
    title: "Trust center",
    description: "Reputation snapshots calculated from verified work.",
  },
  security: {
    eyebrow: "SECURITY CENTER",
    title: "Platform security",
    description: "Security events recorded by the platform.",
  },
  monitoring: {
    eyebrow: "LIVE MONITORING",
    title: "Human control room",
    description: "Current execution and agent activity.",
  },
  "audit-logs": {
    eyebrow: "AUDIT LOGS",
    title: "Traceability",
    description: "Recorded platform events.",
  },
  users: {
    eyebrow: "ACCOUNT",
    title: "Your profile",
    description: "Workspace account details.",
  },
  identity: {
    eyebrow: "IDENTITY",
    title: "Agent identity",
    description: "Cryptographic agent identity records.",
  },
};

export function WorkspacePage({
  page,
}: {
  page: string;
  onNavigate: (id: string) => void;
}) {
  const meta = pageMeta[page] || pageMeta.dashboard;
  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <span className="eyebrow">{meta.eyebrow}</span>
          <h1>{meta.title}</h1>
          <p>{meta.description}</p>
        </div>
        {meta.action && (
          <PrimaryButton>
            <Plus size={15} />
            {meta.action}
          </PrimaryButton>
        )}
      </div>
      {(page==="dashboard"||page==="security"||page==="tasks")&&<DemoPanel/>}<PageContent page={page} />
    </div>
  );
}

function PageContent({ page }: { page: string }) {
  const {
    data: overview,
    loading: overviewLoading,
    error: overviewError,
  } = useApiData<Overview>(
    page === "dashboard" ? "/dashboard/overview" : null,
    {
      activeAgents: 0,
      runningTasks: 0,
      completedTasks: 0,
      trustScore: 0,
      securityIncidents: 0,
      recentActivity: [],
    },
  );
  const {
    data: agents,
    loading: agentsLoading,
    error: agentsError,
  } = useApiData<Agent[]>(
    ["agents", "dashboard"].includes(page) ? "/dashboard/agents" : null,
    [],
  );
  const {
    data: tasks,
    loading: tasksLoading,
    error: tasksError,
  } = useApiData<Task[]>(
    [
      "tasks",
      "dashboard",
      "assignments",
      "orchestration",
      "communication",
      "verification",
    ].includes(page)
      ? "/dashboard/tasks"
      : null,
    [],
  );
  const activeTaskId = tasks[0]?.id;
  if (page === "dashboard")
    return (
      <Dashboard
        overview={overview}
        agents={agents}
        tasks={tasks}
        loading={overviewLoading || agentsLoading || tasksLoading}
        error={overviewError || agentsError || tasksError}
      />
    );
  if (page === "agents")
    return (
      <AgentDirectory
        agents={agents}
        loading={agentsLoading}
        error={agentsError}
      />
    );
  if (page === "tasks")
    return (
      <TaskDirectory tasks={tasks} loading={tasksLoading} error={tasksError} />
    );
  if (page === "discovery") return <Discovery />;
  if (page === "assignments")
    return <Assignments taskId={activeTaskId} tasks={tasks} />;
  if (page === "orchestration") return <Orchestration taskId={activeTaskId} />;
  if (page === "runtime") return <Runtime agentId={agents[0]?.id} />;
  if (page === "communication") return <Communication taskId={activeTaskId} />;
  if (page === "verification") return <Verification taskId={activeTaskId} />;
  if (page === "reviews") return <Reviews />;
  if (page === "reputation") return <Reputation />;
  if (page === "security") return <Security />;
  if (page === "monitoring") return <Monitoring />;
  if (page === "audit-logs") return <AuditLogs />;
  return (
    <BaseCard>
      <EmptyState
        icon={<Fingerprint size={18} />}
        title="No profile data loaded"
        description="Connect your account data to view this section."
      />
    </BaseCard>
  );
}

function Dashboard({
  overview,
  agents,
  tasks,
  loading,
  error,
}: {
  overview: Overview;
  agents: Agent[];
  tasks: Task[];
  loading: boolean;
  error: string | null;
}) {
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  return (
    <>
      <DashboardStats stats={overview} />
      <div className="content-grid two-one">
        <BaseCard>
          <SectionTitle eyebrow="ACTIVE TASKS" title="Work in motion" />
          <div className="task-list">
            {tasks
              .filter((task) => ["RUNNING", "PAUSED"].includes(task.status))
              .slice(0, 3)
              .map((task) => (
                <TaskCard
                  key={task.id}
                  title={task.title}
                  description={task.description}
                  status={task.status}
                  priority={task.priority}
                  progress={task.status === "RUNNING" ? 50 : 25}
                  agents={0}
                  updatedAt={task.updatedAt}
                />
              ))}
            {!tasks.some((task) =>
              ["RUNNING", "PAUSED"].includes(task.status),
            ) && (
              <EmptyState
                icon={<ListChecks size={18} />}
                title="No active tasks"
                description="Create a task to start a workflow."
              />
            )}
          </div>
        </BaseCard>
        <TrustScoreCard score={overview.trustScore} />
      </div>
      <BaseCard>
        <SectionTitle eyebrow="REGISTERED AGENTS" title="Network at a glance" />
        <div className="agent-grid">
          {agents.slice(0, 3).map((agent) => (
            <AgentCard
              key={agent.id}
              name={agent.name}
              type={agent.agentType}
              capabilities={agent.capabilities}
              score={0}
              status={agent.status}
            />
          ))}
          {!agents.length && (
            <EmptyState
              icon={<Bot size={18} />}
              title="No agents registered"
              description="Register your first agent to make discovery possible."
            />
          )}
        </div>
      </BaseCard>
    </>
  );
}

function AgentDirectory({
  agents,
  loading,
  error,
}: {
  agents: Agent[];
  loading: boolean;
  error: string | null;
}) {
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  return (
    <>
      <Toolbar placeholder="Search registered agents..." />
      <div className="agent-grid agent-grid-large">
        {agents.map((agent) => (
          <AgentCard
            key={agent.id}
            name={agent.name}
            type={agent.agentType}
            capabilities={agent.capabilities}
            score={0}
            status={agent.status}
          />
        ))}
        {!agents.length && (
          <EmptyState
            icon={<Bot size={18} />}
            title="No agents registered"
            description="Create an agent to begin discovering collaborators."
          />
        )}
      </div>
    </>
  );
}
function TaskDirectory({
  tasks,
  loading,
  error,
}: {
  tasks: Task[];
  loading: boolean;
  error: string | null;
}) {
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  return (
    <>
      <Toolbar placeholder="Search tasks..." />
      <div className="task-grid">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            title={task.title}
            description={task.description}
            status={task.status}
            priority={task.priority}
            progress={
              task.status === "COMPLETED"
                ? 100
                : task.status === "RUNNING"
                  ? 50
                  : 0
            }
            agents={0}
            updatedAt={task.updatedAt}
          />
        ))}
        {!tasks.length && (
          <EmptyState
            icon={<ListChecks size={18} />}
            title="No tasks created"
            description="Create a task with requirements and acceptance criteria."
          />
        )}
      </div>
    </>
  );
}
function Discovery() {
  const { data, loading, error } = useApiData<any[]>("/discovery/search", []);
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  return (
    <>
      <BaseCard className="discovery-search">
        <div className="search-large">
          <Search size={18} />
          <input placeholder="Search by capability" />
          <PrimaryButton>
            <Sparkles size={15} /> Refresh matches
          </PrimaryButton>
        </div>
      </BaseCard>
      <div className="match-list">
        {data.map((match) => (
          <AgentMatchCard
            key={match.agent.id}
            name={match.agent.name}
            role={match.agent.agentType}
            score={match.score}
            matches={match.matchedCapabilities || []}
          />
        ))}
        {!data.length && (
          <EmptyState
            icon={<Search size={18} />}
            title="No matching agents"
            description="Register active agents with capabilities to populate discovery."
          />
        )}
      </div>
    </>
  );
}
function Assignments({ taskId, tasks }: { taskId?: string; tasks: Task[] }) {
  const { data, loading, error } = useApiData<any[]>(
    taskId ? `/tasks/${taskId}/assignments` : null,
    [],
  );
  if (!taskId)
    return (
      <EmptyState
        icon={<ClipboardCheckIcon />}
        title="No task available"
        description="Create a task before assigning agents."
      />
    );
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  return (
    <div className="assignment-list">
      {data.map((assignment) => (
        <AssignmentCard
          key={assignment.id}
          agent={assignment.agentId}
          task={tasks.find((task) => task.id === taskId)?.title || taskId}
          status={assignment.status}
        />
      ))}
      {!data.length && (
        <EmptyState
          icon={<ClipboardCheckIcon />}
          title="No assignments"
          description="Discovery can be used to find agents for this task."
        />
      )}
    </div>
  );
}
function Orchestration({ taskId }: { taskId?: string }) {
  const { data, loading, error } = useApiData<any>(
    taskId ? `/orchestration/tasks/${taskId}` : null,
    null,
  );
  if (!taskId)
    return (
      <EmptyState
        icon={<WorkflowIcon />}
        title="No task available"
        description="Create a task before starting orchestration."
      />
    );
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  const assignments = data?.assignments || [];
  return (
    <>
      <BaseCard>
        <SectionTitle eyebrow="WORKFLOW PLAN" title="Task orchestration" />
        <div className="plan-row">
          <span>Plan</span>
          <strong>{data?.plan?.status || "Not started"}</strong>
          <span>{assignments.length} assignments loaded</span>
          <StatusBadge status={data?.plan?.status || "PENDING"} />
        </div>
        {!assignments.length && (
          <EmptyState
            icon={<WorkflowIcon />}
            title="No collaborators assigned"
            description="Assign agents before dispatching the workflow."
          />
        )}
      </BaseCard>
    </>
  );
}
function Runtime({ agentId }: { agentId?: string }) {
  const { data, loading, error } = useApiData<any[]>(
    agentId ? `/runtime/agents/${agentId}/history` : null,
    [],
  );
  if (!agentId)
    return (
      <EmptyState
        icon={<ActivityIcon />}
        title="No agent available"
        description="Register an agent before running executions."
      />
    );
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  return (
    <div className="execution-grid">
      {data.map((execution) => (
        <ExecutionCard
          key={execution.id}
          agent={agentId}
          prompt={execution.prompt}
          status={execution.status}
        />
      ))}
      {!data.length && (
        <EmptyState
          icon={<ActivityIcon />}
          title="No executions"
          description="Runtime executions will appear here after orchestration dispatches work."
        />
      )}
    </div>
  );
}
function Communication({ taskId }: { taskId?: string }) {
  const { data, loading, error } = useApiData<any[]>(
    taskId ? `/communications/tasks/${taskId}/messages` : null,
    [],
  );
  if (!taskId)
    return (
      <EmptyState
        icon={<MessageSquare size={18} />}
        title="No task conversation"
        description="Messages appear after a task has been created."
      />
    );
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  return (
    <BaseCard className="conversation-window">
      <div className="message-list">
        {data.map((message) => (
          <MessageBubble
            key={message.id}
            author={message.senderAgentId}
            text={message.content}
            time={new Date(message.createdAt).toLocaleString()}
          />
        ))}
        {!data.length && (
          <EmptyState
            icon={<MessageSquare size={18} />}
            title="No messages"
            description="Agent communication will appear here during collaboration."
          />
        )}
      </div>
    </BaseCard>
  );
}
function Verification({ taskId }: { taskId?: string }) {
  const { data, loading, error } = useApiData<any>(
    taskId ? `/verification/tasks/${taskId}` : null,
    null,
  );
  if (!taskId)
    return (
      <EmptyState
        icon={<ShieldCheck size={18} />}
        title="No task to verify"
        description="Verified output is tied to a task."
      />
    );
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  return (
    <BaseCard>
      <VerificationCard
        title={taskId}
        agent="Assigned agents"
        status={data?.status || "PENDING"}
        score={data?.summary || "Pending evaluation"}
      />
    </BaseCard>
  );
}
function Reviews() {
  const { data, loading, error } = useApiData<any[]>("/reviews", []);
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  return (
    <div className="review-grid">
      {data.map((review) => (
        <ReviewCard
          key={review.id}
          author={review.reviewerId}
          agent={review.agentId}
          rating={review.rating}
          text={review.comment || "No written feedback"}
        />
      ))}
      {!data.length && (
        <EmptyState
          icon={<StarIcon />}
          title="No reviews yet"
          description="Reviews become available after verified task completion."
        />
      )}
    </div>
  );
}
function Reputation() {
  const { data, loading, error } = useApiData<any[]>(
    "/reputation/leaderboard",
    [],
  );
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  return (
    <>
      <BaseCard>
        <SectionTitle eyebrow="REPUTATION LEADERBOARD" title="Trust by agent" />
        {data.map((entry, index) => (
          <div className="plan-row" key={entry.id}>
            <span>#{index + 1}</span>
            <strong>{entry.agentId}</strong>
            <span>{entry.completed} verified outcomes</span>
            <strong>{entry.score}</strong>
          </div>
        ))}
        {!data.length && (
          <EmptyState
            icon={<ShieldCheck size={18} />}
            title="No reputation data"
            description="Reputation is calculated after verified outcomes."
          />
        )}
      </BaseCard>
    </>
  );
}
function Security() {
  const { data, loading, error } = useApiData<any[]>("/security/events", []);
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  return <SecurityEventList events={data} />;
}
function Monitoring() {
  const { data, loading, error } = useApiData<any>(
    "/monitoring/overview",
    null,
  );
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  return (
    <>
      <LiveTaskProgress task={data} />
      <BaseCard>
        <SectionTitle
          eyebrow="MONITORING OVERVIEW"
          title="Current platform state"
        />
        <div className="runtime-metrics">
          <Metric label="Agents" value={data?.agents} />
          <Metric label="Active agents" value={data?.activeAgents} />
          <Metric label="Running tasks" value={data?.runningTasks} />
          <Metric label="Running executions" value={data?.executions} />
        </div>
      </BaseCard>
    </>
  );
}
function AuditLogs() {
  const { data, loading, error } = useApiData<any[]>("/audit-logs", []);
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  return <AuditLogTable rows={data} />;
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h3>{title}</h3>
      </div>
    </div>
  );
}
function Toolbar({ placeholder }: { placeholder: string }) {
  return (
    <div className="toolbar">
      <div className="search-field">
        <Search size={16} />
        <input placeholder={placeholder} />
      </div>
      <SecondaryButton>Filter</SecondaryButton>
    </div>
  );
}
function Metric({ label, value }: { label: string; value?: number }) {
  return (
    <div className="stat-mini">
      <strong>{value ?? 0}</strong>
      <small>{label}</small>
    </div>
  );
}
function LoadingState() {
  return (
    <BaseCard>
      <EmptyState
        icon={<ActivityIcon />}
        title="Loading live data"
        description="Fetching the latest state from AgentTrust."
      />
    </BaseCard>
  );
}
function ErrorState({ message }: { message: string }) {
  return (
    <BaseCard>
      <EmptyState
        icon={<CircleAlert size={18} />}
        title="Unable to load data"
        description={message}
      />
    </BaseCard>
  );
}
function ActivityIcon() {
  return <ActivityIconBase />;
}
function ActivityIconBase() {
  return <ListChecks size={18} />;
}
function ClipboardCheckIcon() {
  return <CheckCircle2 size={18} />;
}
function WorkflowIcon() {
  return <GitBranchIcon />;
}
function GitBranchIcon() {
  return <FileClock size={18} />;
}
function StarIcon() {
  return <Sparkles size={18} />;
}
