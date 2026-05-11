import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, date, boolean, json } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ===== 本地帳號表 =====
export const localAccounts = mysqlTable("localAccounts", {
  id: int("id").autoincrement().primaryKey(),
  username: varchar("username", { length: 64 }).notNull().unique(),
  passwordHash: text("passwordHash").notNull(),
  email: varchar("email", { length: 320 }),
  role: mysqlEnum("role", ["admin", "manager", "staff"]).default("staff").notNull(),
  storeId: varchar("storeId", { length: 20 }), // 分店 ID，NULL 表示總部管理員
  isActive: boolean("isActive").default(true).notNull(),
  lastLogin: timestamp("lastLogin"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type LocalAccount = typeof localAccounts.$inferSelect;
export type InsertLocalAccount = typeof localAccounts.$inferInsert;

// ===== 審計日誌表 =====
export const auditLogs = mysqlTable("auditLogs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  username: varchar("username", { length: 64 }).notNull(),
  storeId: varchar("storeId", { length: 20 }),
  action: varchar("action", { length: 50 }).notNull(), // create, update, delete, approve, reject
  entityType: varchar("entityType", { length: 50 }).notNull(), // schedule, leave, insurance
  entityId: varchar("entityId", { length: 50 }).notNull(),
  changes: json("changes"), // 記錄變更內容
  ipAddress: varchar("ipAddress", { length: 45 }),
  userAgent: text("userAgent"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;

// ===== 員工管理表 =====
export const employees = mysqlTable("employees", {
  id: varchar("id", { length: 20 }).primaryKey(),
  name: text("name").notNull(),
  position: text("position"),
  department: text("department"),
  employeeType: mysqlEnum("employeeType", ["正職", "時薪制"]).default("正職"),
  monthlySalary: decimal("monthlySalary", { precision: 10, scale: 2 }),
  hourlyRate: decimal("hourlyRate", { precision: 10, scale: 2 }),
  storeId: varchar("storeId", { length: 20 }).notNull(), // 分店 ID，用於數據隔離
  password: text("password"),
  role: mysqlEnum("role", ["staff", "admin"]).default("staff"),
  compDayBalance: decimal("compDayBalance", { precision: 10, scale: 2 }).default("0"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Employee = typeof employees.$inferSelect;
export type InsertEmployee = typeof employees.$inferInsert;

// ===== 門市管理表 =====
export const stores = mysqlTable("stores", {
  id: varchar("id", { length: 20 }).primaryKey(),
  name: text("name").notNull(),
  zoneId: varchar("zoneId", { length: 20 }).notNull(),
  address: text("address"),
  phone: varchar("phone", { length: 20 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Store = typeof stores.$inferSelect;
export type InsertStore = typeof stores.$inferInsert;

// ===== 區域表 =====
export const zones = mysqlTable("zones", {
  id: varchar("id", { length: 20 }).primaryKey(),
  name: text("name").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Zone = typeof zones.$inferSelect;
export type InsertZone = typeof zones.$inferInsert;

// ===== 排班表 =====
export const schedules = mysqlTable("schedules", {
  id: varchar("id", { length: 50 }).primaryKey(),
  employeeId: varchar("employeeId", { length: 20 }).notNull(),
  storeId: varchar("storeId", { length: 20 }).notNull(),
  date: date("date").notNull(),
  shiftType: text("shiftType").notNull(), // 正常班、公出、FC支援等
  startTime: varchar("startTime", { length: 5 }), // HH:MM
  endTime: varchar("endTime", { length: 5 }), // HH:MM
  hours: decimal("hours", { precision: 5, scale: 2 }),
  dayType: text("dayType"), // workday, holiday, restday, national_holiday
  isLeave: boolean("isLeave").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Schedule = typeof schedules.$inferSelect;
export type InsertSchedule = typeof schedules.$inferInsert;

// ===== 費用排班表 =====
export const costSchedules = mysqlTable("costSchedules", {
  id: varchar("id", { length: 50 }).primaryKey(),
  storeId: varchar("storeId", { length: 20 }).notNull(),
  weekStart: date("weekStart").notNull(),
  weekEnd: date("weekEnd").notNull(),
  estimatedCost: decimal("estimatedCost", { precision: 12, scale: 2 }),
  data: json("data"), // 存儲詳細的成本數據
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CostSchedule = typeof costSchedules.$inferSelect;
export type InsertCostSchedule = typeof costSchedules.$inferInsert;

// ===== 加退保表 =====
export const insuranceRecords = mysqlTable("insuranceRecords", {
  id: varchar("id", { length: 50 }).primaryKey(),
  employeeId: varchar("employeeId", { length: 20 }).notNull(),
  storeId: varchar("storeId", { length: 20 }).notNull(), // 分店 ID，用於數據隔離
  type: mysqlEnum("type", ["加保", "退保"]).notNull(),
  status: mysqlEnum("status", ["待人資確認", "人資已審核", "已刪除"]).default("待人資確認"),
  effectiveDate: date("effectiveDate").notNull(),
  insuranceAmount: decimal("insuranceAmount", { precision: 10, scale: 2 }),
  documents: json("documents"), // 繳交文件清單
  personalInfo: json("personalInfo"), // 個人資料
  position: text("position"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type InsuranceRecord = typeof insuranceRecords.$inferSelect;
export type InsertInsuranceRecord = typeof insuranceRecords.$inferInsert;

// ===== 假假記錄表 =====
export const leaveRecords = mysqlTable("leaveRecords", {
  id: varchar("id", { length: 50 }).primaryKey(),
  employeeId: varchar("employeeId", { length: 20 }).notNull(),
  storeId: varchar("storeId", { length: 20 }).notNull(), // 分店 ID，用於數據隔離
  leaveType: mysqlEnum("leaveType", ["特代休", "病假", "事假", "公出", "喪假", "生理假"]).notNull(),
  startDate: date("startDate").notNull(),
  endDate: date("endDate"),
  hours: decimal("hours", { precision: 5, scale: 2 }),
  status: mysqlEnum("status", ["待核准", "已核准", "已駁回"]).default("待核准"),
  reason: text("reason"),
  approvedBy: varchar("approvedBy", { length: 20 }),
  approvedAt: timestamp("approvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type LeaveRecord = typeof leaveRecords.$inferSelect;
export type InsertLeaveRecord = typeof leaveRecords.$inferInsert;

// ===== 出勤記錄表 =====
export const attendanceRecords = mysqlTable("attendanceRecords", {
  id: varchar("id", { length: 50 }).primaryKey(),
  employeeId: varchar("employeeId", { length: 20 }).notNull(),
  date: date("date").notNull(),
  checkInTime: timestamp("checkInTime"),
  checkOutTime: timestamp("checkOutTime"),
  actualHours: decimal("actualHours", { precision: 5, scale: 2 }),
  overtimeHours: decimal("overtimeHours", { precision: 5, scale: 2 }).default("0"),
  status: mysqlEnum("status", ["正常", "遲到", "早退", "缺勤"]).default("正常"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AttendanceRecord = typeof attendanceRecords.$inferSelect;
export type InsertAttendanceRecord = typeof attendanceRecords.$inferInsert;

// ===== 薪資表 =====
export const salaries = mysqlTable("salaries", {
  id: varchar("id", { length: 50 }).primaryKey(),
  employeeId: varchar("employeeId", { length: 20 }).notNull(),
  month: varchar("month", { length: 7 }).notNull(), // YYYY-MM
  baseSalary: decimal("baseSalary", { precision: 10, scale: 2 }),
  overtimePay: decimal("overtimePay", { precision: 10, scale: 2 }).default("0"),
  bonuses: decimal("bonuses", { precision: 10, scale: 2 }).default("0"),
  deductions: decimal("deductions", { precision: 10, scale: 2 }).default("0"),
  totalSalary: decimal("totalSalary", { precision: 10, scale: 2 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Salary = typeof salaries.$inferSelect;
export type InsertSalary = typeof salaries.$inferInsert;

// ===== 公告表 =====
export const announcements = mysqlTable("announcements", {
  id: varchar("id", { length: 64 }).primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  type: mysqlEnum("type", ["緊急公告", "一般公告", "維護通知"]).default("一般公告").notNull(),
  priority: mysqlEnum("priority", ["高", "中", "低"]).default("中").notNull(), // 優先級
  publishedAt: date("publishedAt").notNull(), // 上架日期
  expiresAt: date("expiresAt"), // 下架日期（可選）
  isActive: boolean("isActive").default(true).notNull(),
  storeId: varchar("storeId", { length: 20 }), // 分店 ID，NULL 表示全店通知
  createdBy: varchar("createdBy", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Announcement = typeof announcements.$inferSelect;
export type InsertAnnouncement = typeof announcements.$inferInsert;
