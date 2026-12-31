import { db } from "../db.js";

export const audit = (action: string, userId?: string, detail?: string) =>
  db.auditLog.create({ data: { action, userId, detail } });
