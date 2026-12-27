import { createServer, type Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";

export function initializeSocket(httpServer: HttpServer) {
  const io = new Server(httpServer, { cors: { origin: "*" } });
  io.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers.authorization?.replace("Bearer ", "");
      if (token)
        socket.data.user = jwt.verify(
          token,
          process.env.JWT_ACCESS_SECRET || "dev-access-secret",
        );
      next();
    } catch {
      next(new Error("Invalid socket token"));
    }
  });
  io.on("connection", (socket) => {
    socket.on("task:join", (taskId: string) => socket.join(`task:${taskId}`));
    socket.on("task:leave", (taskId: string) => socket.leave(`task:${taskId}`));
    socket.on("agent:join", (agentId: string) =>
      socket.join(`agent:${agentId}`),
    );
    socket.on("communication:message", (message: unknown) => {
      const data = message as { taskId?: string; recipientAgentId?: string };
      if (data.taskId)
        io.to(`task:${data.taskId}`).emit("communication:message", message);
      if (data.recipientAgentId)
        io.to(`agent:${data.recipientAgentId}`).emit(
          "communication:message",
          message,
        );
    });
  });
  return io;
}
