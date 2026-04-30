import { getDb } from '../db';
import { auditLogs, InsertAuditLog } from '../../drizzle/schema';

export class AuditLogger {
  static async log(data: Omit<InsertAuditLog, 'createdAt'>) {
    const db = await getDb();
    if (!db) {
      console.warn('[AuditLogger] Database not available');
      return;
    }

    try {
      await db.insert(auditLogs).values({
        ...data,
        createdAt: new Date(),
      });
    } catch (error) {
      console.error('[AuditLogger] Failed to log audit:', error);
    }
  }

  static async logCreate(userId: number, username: string, storeId: string | undefined, entityType: string, entityId: string, changes: any) {
    await this.log({
      userId,
      username,
      storeId,
      action: 'create',
      entityType,
      entityId,
      changes,
    });
  }

  static async logUpdate(userId: number, username: string, storeId: string | undefined, entityType: string, entityId: string, changes: any) {
    await this.log({
      userId,
      username,
      storeId,
      action: 'update',
      entityType,
      entityId,
      changes,
    });
  }

  static async logDelete(userId: number, username: string, storeId: string | undefined, entityType: string, entityId: string) {
    await this.log({
      userId,
      username,
      storeId,
      action: 'delete',
      entityType,
      entityId,
      changes: { deleted: true },
    });
  }

  static async logApprove(userId: number, username: string, storeId: string | undefined, entityType: string, entityId: string) {
    await this.log({
      userId,
      username,
      storeId,
      action: 'approve',
      entityType,
      entityId,
      changes: { status: 'approved' },
    });
  }

  static async logReject(userId: number, username: string, storeId: string | undefined, entityType: string, entityId: string, reason?: string) {
    await this.log({
      userId,
      username,
      storeId,
      action: 'reject',
      entityType,
      entityId,
      changes: { status: 'rejected', reason },
    });
  }
}

export default AuditLogger;
