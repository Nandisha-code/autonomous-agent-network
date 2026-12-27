import "dotenv/config";
import { createServer } from "node:http";
import app from "./app";
import { prisma } from "./config/database";
import { initializeSocket } from "./sockets/socket.server";

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await prisma.$connect();

    console.log("Database connected successfully!");

    const httpServer = createServer(app);
    initializeSocket(httpServer);
    httpServer.listen(PORT, () => {
      console.log(`AgentTrust server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();
