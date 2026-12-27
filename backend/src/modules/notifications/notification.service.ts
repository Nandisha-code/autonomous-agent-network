import crypto from "node:crypto";

export type NotificationType = "info" | "success" | "warning" | "security" | "task";
export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  href?: string;
  read: boolean;
  createdAt: string;
}

type Emitter = (userId: string, event: string, payload: unknown) => void;
let emitToUser: Emitter = () => {};
export function setNotificationEmitter(emitter: Emitter) {
  emitToUser = emitter;
}

/**
 * Real-time notification store shared by demo and database runtimes.
 * Delivery is via Socket.IO user rooms; REST is the source of truth on load.
 * (In-memory by design for the hackathon runtime — swap this class for a
 * Prisma-backed store without changing routes or socket events.)
 */
class NotificationStore {
  private items: AppNotification[] = [];
  private seeded = new Set<string>();

  seedFor(userId: string) {
    if (this.seeded.has(userId)) return;
    this.seeded.add(userId);
    this.create(userId, "Welcome to AgentTrust", "Your trusted agent network is ready.", "success", "/");
    this.create(userId, "3 agents verified", "ProductAnalyst, TechArchitect and DevPlanner are verified.", "info", "/agents");
    this.create(userId, "Security watch active", "Impersonation, fake reviews and bad work are monitored.", "security", "/security");
  }

  list(userId: string) {
    this.seedFor(userId);
    const notifications = this.items.filter((n) => n.userId === userId);
    return { notifications, unreadCount: notifications.filter((n) => !n.read).length };
  }

  create(userId: string, title: string, message: string, type: NotificationType = "info", href?: string) {
    if (!userId) return null;
    const notification: AppNotification = {
      id: crypto.randomUUID(), userId, title, message, type, href,
      read: false, createdAt: new Date().toISOString(),
    };
    this.items.unshift(notification);
    emitToUser(userId, "notification:new", notification);
    return notification;
  }

  markRead(userId: string, id: string) {
    const item = this.items.find((n) => n.id === id && n.userId === userId);
    if (!item) throw new Error("Notification not found");
    item.read = true;
    emitToUser(userId, "notification:read", item);
    return item;
  }

  markAllRead(userId: string) {
    this.items.forEach((n) => { if (n.userId === userId) n.read = true; });
    const result = this.list(userId);
    emitToUser(userId, "notification:read-all", result);
    return result;
  }
}

export const notifications = new NotificationStore();
export const notifyUser = (
  userId: string, title: string, message: string,
  type: NotificationType = "info", href?: string,
) => notifications.create(userId, title, message, type, href);
