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
});


// 分店數據隔離驗證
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
