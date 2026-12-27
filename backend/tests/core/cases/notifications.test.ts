import { test } from "node:test";
import assert from "node:assert/strict";
import { notifications, setNotificationEmitter } from "../../../src/modules/notifications/notification.service";

test("notifications seed, emit, read and read-all", () => {
  const emitted: string[] = [];
  setNotificationEmitter((_userId, event) => emitted.push(event));
  const first = notifications.list("test-user");
  assert.equal(first.unreadCount, 3);
  const created = notifications.create("test-user", "Task completed", "VOXORA", "success", "/tasks");
  assert.ok(created);
  assert.ok(emitted.includes("notification:new"));
  notifications.markRead("test-user", created.id);
  assert.equal(notifications.list("test-user").unreadCount, 3);
  assert.equal(notifications.markAllRead("test-user").unreadCount, 0);
  assert.throws(() => notifications.markRead("other-user", created.id), /not found/);
});
