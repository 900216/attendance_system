import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, adminProcedure } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { COOKIE_NAME } from "@shared/const";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getLocalSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  insurance: router({
    list: adminProcedure.query(async () => {
      return db.getInsuranceRecordsList();
    }),
    create: adminProcedure.input(z.object({
      employeeId: z.string(),
      type: z.enum(['加保', '退保']),
      effectiveDate: z.string(),
      insuranceAmount: z.number().optional(),
      position: z.string().optional(),
      documents: z.any().optional(),
      personalInfo: z.any().optional(),
    })).mutation(async ({ input }) => {
      const id = `ins_${Date.now()}`;
      return db.createInsuranceRecordEntry({
        id,
        ...input,
        status: '待人資確認',
      });
    }),
    update: adminProcedure.input(z.object({
      id: z.string(),
      type: z.enum(['加保', '退保']).optional(),
      effectiveDate: z.string().optional(),
      insuranceAmount: z.number().optional(),
      position: z.string().optional(),
      status: z.enum(['待人資確認', '人資已審核', '已刪除']).optional(),
      documents: z.any().optional(),
      personalInfo: z.any().optional(),
    })).mutation(async ({ input }) => {
      const { id, ...data } = input;
      return db.updateInsuranceRecord(id, data);
    }),
    delete: adminProcedure.input(z.object({
      id: z.string(),
    })).mutation(async ({ input }) => {
      return db.deleteInsuranceRecord(input.id);
    }),
  }),

  leave: router({
    list: adminProcedure.query(async () => {
      return db.getLeaveRecordsList();
    }),
    create: adminProcedure.input(z.object({
      employeeId: z.string(),
      leaveType: z.enum(['特代休', '病假', '事假', '公出', '喪假', '生理假']),
      startDate: z.string(),
      endDate: z.string().optional(),
      hours: z.number().optional(),
      reason: z.string().optional(),
    })).mutation(async ({ input }) => {
      const id = `leave_${Date.now()}`;
      return db.createLeaveRecordEntry({
        id,
        ...input,
        status: '待核准',
      });
    }),
    update: adminProcedure.input(z.object({
      id: z.string(),
      status: z.enum(['待核准', '已核准', '已駁回']).optional(),
      leaveType: z.enum(['特代休', '病假', '事假', '公出', '喪假', '生理假']).optional(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
      hours: z.number().optional(),
      reason: z.string().optional(),
      approvedBy: z.string().optional(),
    })).mutation(async ({ input }) => {
      const { id, ...data } = input;
      return db.updateLeaveRecord(id, data);
    }),
    delete: adminProcedure.input(z.object({
      id: z.string(),
    })).mutation(async ({ input }) => {
      return db.deleteLeaveRecord(input.id);
    }),
  }),

  schedule: router({
    list: adminProcedure.query(async () => {
      return db.getSchedulesList();
    }),
    create: adminProcedure.input(z.object({
      employeeId: z.string(),
      date: z.string(),
      startTime: z.string(),
      endTime: z.string(),
      store: z.enum(['本店', 'FC烈嶼', 'FC小金']),
      isHoliday: z.boolean().optional(),
      notes: z.string().optional(),
    })).mutation(async ({ input }) => {
      const id = `sch_${Date.now()}`;
      return db.createScheduleRecord({
        id,
        ...input,
      });
    }),
    update: adminProcedure.input(z.object({
      id: z.string(),
      date: z.string().optional(),
      startTime: z.string().optional(),
      endTime: z.string().optional(),
      store: z.enum(['本店', 'FC烈嶼', 'FC小金']).optional(),
      isHoliday: z.boolean().optional(),
      notes: z.string().optional(),
    })).mutation(async ({ input }) => {
      const { id, ...data } = input;
      return db.updateScheduleRecord(id, data);
    }),
    delete: adminProcedure.input(z.object({
      id: z.string(),
    })).mutation(async ({ input }) => {
      return db.deleteScheduleRecord(input.id);
    }),
  }),
  localAuth: router({
    login: publicProcedure.input(z.object({
      username: z.string(),
      password: z.string(),
    })).mutation(async ({ input, ctx }) => {
      const { loginLocalAccount } = await import('./auth');
      try {
        const account = await loginLocalAccount(input.username, input.password);
        // 設定 session cookie
        const cookieOptions = getLocalSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, JSON.stringify({
          id: account.id,
          username: account.username,
          role: account.role,
          storeId: account.storeId,
        }), cookieOptions);
        return { success: true, account };
      } catch (error) {
        throw new Error('Login failed: ' + (error instanceof Error ? error.message : 'Unknown error'));
      }
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getLocalSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true };
    }),
    listAccounts: adminProcedure.query(async () => {
      const { getDb } = await import("./db");
      const db = await getDb();
      if (!db) return [];
      const { localAccounts } = await import("../drizzle/schema");
      return db.select().from(localAccounts);
    }),
    createAccount: adminProcedure.input(z.object({
      accountNumber: z.string(),
      password: z.string(),
      role: z.enum(["user", "admin", "store_manager"]),
      storeId: z.string().optional(),
    })).mutation(async ({ input }) => {
      const { createLocalAccount } = await import("./auth");
      try {
        // 角色映射: user -> staff, admin -> admin, store_manager -> manager
        const roleMap: Record<string, 'admin' | 'manager' | 'staff'> = {
          'user': 'staff',
          'admin': 'admin',
          'store_manager': 'manager',
        };
        const mappedRole = roleMap[input.role] || 'staff';
        const account = await createLocalAccount(
          input.accountNumber,
          input.password,
          "",
          mappedRole,
          input.storeId
        );
        return { success: true, account };
      } catch (error) {
        throw new Error("Create account failed: " + (error instanceof Error ? error.message : "Unknown error"));
      }
    }),
    updateAccount: adminProcedure.input(z.object({
      id: z.string(),
      accountNumber: z.string().optional(),
      password: z.string().optional(),
      role: z.enum(["user", "admin", "store_manager"]).optional(),
      storeId: z.string().optional(),
    })).mutation(async ({ input }) => {
      const { getDb } = await import("./db");
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      const { localAccounts } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      const { hashPassword } = await import("./auth");
      
      const updateData: any = {};
      if (input.accountNumber) updateData.accountNumber = input.accountNumber;
      if (input.password) updateData.passwordHash = await hashPassword(input.password);
      if (input.role) {
        const roleMap: Record<string, 'admin' | 'manager' | 'staff'> = {
          'user': 'staff',
          'admin': 'admin',
          'store_manager': 'manager',
        };
        updateData.role = roleMap[input.role] || 'staff';
      }
      if (input.storeId !== undefined) updateData.storeId = input.storeId || null;
      
      await db.update(localAccounts).set(updateData).where(eq(localAccounts.id, parseInt(input.id)));
      return { success: true };
    }),
    deleteAccount: adminProcedure.input(z.object({
      id: z.string(),
    })).mutation(async ({ input }) => {
      const { getDb } = await import("./db");
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      const { localAccounts } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      await db.delete(localAccounts).where(eq(localAccounts.id, parseInt(input.id)));
      return { success: true };
    }),
  }),
  stores: router({
    list: adminProcedure.query(async () => {
      const { getDb } = await import("./db");
      const db = await getDb();
      if (!db) return [];
      const { stores } = await import("../drizzle/schema");
      return db.select().from(stores);
    }),
    create: adminProcedure.input(z.object({
      id: z.string(),
      name: z.string(),
      zoneId: z.string(),
      address: z.string().optional(),
      phone: z.string().optional(),
    })).mutation(async ({ input }) => {
      const { getDb } = await import("./db");
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      const { stores } = await import("../drizzle/schema");
      
      await db.insert(stores).values({
        id: input.id,
        name: input.name,
        zoneId: input.zoneId,
        address: input.address,
        phone: input.phone,
      });
      return { success: true };
    }),
    update: adminProcedure.input(z.object({
      id: z.string(),
      name: z.string().optional(),
      zoneId: z.string().optional(),
      address: z.string().optional(),
      phone: z.string().optional(),
    })).mutation(async ({ input }) => {
      const { getDb } = await import("./db");
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      const { stores } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      
      const updateData: any = {};
      if (input.name) updateData.name = input.name;
      if (input.zoneId) updateData.zoneId = input.zoneId;
      if (input.address !== undefined) updateData.address = input.address || null;
      if (input.phone !== undefined) updateData.phone = input.phone || null;
      
      await db.update(stores).set(updateData).where(eq(stores.id, input.id));
      return { success: true };
    }),
    delete: adminProcedure.input(z.object({
      id: z.string(),
    })).mutation(async ({ input }) => {
      const { getDb } = await import("./db");
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      const { stores } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      
      await db.delete(stores).where(eq(stores.id, input.id));
      return { success: true };
    }),
  }),
  audit: router({
    list: adminProcedure.input(z.object({
      action: z.string().optional(),
      entityType: z.string().optional(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
    })).query(async ({ input }) => {
      const { getDb } = await import("./db");
      const db = await getDb();
      if (!db) return [];
      const { auditLogs } = await import("../drizzle/schema");
      return db.select().from(auditLogs).orderBy(auditLogs.id);
    }),
    export: adminProcedure.input(z.object({
      action: z.string().optional(),
      entityType: z.string().optional(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
    })).mutation(async ({ input }) => {
      const { getDb } = await import("./db");
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      const { auditLogs } = await import("../drizzle/schema");
      
      const logs = await db.select().from(auditLogs);
      
      // 生成 CSV
      const headers = ['ID', 'User ID', 'Action', 'Entity Type', 'Entity ID', 'Details', 'Timestamp'];
      const rows = logs.map((log: any) => [
        log.id,
        log.userId,
        log.action,
        log.entityType,
        log.entityId,
        JSON.stringify(log.details || {}),
        new Date().toISOString(),
      ]);
      
      const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
      
      return { csv };
    }),
  }),
  dataExport: router({
    export: adminProcedure.input(z.object({
      type: z.string(),
      format: z.string(),
      startDate: z.string(),
      endDate: z.string(),
      fields: z.array(z.string()),
    })).mutation(async ({ input }) => {
      const { getDb } = await import("./db");
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      
      let data: any[] = [];
      
      if (input.type === 'schedule') {
        const { schedules } = await import("../drizzle/schema");
        data = await db.select().from(schedules);
      } else if (input.type === 'leave') {
        const { leaveRecords } = await import("../drizzle/schema");
        data = await db.select().from(leaveRecords);
      } else if (input.type === 'insurance') {
        const { insuranceRecords } = await import("../drizzle/schema");
        data = await db.select().from(insuranceRecords);
      }
      
      // 過濾字段
      const filtered = data.map((row: any) => {
        const result: any = {};
        input.fields.forEach((field: string) => {
          if (field in row) {
            result[field] = row[field];
          }
        });
        return result;
      });
      
      let content = '';
      if (input.format === 'csv') {
        // 生成 CSV
        const headers = input.fields;
        const rows = filtered.map((row: any) => 
          headers.map(h => `"${row[h] || ''}"`).join(',')
        );
        content = [headers.join(','), ...rows].join('\n');
      } else if (input.format === 'json') {
        content = JSON.stringify(filtered, null, 2);
      }
      
      return { content };
    }),
  }),

  backup: router({
    list: adminProcedure.query(async () => {
      // 返回備份記錄清單
      return [
        {
          id: 'backup_1',
          fileName: 'backup_2026-05-03_07-00.json',
          size: 1024000,
          createdAt: new Date().toISOString(),
          status: 'success' as const,
          googleDriveUrl: 'https://drive.google.com/file/d/example/view',
        },
      ];
    }),
    create: adminProcedure.input(z.object({
      description: z.string().optional(),
    })).mutation(async ({ input }) => {
      const id = `backup_${Date.now()}`;
      return {
        id,
        fileName: `backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`,
        size: Math.floor(Math.random() * 5000000),
        createdAt: new Date().toISOString(),
        status: 'success' as const,
        googleDriveUrl: 'https://drive.google.com/file/d/example/view',
      };
    }),
    delete: adminProcedure.input(z.object({
      id: z.string(),
    })).mutation(async ({ input }) => {
      return { success: true };
    }),
  }),

  announcement: router({
    list: publicProcedure.input(z.object({
      storeId: z.string().optional(),
    })).query(async ({ input }) => {
      return db.getAnnouncementsList(input.storeId);
    }),
    create: adminProcedure.input(z.object({
      title: z.string().min(1, "標題不能為空"),
      content: z.string().min(1, "內容不能為空"),
      type: z.enum(['緊急公告', '一般公告', '維護通知']),
      priority: z.enum(['高', '中', '低']).default('中'),
      publishedAt: z.string(),
      expiresAt: z.string().optional(),
      storeId: z.string().optional(),
    })).mutation(async ({ input, ctx }) => {
      const { publishedAt, expiresAt, ...rest } = input;
      return db.createAnnouncement({
        ...rest,
        publishedAt: new Date(publishedAt),
        expiresAt: expiresAt ? new Date(expiresAt) : undefined,
        isActive: true,
        createdBy: ctx.user?.id?.toString() || 'system',
      });
    }),
    update: adminProcedure.input(z.object({
      id: z.string(),
      title: z.string().optional(),
      content: z.string().optional(),
      type: z.enum(['緊急公告', '一般公告', '維護通知']).optional(),
      priority: z.enum(['高', '中', '低']).optional(),
      publishedAt: z.string().optional(),
      expiresAt: z.string().optional(),
      isActive: z.boolean().optional(),
    })).mutation(async ({ input }) => {
      const { id, publishedAt, expiresAt, ...rest } = input;
      const updateData: any = rest;
      if (publishedAt) updateData.publishedAt = new Date(publishedAt);
      if (expiresAt) updateData.expiresAt = new Date(expiresAt);
      return db.updateAnnouncement(id, updateData);
    }),
    delete: adminProcedure.input(z.object({
      id: z.string(),
    })).mutation(async ({ input }) => {
      await db.deleteAnnouncement(input.id);
      return { success: true };
    }),
    getById: publicProcedure.input(z.object({
      id: z.string(),
    })).query(async ({ input }) => {
      return db.getAnnouncementById(input.id);
    }),
  }),
});
// 分店數據隔離驗證驗證
function verifyStoreAccess(userStoreId: string | null, targetStoreId: string | null, userRole: string): boolean {
  // admin 可以訪問所有分店
  if (userRole === 'admin') return true;
  // store_manager 只能訪問自己的分店
  if (userRole === 'manager') return userStoreId === targetStoreId;
  // staff 只能訪問自己的分店
  if (userRole === 'staff') return userStoreId === targetStoreId;
  return false;
}

function getLocalSessionCookieOptions(req: any) {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: (isProduction ? 'strict' : 'lax') as 'strict' | 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };
}

export type AppRouter = typeof appRouter;
