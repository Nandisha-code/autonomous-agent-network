import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { engine } from "../core/engine";
import { setNotificationEmitter } from "../modules/notifications/notification.service";

function userIdFromToken(token?: string): string | null {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET || "dev-access-secret") as { sub?: string };
    if (payload.sub) return payload.sub;
  } catch { /* demo session below */ }
  try { return engine.user(`Bearer ${token}`).id; } catch { return null; }
}

export function initializeSocket(httpServer: HttpServer) {
  const io = new Server(httpServer, { cors: { origin: process.env.CLIENT_URL || true, credentials: true } });
  setNotificationEmitter((userId, event, payload) => io.to(`user:${userId}`).emit(event, payload));
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers.authorization?.replace("Bearer ", "");
    const userId = userIdFromToken(token);
    if (!userId) return next(new Error("Invalid socket token"));
    socket.data.userId = userId;
    next();
  });
  io.on("connection", (socket) => {
    socket.join(`user:${socket.data.userId}`);
    socket.emit("notification:connected", { userId: socket.data.userId });
    socket.on("task:join", (taskId: string) => socket.join(`task:${taskId}`));
    socket.on("task:leave", (taskId: string) => socket.leave(`task:${taskId}`));
    socket.on("agent:join", (agentId: string) => socket.join(`agent:${agentId}`));
    socket.on("communication:message", (message: unknown) => {
      const data = message as { taskId?: string; recipientAgentId?: string };
      if (data.taskId) io.to(`task:${data.taskId}`).emit("communication:message", message);
      if (data.recipientAgentId) io.to(`agent:${data.recipientAgentId}`).emit("communication:message", message);
    });
  });
  return io;
}
