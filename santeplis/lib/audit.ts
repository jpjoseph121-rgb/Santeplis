import { v4 as uuid } from "uuid";
import { readDb, writeDb } from "./store";

export async function logAudit(userId: string, userName: string, action: string, targetType: string, targetId: string) {
  const db = await readDb();
  db.auditLogs.unshift({
    id: uuid(),
    userId,
    userName,
    action,
    targetType,
    targetId,
    createdAt: new Date().toISOString(),
  });
  // Keep the log from growing unbounded in the demo.
  db.auditLogs = db.auditLogs.slice(0, 500);
  await writeDb(db);
}
