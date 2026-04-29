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
      const cookieOptions = getSessionCookieOptions(ctx.req);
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
});

export type AppRouter = typeof appRouter;
