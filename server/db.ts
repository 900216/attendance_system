import { auditLogs } from "../drizzle/schema";
import { desc, and } from "drizzle-orm";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, employees, schedules, leaveRecords, insuranceRecords, attendanceRecords, salaries, localAccounts, announcements, Announcement, InsertAnnouncement } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ===== 員工相關查詢 =====
export async function getEmployeesList() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(employees);
}

export async function getEmployeeById(id: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(employees).where(eq(employees.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createEmployeeRecord(data: any) {
  const db = await getDb();
  if (!db) return null;
  await db.insert(employees).values(data);
  return data;
}

export async function updateEmployeeRecord(id: string, data: any) {
  const db = await getDb();
  if (!db) return null;
  await db.update(employees).set(data).where(eq(employees.id, id));
  return data;
}

// ===== 排班相關查詢 =====
export async function getSchedulesList(storeId?: string) {
  const db = await getDb();
  if (!db) return [];
  if (storeId) {
    return db.select().from(schedules).where(eq(schedules.storeId, storeId));
  }
  return db.select().from(schedules);
}

export async function createScheduleRecord(data: any) {
  const db = await getDb();
  if (!db) return null;
  await db.insert(schedules).values(data);
  return data;
}

export async function updateScheduleRecord(id: string, data: any) {
  const db = await getDb();
  if (!db) return null;
  await db.update(schedules).set(data).where(eq(schedules.id, id));
  return data;
}

export async function deleteScheduleRecord(id: string) {
  const db = await getDb();
  if (!db) return null;
  await db.delete(schedules).where(eq(schedules.id, id));
  return true;
}

// ===== 休假記錄相關查詢 =====
export async function getLeaveRecordsList(storeId?: string) {
  const db = await getDb();
  if (!db) return [];
  if (storeId) {
    return db.select().from(leaveRecords).where(eq(leaveRecords.storeId, storeId));
  }
  return db.select().from(leaveRecords);
}

export async function createLeaveRecordEntry(data: any) {
  const db = await getDb();
  if (!db) return null;
  await db.insert(leaveRecords).values(data);
  return data;
}

export async function updateLeaveRecord(id: string, data: any) {
  const db = await getDb();
  if (!db) return null;
  await db.update(leaveRecords).set(data).where(eq(leaveRecords.id, id));
  return data;
}

export async function deleteLeaveRecord(id: string) {
  const db = await getDb();
  if (!db) return null;
  await db.delete(leaveRecords).where(eq(leaveRecords.id, id));
  return true;
}

// ===== 加退保相關查詢 =====
export async function getInsuranceRecordsList(storeId?: string) {
  const db = await getDb();
  if (!db) return [];
  if (storeId) {
    return db.select().from(insuranceRecords).where(eq(insuranceRecords.storeId, storeId));
  }
  return db.select().from(insuranceRecords);
}

export async function createInsuranceRecordEntry(data: any) {
  const db = await getDb();
  if (!db) return null;
  await db.insert(insuranceRecords).values(data);
  return data;
}

export async function updateInsuranceRecord(id: string, data: any) {
  const db = await getDb();
  if (!db) return null;
  await db.update(insuranceRecords).set(data).where(eq(insuranceRecords.id, id));
  return data;
}

export async function deleteInsuranceRecord(id: string) {
  const db = await getDb();
  if (!db) return null;
  await db.update(insuranceRecords).set({ status: '已刪除' }).where(eq(insuranceRecords.id, id));
  return true;
}

// ===== 出勤記錄相關查詢 =====
export async function getAttendanceRecordsList() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(attendanceRecords);
}

export async function createAttendanceRecordEntry(data: any) {
  const db = await getDb();
  if (!db) return null;
  await db.insert(attendanceRecords).values(data);
  return data;
}

// ===== 薪資相關查詢 =====
export async function getSalariesList() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(salaries);
}

export async function createSalaryRecord(data: any) {
  const db = await getDb();
  if (!db) return null;
  await db.insert(salaries).values(data);
  return data;
}


// ===== 本地帳號相關查詢 =====
export async function getLocalAccountByUsername(username: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(localAccounts).where(eq(localAccounts.username, username)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getLocalAccountsList() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(localAccounts);
}

// ===== 審計日誌相關查詢 =====
export async function getAuditLogsList(storeId?: string, limit: number = 100): Promise<any[]> {
  const db = await getDb();
  if (!db) return [];
  let query: any = db.select().from(auditLogs);
  if (storeId) {
    query = query.where(eq(auditLogs.storeId, storeId));
  }
  return query.orderBy(desc(auditLogs.createdAt)).limit(limit);
}

export async function getAuditLogsForEntity(entityType: string, entityId: string): Promise<any[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(auditLogs)
    .where(and(eq(auditLogs.entityType, entityType), eq(auditLogs.entityId, entityId)))
    .orderBy(desc(auditLogs.createdAt));
}


// ===== 公告管理函數 =====
export async function getAnnouncementsList(storeId?: string): Promise<Announcement[]> {
  const db = await getDb();
  if (!db) return [];
  
  const today = new Date().toISOString().split('T')[0];
  const { lte, gte, or, isNull, sql } = await import('drizzle-orm');
  
  // 篩選條件：活躍、已發布、未過期
  const conditions = [
    eq(announcements.isActive, true),
    sql`DATE(${announcements.publishedAt}) <= ${today}`,
    or(
      sql`DATE(${announcements.expiresAt}) >= ${today}`,
      isNull(announcements.expiresAt)
    ),
  ];
  
  let query: any = db.select().from(announcements).where(and(...conditions));
  
  if (storeId) {
    // 顯示該分店的公告或全店公告
    const { or: orOp } = await import('drizzle-orm');
    query = query.where(
      orOp(
        eq(announcements.storeId, storeId),
        isNull(announcements.storeId)
      )
    );
  }
  
  return query.orderBy(desc(announcements.publishedAt));
}

export async function createAnnouncement(data: Omit<InsertAnnouncement, 'id'>): Promise<Announcement> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const id = `announcement_${Date.now()}`;
  await db.insert(announcements).values({
    ...data,
    id,
  });
  
  const result = await db.select().from(announcements).where(eq(announcements.id, id));
  return result[0];
}

export async function updateAnnouncement(id: string, data: Partial<InsertAnnouncement>): Promise<Announcement> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(announcements).set(data).where(eq(announcements.id, id));
  
  const result = await db.select().from(announcements).where(eq(announcements.id, id));
  return result[0];
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(announcements).where(eq(announcements.id, id));
}

export async function getAnnouncementById(id: string): Promise<Announcement | null> {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(announcements).where(eq(announcements.id, id));
  return result[0] || null;
}
