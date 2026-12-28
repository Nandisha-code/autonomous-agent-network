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
 * Notifications are persisted in PostgreSQL whenever the database
 * runtime is active (AGENTTRUST_RUNTIME_MODE=database, set by server.ts
 * after the runtime decision), so they survive redeploys and re-login.
 * The in-memory store is only for the local demo engine.
 * Delivery is via Socket.IO user rooms; REST is the source of truth.
 */
const useDb = () => process.env.AGENTTRUST_RUNTIME_MODE === "database";

async function db() {
  // Indirect specifier: the generated Prisma client may not exist in
  // demo-only checkouts, and this module is also used by the demo engine.
  const specifier = "../../config/database";
  const { prisma } = await import(specifier);
  return prisma;
}

const present = (n: any): AppNotification => ({
  id: n.id,
  userId: n.userId,
  title: n.title,
  message: n.message,
  type: n.type,
  href: n.href ?? undefined,
  read: n.read,
  createdAt: new Date(n.createdAt).toISOString(),
});

class NotificationStore {
  private items: AppNotification[] = [];
  private seeded = new Set<string>();

  private welcome(userId: string) {
    return [
      ["Welcome to AgentTrust", "Your trusted agent network is ready.", "success", "/"],
      ["3 agents verified", "ProductAnalyst, TechArchitect and DevPlanner are verified.", "info", "/agents"],
      ["Security watch active", "Impersonation, fake reviews and bad work are monitored.", "security", "/security"],
    ] as const;
  }

  async seedFor(userId: string) {
    if (this.seeded.has(userId)) return;
    this.seeded.add(userId);
    if (useDb()) {
      const prisma = await db();
      const existing = await prisma.notification.count({ where: { userId } });
      if (existing > 0) return;
      await prisma.notification.createMany({
        data: this.welcome(userId).map(([title, message, type, href]) => ({
          userId, title, message, type, href,
        })),
      });
      return;
    }
    for (const [title, message, type, href] of this.welcome(userId)) {
      this.createMemory(userId, title, message, type as NotificationType, href);
    }
  }

  private createMemory(userId: string, title: string, message: string, type: NotificationType = "info", href?: string) {
    const notification: AppNotification = {
      id: crypto.randomUUID(), userId, title, message, type, href,
      read: false, createdAt: new Date().toISOString(),
    };
    this.items.unshift(notification);
    emitToUser(userId, "notification:new", notification);
    return notification;
  }

  async list(userId: string) {
    await this.seedFor(userId);
    if (useDb()) {
      const prisma = await db();
      const rows = await prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      const notifications = rows.map(present);
      // Badge count is the true unread total, not the unread subset of
      // the latest-100 page (that undercounted and mismatched the list).
      const unreadCount = await prisma.notification.count({ where: { userId, read: false } });
      return { notifications, unreadCount };
    }
    const notifications = this.items.filter((n) => n.userId === userId);
    return { notifications, unreadCount: notifications.filter((n) => !n.read).length };
  }

  async create(userId: string, title: string, message: string, type: NotificationType = "info", href?: string) {
    if (!userId) return null;
    // Demo-engine owners ("demo-owner", "attacker-owner", ...) are not
    // real users; only persist for UUID user ids in database mode.
    if (useDb() && /^[0-9a-f-]{36}$/i.test(userId)) {
      const prisma = await db();
      const row = await prisma.notification.create({
        data: { userId, title, message, type, href },
      });
      const notification = present(row);
      emitToUser(userId, "notification:new", notification);
      return notification;
    }
    if (useDb()) return null;
    return this.createMemory(userId, title, message, type, href);
  }

  async markRead(userId: string, id: string) {
    if (useDb()) {
      const prisma = await db();
      const row = await prisma.notification.findFirst({ where: { id, userId } });
      if (!row) throw new Error("Notification not found");
      const updated = present(
        await prisma.notification.update({ where: { id }, data: { read: true } }),
      );
      emitToUser(userId, "notification:read", updated);
      return updated;
    }
    const item = this.items.find((n) => n.id === id && n.userId === userId);
    if (!item) throw new Error("Notification not found");
    item.read = true;
    emitToUser(userId, "notification:read", item);
    return item;
  }

  async markAllRead(userId: string) {
    if (useDb()) {
      const prisma = await db();
      await prisma.notification.updateMany({
        where: { userId, read: false },
        data: { read: true },
      });
    } else {
      this.items.forEach((n) => { if (n.userId === userId) n.read = true; });
    }
    const result = await this.list(userId);
    emitToUser(userId, "notification:read-all", result);
    return result;
  }
}

export const notifications = new NotificationStore();
export const notifyUser = (
  userId: string, title: string, message: string,
  type: NotificationType = "info", href?: string,
) => {
  // Fire-and-forget for synchronous callers (demo engine, attacks);
  // failures are logged, never thrown into the main flow.
  notifications.create(userId, title, message, type, href).catch((error) => {
    console.error(`[notifications] create failed: ${error.message}`);
  });
};
