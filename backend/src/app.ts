import express from "express";
import cors from "cors";
import helmet from "helmet";
import authRoutes from "./modules/auth/auth.routes";
import userRoutes from "./modules/users/user.routes";
import agentRoutes from "./modules/agents/agent.routes";
import identityRoutes from "./modules/identity/identity.routes";
import { errorMiddleware } from "./middleware/error.middleware";
import taskRoutes from "./modules/tasks/task.routes";
import discoveryRoutes from "./modules/discovery/discovery.routes";
import assignmentRoutes from "./modules/assignments/assignment.routes";
import orchestrationRoutes from "./modules/orchestration/orchestration.routes";
import runtimeRoutes from "./modules/agent-runtime/runtime.routes";
import communicationRoutes from "./modules/communication/communication.routes";
import verificationRoutes from "./modules/verification/verification.routes";
import reviewRoutes from "./modules/reviews/review.routes";
import reputationRoutes from "./modules/reputation/reputation.routes";
import securityRoutes from "./modules/security/security.routes";
import monitoringRoutes from "./modules/monitoring/monitoring.routes";
import auditRoutes from "./modules/monitoring/audit.routes";
import dashboardRoutes from "./modules/dashboard/dashboard.routes";
import notificationRoutes from "./modules/notifications/notification.routes";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "AgentTrust API is running",
    mode: "database",
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/agents", agentRoutes);
app.use("/api/v1/agents", identityRoutes);
app.use("/api/v1/tasks", taskRoutes);
app.use("/api/v1/discovery", discoveryRoutes);
app.use("/api/v1", assignmentRoutes);
app.use("/api/v1/orchestration", orchestrationRoutes);
app.use("/api/v1/runtime", monitoringRoutes);
app.use("/api/v1/runtime", runtimeRoutes);
app.use("/api/v1/communications", communicationRoutes);
app.use("/api/v1/verification", verificationRoutes);
app.use("/api/v1/reviews", reviewRoutes);
app.use("/api/v1/reputation", reputationRoutes);
app.use("/api/v1/security", securityRoutes);
app.use("/api/v1/monitoring", monitoringRoutes);
app.use("/api/v1/audit-logs", auditRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    error: { code: "NOT_FOUND", message: "Route not found" },
  });
});
app.use(errorMiddleware);

export default app;
