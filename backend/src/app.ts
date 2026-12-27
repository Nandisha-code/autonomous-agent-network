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

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "AgentTrust API is running",
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/agents", agentRoutes);
app.use("/api/v1/agents", identityRoutes);
app.use("/api/v1/tasks", taskRoutes);
app.use("/api/v1/discovery", discoveryRoutes);
app.use(errorMiddleware);

export default app;
