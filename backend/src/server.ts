import "dotenv/config";
import { createServer } from "node:http";
import { coreApp } from "./core/routes";
import { decideRuntime } from "./config/runtime";

const PORT = Number(process.env.PORT || 5000);

function listen(server: ReturnType<typeof createServer>, label: string) {
  server.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      console.error(
        `Port ${PORT} is already in use — another backend is probably running. ` +
          `Stop it first (Windows: netstat -ano | findstr :${PORT}, then taskkill /PID <pid> /F) ` +
          `or start with a different PORT.`,
      );
      process.exit(1);
    }
    throw error;
  });
  server.listen(PORT, () => console.log(`AgentTrust API (${label}) on ${PORT}`));
}

async function start() {
  const decision = await decideRuntime();
  process.env.AGENTTRUST_RUNTIME_MODE = decision.mode;
  process.env.AGENTTRUST_RUNTIME_REASON = decision.reason;
  console.log(`[runtime] mode=${decision.mode} — ${decision.reason}`);

  if (decision.mode === "database") {
    try {
      const [{ default: app }, { prisma }, { initializeSocket }] =
        await Promise.all([
          import("./app"),
          import("./config/database"),
          import("./sockets/socket.server"),
        ]);
      await prisma.$connect();
      const server = createServer(app);
      initializeSocket(server);
      listen(server, "PostgreSQL");
      return;
    } catch (error) {
      if (
        process.env.DATABASE_URL ||
        process.env.NODE_ENV === "production" ||
        process.env.RENDER === "true"
      ) {
        throw error;
      }
      console.warn(
        `[runtime] PostgreSQL app failed to start (${error instanceof Error ? error.message : error}); ` +
          `falling back to seeded demo engine. Run \`npm run db:setup\` in backend/ to fix database mode.`,
      );
      process.env.AGENTTRUST_RUNTIME_MODE = "demo";
      process.env.AGENTTRUST_RUNTIME_REASON =
        "PostgreSQL app failed to start; demo fallback";
    }
  }
  const { initializeSocket } = await import("./sockets/socket.server");
  const server = createServer(coreApp);
  initializeSocket(server);
  listen(server, "demo fallback, seeded");
}

start().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
